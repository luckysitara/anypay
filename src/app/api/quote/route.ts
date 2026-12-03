import { NextRequest, NextResponse } from "next/server";
import { getPayment } from "@/lib/payments";
import { USDC_MINT, QUOTE_EXPIRY_SECONDS } from "@/lib/constants";
import { getSwapQuote } from "@/lib/jupiter";
import { checkTokenSafety, getTokenPrices } from "@/lib/coingecko";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { paymentId, tokenAddress, walletAddress } = body;

    if (!paymentId || !tokenAddress) {
      return NextResponse.json(
        { error: "Missing paymentId or tokenAddress" },
        { status: 400 }
      );
    }

    const rl = checkRateLimit(`quote:${walletAddress || "anon"}`, 20, 60_000);
    if (!rl.allowed) {
      return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
    }

    const payment = getPayment(paymentId);
    if (!payment) {
      return NextResponse.json({ error: "Payment not found" }, { status: 404 });
    }

    if (payment.status === "paid") {
      return NextResponse.json({ error: "Already paid" }, { status: 400 });
    }

    if (payment.status === "expired" || payment.expiresAt < Date.now()) {
      return NextResponse.json({ error: "Payment expired" }, { status: 400 });
    }

    const isUsdc = tokenAddress === USDC_MINT.toString();

    if (isUsdc) {
      return NextResponse.json({
        paymentId,
        tokenAddress,
        isDirectTransfer: true,
        inputAmount: payment.usdcAmount,
        outputAmount: payment.usdcAmount,
        inputSymbol: "USDC",
        priceImpact: 0,
        safe: true,
        expiresAt: Date.now() + QUOTE_EXPIRY_SECONDS * 1000,
      });
    }

    const usdcLamports = BigInt(Math.round(payment.usdcAmount * 1_000_000));
    const quote = await getSwapQuote(tokenAddress, usdcLamports);

    const inAmount = parseFloat(quote.inAmount);
    const outAmount = parseFloat(quote.outAmount);
    const jupiterPriceUsd = outAmount / 1_000_000 / (inAmount > 0 ? inAmount : 1);

    const safety = await checkTokenSafety(tokenAddress, jupiterPriceUsd);

    const tokenPrices = await getTokenPrices([tokenAddress]);
    const tokenPriceUsd = tokenPrices[tokenAddress] || jupiterPriceUsd;

    return NextResponse.json({
      paymentId,
      tokenAddress,
      isDirectTransfer: false,
      inputAmount: quote.inAmount,
      outputAmount: quote.outAmount,
      priceImpact: parseFloat(quote.priceImpactPct),
      swapMode: quote.swapMode,
      tokenPriceUsd,
      safe: safety.safe,
      safetyReason: safety.reason,
      poolReserveUsd: safety.poolReserveUsd,
      priceDeviationPercent: safety.priceDeviationPercent,
      expiresAt: Date.now() + QUOTE_EXPIRY_SECONDS * 1000,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
