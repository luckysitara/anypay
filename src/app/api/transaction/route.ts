import { NextRequest, NextResponse } from "next/server";
import { PublicKey } from "@solana/web3.js";
import { getAssociatedTokenAddress } from "@solana/spl-token";
import { getPayment, updatePayment } from "@/lib/payments";
import { USDC_MINT } from "@/lib/constants";
import { checkTokenSafety, getTokenPrices } from "@/lib/coingecko";
import { checkRateLimit, checkWalletLimit, checkFeeBudget } from "@/lib/rate-limit";
import { buildSwapTransaction, buildDirectTransferTransaction } from "@/lib/solana";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { paymentId, tokenAddress, walletAddress, tip } = body;

    if (!paymentId || !tokenAddress || !walletAddress) {
      return NextResponse.json(
        { error: "Missing paymentId, tokenAddress, or walletAddress" },
        { status: 400 }
      );
    }

    if (!checkWalletLimit(walletAddress)) {
      return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
    }

    if (!checkFeeBudget()) {
      return NextResponse.json({ error: "Service temporarily unavailable" }, { status: 503 });
    }

    const payment = getPayment(paymentId);
    if (!payment) {
      return NextResponse.json({ error: "Payment not found" }, { status: 404 });
    }

    if (payment.status === "paid") {
      return NextResponse.json({ error: "Already paid" }, { status: 400 });
    }

    if (payment.expiresAt < Date.now()) {
      updatePayment(paymentId, { status: "expired" });
      return NextResponse.json({ error: "Payment expired" }, { status: 400 });
    }

    const tipMultiplier = tip ? 1 + tip / 100 : 1;
    const usdcAmount = payment.usdcAmount * tipMultiplier;

    const merchantPubkey = new PublicKey(payment.merchantAddress);
    const merchantUsdcAta = await getAssociatedTokenAddress(USDC_MINT, merchantPubkey);
    const isUsdc = tokenAddress === USDC_MINT.toString();

    if (isUsdc) {
      const transaction = await buildDirectTransferTransaction({
        customerPublicKey: walletAddress,
        merchantUsdcAddress: merchantUsdcAta.toString(),
        usdcAmount,
        referenceKey: payment.referenceKey,
      });

      return NextResponse.json({
        transaction,
        message: `Send ${usdcAmount.toFixed(2)} USDC to ${payment.merchantName}`,
      });
    }

    const tokenPrices = await getTokenPrices([tokenAddress]);
    const tokenPriceUsd = tokenPrices[tokenAddress] || 0;

    const safety = await checkTokenSafety(tokenAddress, tokenPriceUsd);
    if (!safety.safe) {
      return NextResponse.json(
        { error: `Token blocked: ${safety.reason}` },
        { status: 400 }
      );
    }

    const { transaction, quote } = await buildSwapTransaction({
      customerPublicKey: walletAddress,
      inputMint: tokenAddress,
      merchantUsdcAddress: merchantUsdcAta.toString(),
      usdcAmount,
      referenceKey: payment.referenceKey,
      splitConfig: payment.splitConfig,
    });

    return NextResponse.json({
      transaction,
      inputAmount: quote.inAmount,
      outputAmount: quote.outAmount,
      tokenPriceUsd,
      swapMode: quote.swapMode,
      priceImpact: parseFloat(quote.priceImpactPct),
      message: `Swap to ${usdcAmount.toFixed(2)} USDC for ${payment.merchantName}`,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
