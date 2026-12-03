import { PublicKey } from "@solana/web3.js";
import nacl from "tweetnacl";
import bs58 from "bs58";

const nonces = new Map<string, { nonce: string; expiresAt: number }>();

export function generateNonce(walletAddress: string): string {
  const nonce = bs58.encode(
    Buffer.from(crypto.getRandomValues(new Uint8Array(32)))
  );
  nonces.set(walletAddress, { nonce, expiresAt: Date.now() + 5 * 60 * 1000 });
  return nonce;
}

export function verifySignature(
  walletAddress: string,
  signature: string,
  message: string
): boolean {
  try {
    const pubkey = new PublicKey(walletAddress);
    const msgBytes = new TextEncoder().encode(message);
    const sigBytes = bs58.decode(signature);
    return nacl.sign.detached.verify(msgBytes, sigBytes, pubkey.toBytes());
  } catch {
    return false;
  }
}

export function verifyNonce(walletAddress: string, nonce: string): boolean {
  const entry = nonces.get(walletAddress);
  if (!entry) return false;
  if (entry.nonce !== nonce || entry.expiresAt < Date.now()) {
    nonces.delete(walletAddress);
    return false;
  }
  nonces.delete(walletAddress);
  return true;
}

const sessions = new Map<string, { walletAddress: string; expiresAt: number }>();

export function createSession(walletAddress: string): string {
  const token = bs58.encode(
    Buffer.from(crypto.getRandomValues(new Uint8Array(32)))
  );
  sessions.set(token, {
    walletAddress,
    expiresAt: Date.now() + 24 * 60 * 60 * 1000,
  });
  return token;
}

export function validateSession(token: string): string | null {
  const entry = sessions.get(token);
  if (!entry || entry.expiresAt < Date.now()) {
    if (entry) sessions.delete(token);
    return null;
  }
  return entry.walletAddress;
}
