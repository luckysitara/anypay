import { NextRequest, NextResponse } from "next/server";
import { getPayment, updatePayment } from "@/lib/payments";

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const payment = getPayment(params.id);
  if (!payment) {
    return NextResponse.json({ error: "Payment not found" }, { status: 404 });
  }

  if (payment.status === "pending" && payment.expiresAt < Date.now()) {
    updatePayment(params.id, { status: "expired" });
    payment.status = "expired";
  }

  return NextResponse.json({ payment });
}
