import { NextRequest, NextResponse } from "next/server";
import { getPayment } from "@/lib/payments";
import { CURRENCY_SYMBOLS } from "@/types";
import { APP_URL } from "@/lib/constants";

const ACTIONS_CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Authorization, Content-Encoding, Accept-Encoding",
  "Access-Control-Expose-Headers": "X-Action-Version, X-Blockchain-Ids",
  "X-Action-Version": "2.0",
  "X-Blockchain-Ids": "solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp",
};

export async function OPTIONS() {
  return new NextResponse(null, { headers: ACTIONS_CORS_HEADERS });
}

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const payment = getPayment(params.id);
  if (!payment) {
    return NextResponse.json(
      { error: "Payment not found" },
      { status: 404, headers: ACTIONS_CORS_HEADERS }
    );
  }

  const symbol = CURRENCY_SYMBOLS[payment.currency];

  const action = {
    type: "action",
    icon: `${APP_URL}/icon.png`,
    title: `Pay ${symbol}${payment.amount.toLocaleString()} to ${payment.merchantName}`,
    description: payment.note || `Payment of ${symbol}${payment.amount.toLocaleString()}`,
    label: "Pay Now",
    links: {
      actions: [
        {
          label: `Pay ${symbol}${payment.amount.toLocaleString()}`,
          href: `${APP_URL}/api/pay?id=${params.id}`,
          type: "transaction",
        },
      ],
    },
  };

  return NextResponse.json(action, { headers: ACTIONS_CORS_HEADERS });
}

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const body = await req.json();
  const payRes = await fetch(`${APP_URL}/api/pay?id=${params.id}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  const data = await payRes.json();
  return NextResponse.json(data, {
    status: payRes.status,
    headers: ACTIONS_CORS_HEADERS,
  });
}
