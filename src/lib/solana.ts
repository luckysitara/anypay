import {
  Connection,
  Keypair,
  PublicKey,
  Transaction,
  VersionedTransaction,
  TransactionMessage,
  TransactionInstruction,
  SystemProgram,
  LAMPORTS_PER_SOL,
} from "@solana/web3.js";
import {
  createTransferInstruction,
  getAssociatedTokenAddress,
  createAssociatedTokenAccountInstruction,
  TOKEN_PROGRAM_ID,
  ASSOCIATED_TOKEN_PROGRAM_ID,
} from "@solana/spl-token";
import { findReference } from "@solana/pay";
import bs58 from "bs58";
import { SplitConfig } from "@/types";
import { USDC_MINT, JUPITER_API_URL } from "./constants";
import { getSwapQuote, type JupiterQuote } from "./jupiter";

export const USDC_DECIMALS = 6;

let connectionInstance: Connection | null = null;

export function getConnection(): Connection {
  if (connectionInstance) return connectionInstance;
  const url = process.env.HELIUS_API_KEY
    ? `https://mainnet.helius-rpc.com/?api-key=${process.env.HELIUS_API_KEY}`
    : process.env.SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com";
  connectionInstance = new Connection(url, "confirmed");
  return connectionInstance;
}

export function getFeePayer(): Keypair {
  const secret = process.env.FEE_PAYER_SECRET_KEY;
  if (!secret) throw new Error("FEE_PAYER_SECRET_KEY not set");
  return Keypair.fromSecretKey(bs58.decode(secret));
}

export interface BuildSwapParams {
  customerPublicKey: string;
  inputMint: string;
  merchantUsdcAddress: string;
  usdcAmount: number;
  referenceKey: string;
  splitConfig?: SplitConfig[];
}

export async function buildSwapTransaction(
  params: BuildSwapParams
): Promise<{ transaction: string; quote: JupiterQuote }> {
  const {
    customerPublicKey,
    inputMint,
    merchantUsdcAddress,
    usdcAmount,
    referenceKey,
    splitConfig,
  } = params;

  const connection = getConnection();
  const feePayer = getFeePayer();
  const usdcLamports = BigInt(Math.round(usdcAmount * 10 ** USDC_DECIMALS));

  const quote = await getSwapQuote(inputMint, usdcLamports);

  const swapRes = await fetch(`${JUPITER_API_URL}/swap`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      quoteResponse: quote,
      userPublicKey: customerPublicKey,
      wrapAndUnwrapSol: true,
      dynamicComputeUnitLimit: true,
      prioritizationFeeLamports: "auto",
    }),
  });

  if (!swapRes.ok) {
    const err = await swapRes.text();
    throw new Error(`Jupiter swap failed: ${err}`);
  }

  const { swapTransaction } = await swapRes.json();
  const txBuf = Buffer.from(swapTransaction, "base64");

  let isVersioned = false;
  try {
    // First byte 0x80 indicates a versioned transaction
    isVersioned = (txBuf[0] & 0x80) !== 0;
  } catch {
    isVersioned = false;
  }

  const refPubkey = new PublicKey(referenceKey);

  if (isVersioned) {
    const vtx = VersionedTransaction.deserialize(txBuf);

    // Add reference key to the last instruction's account keys via a lookup
    // For versioned transactions, we append a tiny instruction that carries the reference
    const refIx = new TransactionInstruction({
      programId: new PublicKey("MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr"),
      keys: [{ pubkey: refPubkey, isSigner: false, isWritable: false }],
      data: Buffer.from("anypay", "utf-8"),
    });

    // Build split instructions if needed
    const extraIxs: TransactionInstruction[] = [refIx];
    if (splitConfig && splitConfig.length > 0) {
      const splitIxs = await buildSplitInstructions(
        new PublicKey(merchantUsdcAddress),
        new PublicKey(customerPublicKey),
        usdcAmount,
        splitConfig,
        feePayer.publicKey
      );
      extraIxs.push(...splitIxs);
    }

    // We need to decompile, add instructions, recompile
    const addressLookupTableAccounts = await Promise.all(
      vtx.message.addressTableLookups.map(async (lookup) => {
        const result = await connection.getAddressLookupTable(lookup.accountKey);
        if (!result.value) throw new Error(`Lookup table ${lookup.accountKey} not found`);
        return result.value;
      })
    );

    const decompiled = TransactionMessage.decompile(vtx.message, {
      addressLookupTableAccounts,
    });

    decompiled.instructions.push(...extraIxs);
    decompiled.payerKey = feePayer.publicKey;

    const recompiled = decompiled.compileToV0Message(addressLookupTableAccounts);
    const newVtx = new VersionedTransaction(recompiled);
    newVtx.sign([feePayer]);

    const simResult = await connection.simulateTransaction(newVtx);
    if (simResult.value.err) {
      throw new Error(`Transaction simulation failed: ${JSON.stringify(simResult.value.err)}`);
    }

    return {
      transaction: Buffer.from(newVtx.serialize()).toString("base64"),
      quote,
    };
  }

  // Legacy transaction path
  const tx = Transaction.from(txBuf);
  tx.feePayer = feePayer.publicKey;

  // Add reference key to the first non-compute-budget instruction
  const targetIx = tx.instructions.find(
    (ix) =>
      !ix.programId.equals(new PublicKey("ComputeBudget111111111111111111111111111111"))
  );
  if (targetIx) {
    targetIx.keys.push({
      pubkey: refPubkey,
      isSigner: false,
      isWritable: false,
    });
  }

  if (splitConfig && splitConfig.length > 0) {
    const splitIxs = await buildSplitInstructions(
      new PublicKey(merchantUsdcAddress),
      new PublicKey(customerPublicKey),
      usdcAmount,
      splitConfig,
      feePayer.publicKey
    );
    for (const ix of splitIxs) tx.add(ix);
  }

  const { blockhash } = await connection.getLatestBlockhash();
  tx.recentBlockhash = blockhash;
  tx.partialSign(feePayer);

  const simResult = await connection.simulateTransaction(tx);
  if (simResult.value.err) {
    throw new Error(`Transaction simulation failed: ${JSON.stringify(simResult.value.err)}`);
  }

  return {
    transaction: tx.serialize({ requireAllSignatures: false }).toString("base64"),
    quote,
  };
}

