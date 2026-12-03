import { NextRequest, NextResponse } from "next/server";
import { generateNonce } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const { walletAddress } = await req.json();
    if (!walletAddress) {
      return NextResponse.json(
        { error: "Missing walletAddress" },
        { status: 400 }
      );
    }
    const nonce = generateNonce(walletAddress);
    return NextResponse.json({ nonce });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
