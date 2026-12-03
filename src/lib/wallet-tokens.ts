import { PublicKey } from "@solana/web3.js";
import { TOKEN_PROGRAM_ID } from "@solana/spl-token";
import { Currency, TokenInfo } from "@/types";
import { USDC_MINT } from "./constants";
import { getConnection, USDC_DECIMALS } from "./solana";
import { getTokenPrices, getUsdcFiatRate, checkTokenSafety } from "./coingecko";

const SOL_MINT = "So11111111111111111111111111111111111111112";

interface WalletTokensResult {
  tokens: TokenInfo[];
  dustCombinations: { tokenA: TokenInfo; tokenB: TokenInfo; totalFiat: number }[];
}

export async function getWalletTokens(
  walletAddress: string,
  paymentCurrency: Currency,
  paymentFiatAmount: number
): Promise<WalletTokensResult> {
  const connection = getConnection();
  const wallet = new PublicKey(walletAddress);

  const [tokenAccounts, solBalance, fiatRate] = await Promise.all([
    connection.getParsedTokenAccountsByOwner(wallet, {
      programId: TOKEN_PROGRAM_ID,
    }),
    connection.getBalance(wallet),
    getUsdcFiatRate(paymentCurrency),
  ]);

  const usdcNeeded = paymentFiatAmount / fiatRate;

  // Collect all mint addresses for batch pricing
  const mints: string[] = [SOL_MINT];
  const rawTokens: {
    address: string;
    balance: number;
    decimals: number;
    symbol: string;
    name: string;
  }[] = [];

  // Native SOL
  const solUiBalance = solBalance / 1e9;
  if (solUiBalance > 0.01) {
    rawTokens.push({
      address: SOL_MINT,
      balance: solUiBalance,
      decimals: 9,
      symbol: "SOL",
      name: "Solana",
    });
  }

  for (const { account } of tokenAccounts.value) {
    const parsed = account.data.parsed?.info;
    if (!parsed) continue;
    const mint: string = parsed.mint;
    const amount = parsed.tokenAmount;
    if (!amount || Number(amount.uiAmount) === 0) continue;

    mints.push(mint);
    rawTokens.push({
      address: mint,
      balance: Number(amount.uiAmount),
      decimals: amount.decimals,
      symbol: mint === USDC_MINT.toString() ? "USDC" : "",
      name: mint === USDC_MINT.toString() ? "USD Coin" : "",
    });
  }

  // Batch fetch prices
  const prices = await getTokenPrices(mints);

  // Build TokenInfo for each token, run safety checks in parallel
  const tokenPromises = rawTokens.map(async (raw): Promise<TokenInfo | null> => {
    const usdPrice = prices[raw.address] ?? 0;
    if (usdPrice === 0 && raw.address !== USDC_MINT.toString()) return null;

    const isUsdc = raw.address === USDC_MINT.toString();
    const fiatValue = isUsdc ? raw.balance * fiatRate : raw.balance * usdPrice * fiatRate;

    let safe = true;
    let safetyReason: string | undefined;
    let poolReserveUsd = 0;
    let priceDeviationPercent = 0;

    if (!isUsdc && raw.address !== SOL_MINT) {
      const safety = await checkTokenSafety(raw.address, usdPrice);
      safe = safety.safe;
      safetyReason = safety.reason;
      poolReserveUsd = safety.poolReserveUsd;
      priceDeviationPercent = safety.priceDeviationPercent;
    }

    // Estimate swap cost as a percentage (USDC is 0, SOL ~0.1%, others higher)
    let costPercentage = 0;
    if (!isUsdc) {
      costPercentage = raw.address === SOL_MINT ? 0.1 : 0.3;
    }
    const totalCostFiat = paymentFiatAmount * (costPercentage / 100);

    return {
      address: raw.address,
      symbol: raw.symbol || raw.address.slice(0, 4),
      name: raw.name || raw.address.slice(0, 8),
      decimals: raw.decimals,
      balance: raw.balance,
      usdPrice: isUsdc ? 1 : usdPrice,
      fiatValue,
      totalCostFiat,
      costPercentage,
      safe: safe && fiatValue >= paymentFiatAmount * 0.95,
      safetyReason: fiatValue < paymentFiatAmount * 0.95
        ? "Insufficient balance"
        : safetyReason,
      poolReserveUsd,
      priceDeviationPercent,
    };
  });

  const resolved = await Promise.all(tokenPromises);
  const tokens = resolved.filter((t): t is TokenInfo => t !== null);

  // Sort: USDC first, then safe tokens by cost, then unsafe
  tokens.sort((a, b) => {
    if (a.address === USDC_MINT.toString()) return -1;
    if (b.address === USDC_MINT.toString()) return 1;
    if (a.safe && !b.safe) return -1;
    if (!a.safe && b.safe) return 1;
    return a.totalCostFiat - b.totalCostFiat;
  });

  // Dust combinations: find pairs of tokens that together cover the payment
  const dustCombinations: WalletTokensResult["dustCombinations"] = [];
  const safeTokens = tokens.filter(
    (t) =>
      t.safe === false &&
      t.safetyReason === "Insufficient balance" &&
      t.fiatValue > 0
  );
  const usableForDust = tokens.filter(
    (t) =>
      (t.safe || t.safetyReason === "Insufficient balance") &&
      t.fiatValue > 0 &&
      t.address !== USDC_MINT.toString()
  );

  for (let i = 0; i < usableForDust.length && dustCombinations.length < 5; i++) {
    for (let j = i + 1; j < usableForDust.length && dustCombinations.length < 5; j++) {
      const totalFiat = usableForDust[i].fiatValue + usableForDust[j].fiatValue;
      if (totalFiat >= paymentFiatAmount) {
        dustCombinations.push({
          tokenA: usableForDust[i],
          tokenB: usableForDust[j],
          totalFiat,
        });
      }
    }
  }

  dustCombinations.sort((a, b) => a.totalFiat - b.totalFiat);

  return { tokens, dustCombinations };
}
