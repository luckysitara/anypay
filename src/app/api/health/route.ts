import { NextResponse } from "next/server";
import { getConnection } from "@/lib/solana";
import { getFeeBudgetRemaining } from "@/lib/rate-limit";

const startedAt = Date.now();

export async function GET() {
  try {
    const connection = getConnection();
    const slot = await connection.getSlot();

    return NextResponse.json({
      status: "ok",
      uptime: Math.floor((Date.now() - startedAt) / 1000),
      solana: {
        slot,
        connected: true,
      },
      feeBudget: {
        remainingLamports: getFeeBudgetRemaining(),
        remainingSol: getFeeBudgetRemaining() / 1e9,
      },
      timestamp: Date.now(),
    });
  } catch (err: any) {
    return NextResponse.json(
      {
        status: "degraded",
        uptime: Math.floor((Date.now() - startedAt) / 1000),
        solana: { connected: false, error: err.message },
        timestamp: Date.now(),
      },
      { status: 503 }
    );
  }
}
