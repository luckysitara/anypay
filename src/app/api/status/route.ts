import { NextResponse } from "next/server";
import { getConnection } from "@/lib/solana";
import { getFeeBudgetRemaining } from "@/lib/rate-limit";
import { getPendingPayments, getAllPaymentsCount } from "@/lib/payments";

const startedAt = Date.now();

export async function GET() {
  let rpcStatus: "ok" | "error" = "error";
  let slot: number | null = null;

  try {
    const connection = getConnection();
    slot = await connection.getSlot();
    rpcStatus = "ok";
  } catch {
    rpcStatus = "error";
  }

  const feeBudgetLamports = getFeeBudgetRemaining();
  const pending = getPendingPayments();

  return NextResponse.json({
    status: "running",
    uptime: Math.floor((Date.now() - startedAt) / 1000),
    solanaRpc: {
      status: rpcStatus,
      slot,
    },
    feeBudget: {
      remainingLamports: feeBudgetLamports,
      remainingSol: feeBudgetLamports / 1_000_000_000,
    },
    payments: {
      pending: pending.length,
      total: getAllPaymentsCount(),
    },
    timestamp: Date.now(),
  });
}
