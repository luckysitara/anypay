import { NextRequest, NextResponse } from "next/server";
import { verifySignature, verifyNonce, createSession } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const { walletAddress, signature, nonce } = await req.json();
    if (!walletAddress || !signature || !nonce) {
      return NextResponse.json(
        { error: "Missing walletAddress, signature, or nonce" },
        { status: 400 }
      );
    }

    if (!verifyNonce(walletAddress, nonce)) {
      return NextResponse.json(
        { error: "Invalid or expired nonce" },
        { status: 401 }
      );
    }

    const message = `Sign in to AnyPay\nNonce: ${nonce}`;
    if (!verifySignature(walletAddress, signature, message)) {
      return NextResponse.json(
        { error: "Invalid signature" },
        { status: 401 }
      );
    }

    const token = createSession(walletAddress);

    const res = NextResponse.json({ token, walletAddress });
    res.cookies.set("anypay_session", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 86400,
      path: "/",
    });

    return res;
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
