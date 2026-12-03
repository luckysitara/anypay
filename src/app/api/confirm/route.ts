import { NextRequest, NextResponse } from "next/server";
import { PublicKey } from "@solana/web3.js";
import { getPayment, updatePayment } from "@/lib/payments";
import { USDC_MINT } from "@/lib/constants";
import { checkRateLimit } from "@/lib/rate-limit";
import { getConnection, confirmPaymentOnChain } from "@/lib/solana";
import { sendWebhookWithRetry } from "@/lib/webhooks";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { paymentId, txSignature } = body;

    if (!paymentId || !txSignature) {
      return NextResponse.json(
        { error: "Missing paymentId or txSignature" },
        { status: 400 }
      );
    }

    const rl = checkRateLimit(`confirm:${paymentId}`, 5, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many confirmation attempts" },
        { status: 429 }
      );
    }

    const payment = getPayment(paymentId);
    if (!payment) {
      return NextResponse.json({ error: "Payment not found" }, { status: 404 });
    }

    if (payment.status === "paid") {
      return NextResponse.json({ payment });
    }

    const connection = getConnection();
    const tx = await connection.getTransaction(txSignature, {
      commitment: "confirmed",
      maxSupportedTransactionVersion: 0,
    });

    if (!tx) {
      return NextResponse.json(
        { error: "Transaction not found on chain" },
        { status: 404 }
      );
    }

    if (tx.meta?.err) {
      return NextResponse.json(
        { error: "Transaction failed on chain" },
        { status: 400 }
      );
    }

    const accountKeys = tx.transaction.message.getAccountKeys();
    const refPubkey = new PublicKey(payment.referenceKey);
    let refFound = false;
    for (let i = 0; i < accountKeys.length; i++) {
      if (accountKeys.get(i)?.equals(refPubkey)) {
        refFound = true;
        break;
      }
    }

    if (!refFound) {
      return NextResponse.json(
        { error: "Reference key not found in transaction" },
        { status: 400 }
      );
    }

    const merchantPubkey = new PublicKey(payment.merchantAddress);
    const preBalances = tx.meta?.preTokenBalances || [];
    const postBalances = tx.meta?.postTokenBalances || [];

    let merchantUsdcReceived = 0;
    for (const post of postBalances) {
      if (
        post.mint === USDC_MINT.toString() &&
        post.owner === merchantPubkey.toString()
      ) {
        const pre = preBalances.find(
          (b) =>
            b.mint === USDC_MINT.toString() &&
            b.owner === merchantPubkey.toString()
        );
        const preAmount = pre?.uiTokenAmount?.uiAmount || 0;
        const postAmount = post.uiTokenAmount?.uiAmount || 0;
        merchantUsdcReceived = postAmount - preAmount;
        break;
      }
    }

    if (merchantUsdcReceived < payment.usdcAmount * 0.99) {
      return NextResponse.json(
        {
          error: `Merchant received ${merchantUsdcReceived.toFixed(6)} USDC but expected at least ${payment.usdcAmount.toFixed(6)} USDC`,
        },
        { status: 400 }
      );
    }

    let payerAddress: string | undefined;
    const signers = tx.transaction.message.getAccountKeys();
    if (signers.length > 0) {
      payerAddress = signers.get(0)?.toString();
    }

    const updated = updatePayment(paymentId, {
      status: "paid",
      paidAt: Date.now(),
      txSignature,
      payerAddress,
    });

    if (updated?.webhookUrl) {
      sendWebhookWithRetry(updated.webhookUrl, updated).catch(() => {});
    }

    return NextResponse.json({ payment: updated });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
