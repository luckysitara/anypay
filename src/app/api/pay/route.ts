import { NextRequest, NextResponse } from "next/server";
import { getPayment, updatePayment } from "@/lib/payments";
import { APP_URL } from "@/lib/constants";

export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing payment id" }, { status: 400 });
  }

  const payment = getPayment(id);
  if (!payment) {
    return NextResponse.json({ error: "Payment not found" }, { status: 404 });
  }

  return NextResponse.json({
    label: payment.merchantName,
    icon: `${APP_URL}/icon.png`,
  });
}

export async function POST(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing payment id" }, { status: 400 });
  }

  const payment = getPayment(id);
  if (!payment) {
    return NextResponse.json({ error: "Payment not found" }, { status: 404 });
  }

  if (payment.status === "paid") {
    return NextResponse.json({ error: "Already paid" }, { status: 400 });
  }

  if (payment.expiresAt < Date.now()) {
    updatePayment(id, { status: "expired" });
    return NextResponse.json({ error: "Payment expired" }, { status: 400 });
  }

  try {
    const body = await req.json();
    const { account, token } = body;

    if (!account) {
      return NextResponse.json(
        { error: "Missing customer account" },
        { status: 400 }
      );
    }

    // TODO: Build the actual swap transaction using Jupiter
    // 1. Get quote from Jupiter (ExactOut to merchant's USDC)
    // 2. Build transaction with fee payer as server
    // 3. Simulate to verify merchant receives correct USDC
    // 4. Partially sign with fee payer
    // 5. Return serialized transaction for customer to sign

    return NextResponse.json({
      message: "Transaction building — connect with Solana Pay compatible wallet",
      paymentId: id,
      status: "pending_implementation",
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
