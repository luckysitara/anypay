"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Currency, CURRENCY_SYMBOLS, Payment } from "@/types";

interface Analytics {
  totalPayments: number;
  totalVolumeFiat: number;
  totalVolumeUsdc: number;
  currency: Currency;
  tokenBreakdown: { symbol: string; count: number; percentage: number }[];
  dailyVolume: { date: string; amount: number }[];
  fiatProtection: number;
}

const TOKEN_COLORS: Record<string, string> = {
  SOL: "bg-purple-500",
  USDC: "bg-blue-500",
  BONK: "bg-orange-500",
  JUP: "bg-teal-500",
  WIF: "bg-pink-500",
  RAY: "bg-cyan-500",
};

function tokenColor(symbol: string): string {
  return TOKEN_COLORS[symbol] || "bg-gray-500";
}

export default function AnalyticsPage() {
  const searchParams = useSearchParams();
  const initialAddress = searchParams.get("merchant") || "";
  const initialCurrency = (searchParams.get("currency") || "NGN") as Currency;

  const [merchantAddress, setMerchantAddress] = useState(initialAddress);
  const [currency, setCurrency] = useState<Currency>(initialCurrency);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (initialAddress) loadData(initialAddress, initialCurrency);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function loadData(addr?: string, cur?: Currency) {
    const a = addr || merchantAddress;
    const c = cur || currency;
    if (!a) return;
    setLoading(true);
    try {
      const [aRes, pRes] = await Promise.all([
        fetch(`/api/payments?merchant=${a}&currency=${c}&analytics=true`),
        fetch(`/api/payments?merchant=${a}&currency=${c}`),
      ]);
      const aData = await aRes.json();
      const pData = await pRes.json();
      setAnalytics(aData);
      setPayments(pData.payments || []);
      setLoaded(true);
    } catch {
      alert("Failed to load analytics");
    } finally {
      setLoading(false);
    }
  }

  const symbol = CURRENCY_SYMBOLS[currency];

  if (!loaded) {
    return (
      <main className="min-h-screen flex items-center justify-center px-4">
        <div className="max-w-md w-full space-y-6">
          <div className="text-center space-y-2">
            <Link href="/" className="text-2xl font-bold text-gray-900 dark:text-white">
              Any<span className="text-brand-500">Pay</span>
            </Link>
            <h1 className="text-xl font-semibold text-gray-900 dark:text-white">
              Analytics
            </h1>
          </div>
          <div className="space-y-4">
            <input
              type="text"
              value={merchantAddress}
              onChange={(e) => setMerchantAddress(e.target.value)}
              placeholder="Merchant Solana address"
              className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-brand-500 outline-none"
            />
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as Currency)}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
            >
              {(["NGN", "USD", "GBP", "EUR", "PHP"] as Currency[]).map((c) => (
                <option key={c} value={c}>
                  {CURRENCY_SYMBOLS[c]} {c}
                </option>
              ))}
            </select>
            <button
              onClick={() => loadData()}
              disabled={loading || !merchantAddress}
              className="w-full py-3 bg-brand-500 text-white rounded-xl font-semibold hover:bg-brand-600 disabled:opacity-50 transition"
            >
              {loading ? "Loading..." : "View Analytics"}
            </button>
          </div>
        </div>
      </main>
    );
  }

  const paidPayments = payments.filter((p) => p.status === "paid");

  return (
    <main className="min-h-screen px-4 py-8">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <Link
              href="/"
              className="text-2xl font-bold text-gray-900 dark:text-white"
            >
              Any<span className="text-brand-500">Pay</span>
            </Link>
            <p className="text-sm text-gray-500">
              Analytics ·{" "}
              {merchantAddress.slice(0, 8)}...{merchantAddress.slice(-4)}
            </p>
          </div>
          <div className="flex gap-2">
            <select
              value={currency}
              onChange={(e) => {
                setCurrency(e.target.value as Currency);
                loadData(merchantAddress, e.target.value as Currency);
              }}
              className="px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm text-gray-900 dark:text-white"
            >
              {(["NGN", "USD", "GBP", "EUR", "PHP"] as Currency[]).map((c) => (
                <option key={c} value={c}>
                  {CURRENCY_SYMBOLS[c]} {c}
                </option>
              ))}
            </select>
            <Link
              href="/merchant/create"
              className="px-4 py-2 bg-brand-500 text-white rounded-lg text-sm font-medium hover:bg-brand-600 transition"
            >
              + New Payment
            </Link>
          </div>
        </div>

        {analytics && (
          <>
            {/* Summary cards */}
            <div className="grid gap-4 sm:grid-cols-4">
              <div className="p-5 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900">
                <p className="text-xs text-gray-500 uppercase tracking-wide">
                  Total USDC
                </p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                  {analytics.totalVolumeUsdc.toFixed(2)}
                </p>
              </div>
              <div className="p-5 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900">
                <p className="text-xs text-gray-500 uppercase tracking-wide">
                  Volume ({currency})
                </p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                  {symbol}
                  {analytics.totalVolumeFiat.toLocaleString()}
                </p>
              </div>
              <div className="p-5 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900">
                <p className="text-xs text-gray-500 uppercase tracking-wide">
                  Payments
                </p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                  {analytics.totalPayments}
                </p>
              </div>
              <div className="p-5 rounded-2xl border border-brand-200 dark:border-brand-800 bg-brand-50 dark:bg-brand-950/20">
                <p className="text-xs text-brand-600 uppercase tracking-wide">
                  Fiat Protection
                </p>
                <p className="text-2xl font-bold text-brand-700 dark:text-brand-400 mt-1">
                  {analytics.fiatProtection >= 0 ? "+" : ""}
                  {symbol}
                  {Math.abs(analytics.fiatProtection).toLocaleString()}
                </p>
                <p className="text-xs text-brand-500 mt-0.5">
                  {analytics.fiatProtection >= 0
                    ? "saved vs holding " + currency.toLowerCase()
                    : "less than holding " + currency.toLowerCase()}
                </p>
              </div>
            </div>

            {/* Token breakdown */}
            {analytics.tokenBreakdown.length > 0 && (
              <div className="p-6 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900">
                <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-5">
                  Customers Paid With
                </h2>

                {/* Stacked bar */}
                <div className="h-6 rounded-full overflow-hidden flex mb-4">
                  {analytics.tokenBreakdown.map((t) => (
                    <div
                      key={t.symbol}
                      className={`${tokenColor(t.symbol)} transition-all`}
                      style={{ width: `${t.percentage}%` }}
                      title={`${t.symbol}: ${t.percentage.toFixed(1)}%`}
                    />
                  ))}
                </div>

                {/* Legend + detail rows */}
                <div className="space-y-3">
                  {analytics.tokenBreakdown.map((t) => (
                    <div key={t.symbol} className="flex items-center gap-3">
                      <span
                        className={`w-3 h-3 rounded-full ${tokenColor(t.symbol)}`}
                      />
                      <span className="text-sm font-medium text-gray-700 dark:text-gray-300 w-14">
                        {t.symbol}
                      </span>
                      <div className="flex-1 bg-gray-100 dark:bg-gray-800 rounded-full h-3 overflow-hidden">
                        <div
                          className={`${tokenColor(t.symbol)} h-full rounded-full transition-all`}
                          style={{ width: `${t.percentage}%` }}
                        />
                      </div>
                      <span className="text-sm text-gray-500 w-20 text-right">
                        {t.count} ({t.percentage.toFixed(0)}%)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* Payments table */}
        <div className="space-y-4">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">
            Recent Payments
          </h2>
          {paidPayments.length === 0 ? (
            <p className="text-gray-400 text-center py-8 text-sm">
              No completed payments yet.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-800">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 dark:bg-gray-900">
                  <tr className="text-left text-xs text-gray-500 uppercase tracking-wide">
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">USDC</th>
                    <th className="px-4 py-3">Token</th>
                    <th className="px-4 py-3">Note</th>
                    <th className="px-4 py-3">Tx</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {paidPayments.map((p) => (
                    <tr
                      key={p.id}
                      className="hover:bg-gray-50 dark:hover:bg-gray-900/50"
                    >
                      <td className="px-4 py-3 text-gray-700 dark:text-gray-300 whitespace-nowrap">
                        {new Date(p.paidAt!).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3 font-medium text-gray-900 dark:text-white whitespace-nowrap">
                        {symbol}
                        {p.amount.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                        {p.usdcAmount.toFixed(2)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${
                            p.payerTokenSymbol === "USDC"
                              ? "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400"
                              : "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300"
                          }`}
                        >
                          {p.payerTokenSymbol || "USDC"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-500 max-w-[120px] truncate">
                        {p.note || "—"}
                      </td>
                      <td className="px-4 py-3">
                        {p.txSignature ? (
                          <a
                            href={`https://solscan.io/tx/${p.txSignature}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-brand-500 hover:underline text-xs"
                          >
                            View ↗
                          </a>
                        ) : (
                          <Link
                            href={`/receipt/${p.id}`}
                            className="text-brand-500 hover:underline text-xs"
                          >
                            Receipt
                          </Link>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Attribution */}
        <p className="text-xs text-center text-gray-400 pb-4">
          Data by{" "}
          <a
            href="https://www.coingecko.com/en/api"
            className="underline hover:text-brand-500"
          >
            CoinGecko API
          </a>
          {" · "}AnyPay
        </p>
      </div>
    </main>
  );
}
