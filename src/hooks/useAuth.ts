"use client";

import { useWallet } from "@solana/wallet-adapter-react";
import { useCallback, useEffect, useState } from "react";
import bs58 from "bs58";

interface AuthState {
  authenticated: boolean;
  loading: boolean;
  token: string | null;
}

export function useAuth() {
  const { publicKey, signMessage, connected } = useWallet();
  const [state, setState] = useState<AuthState>({
    authenticated: false,
    loading: false,
    token: null,
  });

  useEffect(() => {
    if (!connected) {
      setState({ authenticated: false, loading: false, token: null });
    }
  }, [connected]);

  const authenticate = useCallback(async () => {
    if (!publicKey || !signMessage) return false;

    setState((s) => ({ ...s, loading: true }));
    try {
      const walletAddress = publicKey.toBase58();

      const nonceRes = await fetch("/api/auth/nonce", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ walletAddress }),
      });
      const { nonce } = await nonceRes.json();

      const message = `Sign in to AnyPay\nNonce: ${nonce}`;
      const msgBytes = new TextEncoder().encode(message);
      const sigBytes = await signMessage(msgBytes);
      const signature = bs58.encode(sigBytes);

      const verifyRes = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ walletAddress, signature, nonce }),
      });

      if (!verifyRes.ok) {
        setState({ authenticated: false, loading: false, token: null });
        return false;
      }

      const { token } = await verifyRes.json();
      setState({ authenticated: true, loading: false, token });
      return true;
    } catch {
      setState({ authenticated: false, loading: false, token: null });
      return false;
    }
  }, [publicKey, signMessage]);

  return {
    ...state,
    authenticate,
    walletAddress: publicKey?.toBase58() || null,
    connected,
  };
}
