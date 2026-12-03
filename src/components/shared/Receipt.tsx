"use client";

import { Payment, CURRENCY_SYMBOLS } from "@/types";

interface ReceiptProps {
  payment: Payment;
}

export default function Receipt({ payment }: ReceiptProps) {
  const symbol = CURRENCY_SYMBOLS[payment.currency];
  const date = payment.paidAt
    ? new Date(payment.paidAt)
    : new Date(payment.createdAt);

  async function handleShare() {
    const text = `Payment of ${symbol}${payment.amount.toLocaleString()} to ${payment.merchantName} — Paid via AnyPay`;
    const url = `${window.location.origin}/receipt/${payment.id}`;

    if (navigator.share) {
      try {
        await navigator.share({ title: "AnyPay Receipt", text, url });
        return;
      } catch {}
    }
    await navigator.clipboard.writeText(url);
    alert("Receipt link copied!");
  }

  return (
    <div className="max-w-sm mx-auto bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 overflow-hidden shadow-sm">
      <div className="bg-brand-500 p-6 text-center text-white">
        <div className="text-4xl mb-2">✓</div>
        <p className="text-brand-100 text-sm">Payment confirmed</p>
        <p className="text-3xl font-bold mt-1">
          {symbol}
          {payment.amount.toLocaleString()}
        </p>
      </div>

      <div className="p-5 space-y-3">
        <Row label="To" value={payment.merchantName} />
        <Row label="USDC received" value={`${payment.usdcAmount.toFixed(2)} USDC`} />
        {payment.payerTokenSymbol && (
          <Row
            label="Paid with"
            value={`${payment.payerTokenAmount?.toLocaleString() ?? ""} ${payment.payerTokenSymbol}`}
          />
        )}
        <Row
          label="Date"
          value={date.toLocaleDateString(undefined, {
            day: "numeric",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })}
        />
        {payment.txSignature && (
          <Row
            label="Transaction"
            value={
              <a
                href={`https://solscan.io/tx/${payment.txSignature}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-brand-500 underline text-sm"
              >
                {payment.txSignature.slice(0, 8)}…
                {payment.txSignature.slice(-4)}
              </a>
            }
          />
        )}
        {payment.note && <Row label="Note" value={payment.note} />}
      </div>

      <div className="px-5 pb-4">
        <button
          onClick={handleShare}
          className="w-full py-2.5 border border-gray-200 dark:border-gray-700 rounded-xl text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition"
        >
          Share Receipt
        </button>
      </div>

      <div className="px-5 pb-4 text-center">
        <p className="text-[10px] text-gray-400">
          Data by{" "}
          <a
            href="https://www.coingecko.com/en/api"
            target="_blank"
            rel="noopener noreferrer"
            className="underline"
          >
            CoinGecko API
          </a>
          {" · "}AnyPay on Solana
        </p>
      </div>
    </div>
  );
}

function Row({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-gray-500">{label}</span>
      <span className="text-gray-900 dark:text-white font-medium">{typeof value === "string" ? value : value}</span>
    </div>
  );
}
