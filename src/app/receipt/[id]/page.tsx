"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Payment, CURRENCY_SYMBOLS } from "@/types";
import Link from "next/link";

export default function ReceiptPage() {
  const params = useParams();
  const id = params.id as string;
  const [payment, setPayment] = useState<Payment | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/payments/${id}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.error) setError(data.error);
        else setPayment(data.payment);
      })
      .catch(() => setError("Failed to load receipt"))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleShare() {
    const url = window.location.href;
    const text = payment
      ? `Payment of ${CURRENCY_SYMBOLS[payment.currency]}${payment.amount.toLocaleString()} to ${payment.merchantName} — AnyPay`
      : "AnyPay Receipt";

    if (navigator.share) {
      try {
        await navigator.share({ title: "AnyPay Receipt", text, url });
        return;
      } catch {}
    }
    await navigator.clipboard.writeText(url);
    alert("Receipt link copied to clipboard");
  }

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-[3px] border-[var(--green-hi)] border-t-transparent rounded-full" />
      </main>
    );
  }

  if (error || !payment) {
    return (
      <main className="min-h-screen flex items-center justify-center px-4">
        <div className="card max-w-sm w-full text-center space-y-4">
          <h1 className="text-lg font-semibold text-[var(--fg)]">{error || "Receipt not found"}</h1>
          <Link href="/" className="text-sm text-[var(--green-hi)] hover:text-[var(--green-face)] transition underline">
            Go home
          </Link>
        </div>
      </main>
    );
  }

  if (payment.status !== "paid") {
    return (
      <main className="min-h-screen flex items-center justify-center px-4">
        <div className="card max-w-sm w-full text-center space-y-4">
          <h1 className="text-xl font-semibold text-[var(--fg)]">Payment not completed</h1>
          <p className="text-sm text-[var(--muted)]">
            This payment is <span className="font-medium text-[var(--fg-2)]">{payment.status}</span>.
            Receipts are available after the payment confirms on chain.
          </p>
          <Link href="/" className="text-sm text-[var(--green-hi)] hover:text-[var(--green-face)] transition underline">
            Go home
          </Link>
        </div>
      </main>
    );
  }

  const symbol = CURRENCY_SYMBOLS[payment.currency];

  return (
    <main className="min-h-screen flex items-center justify-center px-4 py-10">
      <div className="max-w-sm w-full">
        <div className="rounded-[16px] overflow-hidden border border-[var(--border)]" style={{ background: "var(--surface)" }}>
          {/* Header */}
          <div className="px-6 py-8 text-center" style={{ background: "var(--green-face)" }}>
            <div className="w-16 h-16 mx-auto rounded-full bg-[rgba(11,42,0,0.2)] flex items-center justify-center mb-3">
              <svg className="w-10 h-10 text-[var(--green-ink)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h1 className="text-3xl font-bold text-[var(--green-ink)]">
              {symbol}{payment.amount.toLocaleString()}
            </h1>
            <p className="text-sm text-[var(--green-ink)]/70 mt-1">
              Paid to {payment.merchantName}
            </p>
          </div>

          {/* Details */}
          <div className="px-6 py-6 space-y-4">
            <div className="flex justify-between text-sm">
              <span className="text-[var(--muted)]">USDC received</span>
              <span className="font-medium text-[var(--fg)]">
                {payment.usdcAmount.toFixed(2)} USDC
              </span>
            </div>

            {payment.payerTokenSymbol && (
              <div className="flex justify-between text-sm">
                <span className="text-[var(--muted)]">Paid with</span>
                <span className="font-medium text-[var(--fg)]">
                  {payment.payerTokenAmount?.toLocaleString()} {payment.payerTokenSymbol}
                </span>
              </div>
            )}

            {payment.payerAddress && (
              <div className="flex justify-between text-sm">
                <span className="text-[var(--muted)]">From</span>
                <span className="font-mono text-xs text-[var(--fg-2)]">
                  {payment.payerAddress.slice(0, 6)}...{payment.payerAddress.slice(-4)}
                </span>
              </div>
            )}

            <div className="flex justify-between text-sm">
              <span className="text-[var(--muted)]">To</span>
              <span className="font-mono text-xs text-[var(--fg-2)]">
                {payment.merchantAddress.slice(0, 6)}...{payment.merchantAddress.slice(-4)}
              </span>
            </div>

            {payment.note && (
              <div className="flex justify-between text-sm">
                <span className="text-[var(--muted)]">Note</span>
                <span className="text-[var(--fg)]">{payment.note}</span>
              </div>
            )}

            <div className="flex justify-between text-sm">
              <span className="text-[var(--muted)]">Date</span>
              <span className="text-[var(--fg)]">
                {new Date(payment.paidAt!).toLocaleString()}
              </span>
            </div>

            <div className="flex justify-between text-sm">
              <span className="text-[var(--muted)]">Payment ID</span>
              <span className="font-mono text-xs text-[var(--fg-2)]">{payment.id}</span>
            </div>

            {payment.txSignature && (
              <a
                href={`https://solscan.io/tx/${payment.txSignature}`}
                target="_blank"
                rel="noopener noreferrer"
                className="block text-center text-sm text-[var(--green-hi)] hover:text-[var(--green-face)] underline transition"
              >
                View transaction on Solscan ↗
              </a>
            )}

            <hr className="border-[var(--border)]" />

            <button
              onClick={handleShare}
              className="btn-ghost w-full text-sm"
            >
              Share Receipt
            </button>
          </div>

          {/* Attribution */}
          <div className="px-6 pb-6 text-center">
            <p className="text-xs text-[var(--faint)]">
              Data by{" "}
              <a
                href="https://www.coingecko.com/en/api"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--green-hi)] hover:text-[var(--green-face)] transition"
              >
                CoinGecko API
              </a>
              {" · "}Powered by AnyPay
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