async function buildSplitInstructions(
  merchantUsdcAccount: PublicKey,
  _customerPublicKey: PublicKey,
  totalUsdcAmount: number,
  splitConfig: SplitConfig[],
  feePayer: PublicKey
): Promise<TransactionInstruction[]> {
  const ixs: TransactionInstruction[] = [];
  const totalLamports = BigInt(Math.round(totalUsdcAmount * 10 ** USDC_DECIMALS));

  for (const split of splitConfig) {
    const splitAmount = BigInt(
      Math.round(Number(totalLamports) * (split.percentage / 100))
    );
    if (splitAmount === BigInt(0)) continue;

    const recipientWallet = new PublicKey(split.address);
    const recipientAta = await getAssociatedTokenAddress(
      USDC_MINT,
      recipientWallet
    );

    const connection = getConnection();
    const accountInfo = await connection.getAccountInfo(recipientAta);
    if (!accountInfo) {
      ixs.push(
        createAssociatedTokenAccountInstruction(
          feePayer,
          recipientAta,
          recipientWallet,
          USDC_MINT,
          TOKEN_PROGRAM_ID,
          ASSOCIATED_TOKEN_PROGRAM_ID
        )
      );
    }

    ixs.push(
      createTransferInstruction(
        merchantUsdcAccount,
        recipientAta,
        merchantUsdcAccount, // merchant signs via the swap destination
        splitAmount
      )
    );
  }

  return ixs;
}

export interface DirectTransferParams {
  customerPublicKey: string;
  merchantUsdcAddress: string;
  usdcAmount: number;
  referenceKey: string;
}

export async function buildDirectTransferTransaction(
  params: DirectTransferParams
): Promise<string> {
  const { customerPublicKey, merchantUsdcAddress, usdcAmount, referenceKey } = params;

  const connection = getConnection();
  const feePayer = getFeePayer();
  const customer = new PublicKey(customerPublicKey);
  const merchantAta = new PublicKey(merchantUsdcAddress);
  const usdcLamports = BigInt(Math.round(usdcAmount * 10 ** USDC_DECIMALS));
  const refPubkey = new PublicKey(referenceKey);

  const customerAta = await getAssociatedTokenAddress(USDC_MINT, customer);

  const transferIx = createTransferInstruction(
    customerAta,
    merchantAta,
    customer,
    usdcLamports
  );

  transferIx.keys.push({
    pubkey: refPubkey,
    isSigner: false,
    isWritable: false,
  });

  const { blockhash } = await connection.getLatestBlockhash();

  const tx = new Transaction();
  tx.feePayer = feePayer.publicKey;
  tx.recentBlockhash = blockhash;
  tx.add(transferIx);
  tx.partialSign(feePayer);

  const simResult = await connection.simulateTransaction(tx);
  if (simResult.value.err) {
    throw new Error(`Simulation failed: ${JSON.stringify(simResult.value.err)}`);
  }

  return tx.serialize({ requireAllSignatures: false }).toString("base64");
}

export async function confirmPaymentOnChain(
  referenceKey: string,
  merchantUsdcAddress: string,
  expectedUsdcAmount: number
): Promise<{ confirmed: boolean; signature: string | null }> {
  const connection = getConnection();
  const refPubkey = new PublicKey(referenceKey);

  try {
    const signatureInfo = await findReference(connection, refPubkey, {
      finality: "confirmed",
    });

    const tx = await connection.getParsedTransaction(signatureInfo.signature, {
      maxSupportedTransactionVersion: 0,
    });

    if (!tx || !tx.meta) {
      return { confirmed: false, signature: signatureInfo.signature };
    }

    // Check post-token-balances for the merchant's USDC account
    const expectedLamports = Math.round(expectedUsdcAmount * 10 ** USDC_DECIMALS);
    const merchantPubkey = new PublicKey(merchantUsdcAddress);

    const postBalances = tx.meta.postTokenBalances || [];
    const preBalances = tx.meta.preTokenBalances || [];

    for (const post of postBalances) {
      if (!post.owner) continue;
      const postOwner = new PublicKey(post.owner);
      if (!postOwner.equals(merchantPubkey)) continue;
      if (post.mint !== USDC_MINT.toString()) continue;

      const postAmount = parseInt(post.uiTokenAmount.amount);
      const pre = preBalances.find(
        (p) => p.accountIndex === post.accountIndex
      );
      const preAmount = pre ? parseInt(pre.uiTokenAmount.amount) : 0;
      const received = postAmount - preAmount;

      if (received >= expectedLamports) {
        return { confirmed: true, signature: signatureInfo.signature };
      }
    }

    return { confirmed: false, signature: signatureInfo.signature };
  } catch {
    return { confirmed: false, signature: null };
  }
}
