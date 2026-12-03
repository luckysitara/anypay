import { NextRequest, NextResponse } from "next/server";
import { createPayment, getMerchantPayments, getPaymentAnalytics } from "@/lib/payments";
import { Currency, CURRENCY_SYMBOLS } from "@/types";
import { SUPPORTED_CURRENCIES } from "@/lib/constants";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { merchantAddress, merchantName, amount, currency, note, tip, splitConfig, webhookUrl } = body;

    if (!merchantAddress || !amount || !currency) {
      return NextResponse.json(
        { error: "Missing required fields: merchantAddress, amount, currency" },
        { status: 400 }
      );
    }

    if (!SUPPORTED_CURRENCIES.includes(currency)) {
      return NextResponse.json(
        { error: `Unsupported currency. Use: ${SUPPORTED_CURRENCIES.join(", ")}` },
        { status: 400 }
      );
    }

    if (amount <= 0) {
      return NextResponse.json({ error: "Amount must be positive" }, { status: 400 });
    }

    const payment = await createPayment({
      merchantAddress,
      merchantName: merchantName || "Merchant",
      amount,
      currency: currency as Currency,
      note,
      tip,
      splitConfig,
      webhookUrl,
    });

    const symbol = CURRENCY_SYMBOLS[payment.currency];
    const payUrl = `${process.env.NEXT_PUBLIC_APP_URL}/pay/${payment.id}`;
    const solanaPayUrl = `solana:${process.env.NEXT_PUBLIC_APP_URL}/api/pay?id=${payment.id}`;

    return NextResponse.json({
      payment,
      payUrl,
      solanaPayUrl,
      whatsappText: `Pay ${symbol}${amount.toLocaleString()} to ${payment.merchantName}: ${payUrl}`,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const merchantAddress = req.nextUrl.searchParams.get("merchant");
  const analyticsParam = req.nextUrl.searchParams.get("analytics");
  const currency = (req.nextUrl.searchParams.get("currency") || "USD") as Currency;

  if (!merchantAddress) {
    return NextResponse.json({ error: "Missing merchant address" }, { status: 400 });
  }

  if (analyticsParam === "true") {
    const analytics = getPaymentAnalytics(merchantAddress, currency);
    return NextResponse.json(analytics);
  }

  const payments = getMerchantPayments(merchantAddress);
  return NextResponse.json({ payments });
}
