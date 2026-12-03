"use client";

import { useState, useEffect, useCallback } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import Link from "next/link";
import { Currency, CURRENCY_SYMBOLS, Payment } from "@/types";

export default function MerchantDashboard() {
  const { publicKey, connected } = useWallet();
  const [currency, setCurrency] = useState<Currency>("USD");
  const [payments, setPayments] = useState<Payment[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<"overview" | "payments" | "analytics">("overview");

  const merchantAddress = publicKey?.toString() || "";

  const loadDashboard = useCallback(async () => {
    if (!merchantAddress) return;
    setLoading(true);
    try {
      const [paymentsRes, analyticsRes] = await Promise.all([
        fetch(`/api/payments?merchant=${merchantAddress}&currency=${currency}`),
        fetch(`/api/payments?merchant=${merchantAddress}&currency=${currency}&analytics=true`),
      ]);
      const paymentsData = await paymentsRes.json();
      const analyticsData = await analyticsRes.json();
      setPayments(paymentsData.payments || []);
      setAnalytics(analyticsData);
      setLoaded(true);
    } catch {} finally {
      setLoading(false);
    }
  }, [merchantAddress, currency]);

  useEffect(() => {
    if (connected && merchantAddress) {
      loadDashboard();
    }
  }, [connected, merchantAddress, loadDashboard]);

  useEffect(() => {
    if (!loaded || !merchantAddress) return;
    const interval = setInterval(loadDashboard, 10_000);
    return () => clearInterval(interval);
  }, [loaded, merchantAddress, loadDashboard]);

  const symbol = CURRENCY_SYMBOLS[currency];

  /* ── Not connected ── */
  if (!connected) {
    return (
      <main className="min-h-screen flex items-center justify-center px-4">
        <div className="card max-w-sm w-full text-center space-y-5">
          <div className="w-16 h-16 mx-auto rounded-[16px] bg-[var(--green-wash)] border border-[rgba(92,206,20,0.25)] flex items-center justify-center">
            <svg className="w-8 h-8 text-[var(--green-face)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
            </svg>
          </div>
          <h1 className="text-xl font-bold text-[var(--fg)]">Connect Your Wallet</h1>
          <p className="text-sm text-[var(--muted)]">
            Connect your Solana wallet to view your merchant dashboard, payments, and analytics.
          </p>
          <p className="text-xs text-[var(--faint)]">
            Use the Connect&nbsp;Wallet button in the navigation bar
          </p>
        </div>
      </main>
    );
  }

  /* ── Loading ── */
  if (loading && !loaded) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="animate-spin w-8 h-8 border-2 border-[var(--green-face)] border-t-transparent rounded-full mx-auto" />
          <p className="text-[var(--muted)] text-sm">Loading dashboard…</p>
        </div>
      </main>
    );
  }

  const paidPayments = payments.filter((p) => p.status === "paid");
  const pendingPayments = payments.filter((p) => p.status === "pending");

  const BAR_COLORS = [
    "bg-[var(--green-face)]",
    "bg-[#a855f7]",
    "bg-[#f5b13d]",
    "bg-[#38bdf8]",
    "bg-[#fb7185]",
  ];

  return (
    <main className="min-h-screen">
      <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[var(--fg)]">Dashboard</h1>
            <p className="text-sm text-[var(--muted)] font-mono mt-0.5">
              {merchantAddress.slice(0, 8)}…{merchantAddress.slice(-4)}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as Currency)}
              className="px-3 py-2 rounded-[10px] text-sm appearance-none cursor-pointer"
              style={{ background: "var(--surface)", border: "1px solid var(--border-strong)", color: "var(--fg)" }}
            >
              {(["NGN", "USD", "GBP", "EUR", "PHP"] as Currency[]).map((c) => (
                <option key={c} value={c} style={{ background: "var(--bg)" }}>
                  {CURRENCY_SYMBOLS[c]} {c}
                </option>
              ))}
            </select>
            <Link href="/merchant/create" className="btn-primary text-sm py-2.5 px-4">
              + New Payment
            </Link>
          </div>
        </div>

        {/* Stats cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              label: "Total Received",
              value: `${analytics?.totalVolumeUsdc?.toFixed(2) || "0.00"}`,
              sub: "USDC",
              accent: "var(--green-hi)",
            },
            {
              label: `Volume (${currency})`,
              value: `${symbol}${(analytics?.totalVolumeFiat || 0).toLocaleString()}`,
              sub: `${analytics?.totalPayments || 0} payments`,
              accent: "#38bdf8",
            },
            {
              label: "Pending",
              value: `${pendingPayments.length}`,
              sub: "awaiting payment",
              accent: "var(--amber, #f5b13d)",
            },
            {
              label: "Top Token",
              value: analytics?.tokenBreakdown?.[0]?.symbol || "—",
              sub: analytics?.tokenBreakdown?.[0]
                ? `${analytics.tokenBreakdown[0].percentage.toFixed(0)}% of payments`
                : "No data yet",
              accent: "#a855f7",
            },
          ].map((stat) => (
            <div key={stat.label} className="stat-card">
              <p className="text-sm text-[var(--muted)]">{stat.label}</p>
              <p className="text-2xl font-bold text-[var(--fg)] mt-1">{stat.value}</p>
              <p className="text-xs mt-0.5" style={{ color: stat.accent }}>{stat.sub}</p>
            </div>
          ))}
        </div>

        {/* Fiat protection insight */}
        {analytics?.totalVolumeUsdc > 0 && (
          <div className="note">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <svg className="w-4 h-4 text-[var(--green-hi)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
                  </svg>
                  <p className="text-sm font-medium text-[var(--green-hi)]">Fiat Protection Active</p>
                </div>
                <p className="text-[var(--fg)] mt-1">
                  Your {analytics.totalVolumeUsdc.toFixed(2)} USDC is settled in stable dollars
                </p>
                <p className="text-sm text-[var(--muted)] mt-1">
                  Sales priced in {currency} but settled in USDC — protected from local currency volatility.
                </p>
              </div>
              <span className="shrink-0 inline-flex px-3 py-1 rounded-full text-xs font-medium" style={{ background: "var(--green-wash)", color: "var(--green-hi)", border: "1px solid rgba(92,206,20,0.25)" }}>
                Protected
              </span>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-1 p-1 rounded-[10px] w-fit" style={{ background: "var(--surface)", border: "1px solid var(--border)" }}>
          {(["overview", "payments", "analytics"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-5 py-2 rounded-[6px] text-sm font-medium transition-colors ${
                tab === t
                  ? "text-[var(--fg)]"
                  : "text-[var(--muted)] hover:text-[var(--fg-2)]"
              }`}
              style={tab === t ? { background: "var(--surface-2)" } : undefined}
            >
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>

        {/* Overview tab */}
        {tab === "overview" && (
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Token breakdown */}
            <div className="card">
              <h3 className="font-semibold text-[var(--fg)] mb-4">Customers Paid With</h3>
              {analytics?.tokenBreakdown?.length > 0 ? (
                <div className="space-y-3">
                  {analytics.tokenBreakdown.map((t: any, i: number) => (
                    <div key={t.symbol} className="flex items-center gap-3">
                      <span className="text-sm font-medium text-[var(--fg-2)] w-14">{t.symbol}</span>
                      <div className="flex-1 rounded-full h-5 overflow-hidden" style={{ background: "var(--surface-2)" }}>
                        <div
                          className={`h-full rounded-full ${BAR_COLORS[i % BAR_COLORS.length]} transition-all`}
                          style={{ width: `${Math.max(t.percentage, 3)}%` }}
                        />
                      </div>
                      <span className="text-sm text-[var(--muted)] w-20 text-right">
                        {t.percentage.toFixed(0)}% ({t.count})
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[var(--muted)] text-center py-8 text-sm">
                  No payment data yet
                </p>
              )}
            </div>

            {/* Recent payments */}
            <div className="card">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-[var(--fg)]">Recent Payments</h3>
                <button
                  onClick={() => setTab("payments")}
                  className="text-sm text-[var(--green-hi)] hover:text-[var(--green-face)] transition"
                >
                  View all
                </button>
              </div>
              {payments.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-[var(--muted)] text-sm">No payments yet.</p>
                  <Link href="/merchant/create" className="text-sm text-[var(--green-hi)] hover:text-[var(--green-face)] transition mt-1 inline-block">
                    Create your first payment
                  </Link>
                </div>
              ) : (
                <div className="space-y-1">
                  {payments.slice(0, 5).map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between py-3 last:border-0"
                      style={{ borderBottom: "1px solid var(--border)" }}
                    >
                      <div>
                        <p className="font-medium text-[var(--fg)] text-sm">
                          {symbol}{p.amount.toLocaleString()}
                        </p>
                        <p className="text-xs text-[var(--muted)]">
                          {p.note || `#${p.id}`} · {new Date(p.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="text-right flex items-center gap-2">
                        <span
                          className="px-2.5 py-1 rounded-[6px] text-xs font-medium"
                          style={
                            p.status === "paid"
                              ? { background: "var(--green-wash)", color: "var(--green-hi)", border: "1px solid rgba(92,206,20,0.25)" }
                              : p.status === "expired"
                                ? { background: "var(--surface-2)", color: "var(--muted)", border: "1px solid var(--border)" }
                                : { background: "rgba(245,177,61,0.12)", color: "#f5b13d", border: "1px solid rgba(245,177,61,0.25)" }
                          }
                        >
                          {p.status}
                        </span>
                        {p.payerTokenSymbol && (
                          <span className="text-xs text-[var(--muted)]">{p.payerTokenSymbol}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Payments tab */}
        {tab === "payments" && (
          <div className="card !p-0 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr style={{ borderBottom: "1px solid var(--border-strong)" }}>
                    <th className="text-left text-xs font-medium text-[var(--muted)] px-4 py-3 uppercase tracking-wider">ID</th>
                    <th className="text-left text-xs font-medium text-[var(--muted)] px-4 py-3 uppercase tracking-wider">Amount</th>
                    <th className="text-left text-xs font-medium text-[var(--muted)] px-4 py-3 uppercase tracking-wider">USDC</th>
                    <th className="text-left text-xs font-medium text-[var(--muted)] px-4 py-3 uppercase tracking-wider">Token</th>
                    <th className="text-left text-xs font-medium text-[var(--muted)] px-4 py-3 uppercase tracking-wider">Status</th>
                    <th className="text-left text-xs font-medium text-[var(--muted)] px-4 py-3 uppercase tracking-wider">Date</th>
                    <th className="text-left text-xs font-medium text-[var(--muted)] px-4 py-3 uppercase tracking-wider">Note</th>
                    <th className="text-left text-xs font-medium text-[var(--muted)] px-4 py-3"></th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((p) => (
                    <tr key={p.id} className="transition-colors hover:bg-[var(--surface-2)]" style={{ borderBottom: "1px solid var(--border)" }}>
                      <td className="px-4 py-3 font-mono text-xs text-[var(--muted)]">{p.id}</td>
                      <td className="px-4 py-3 font-medium text-[var(--fg)] text-sm">
                        {symbol}{p.amount.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-sm text-[var(--fg-2)]">
                        {p.usdcAmount.toFixed(2)}
                      </td>
                      <td className="px-4 py-3 text-sm text-[var(--fg-2)]">
                        {p.payerTokenSymbol || "—"}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className="px-2.5 py-1 rounded-[6px] text-xs font-medium"
                          style={
                            p.status === "paid"
                              ? { background: "var(--green-wash)", color: "var(--green-hi)" }
                              : p.status === "expired"
                                ? { background: "var(--surface-2)", color: "var(--muted)" }
                                : { background: "rgba(245,177,61,0.12)", color: "#f5b13d" }
                          }
                        >
                          {p.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--muted)]">
                        {new Date(p.createdAt).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--muted)] max-w-[120px] truncate">
                        {p.note || "—"}
                      </td>
                      <td className="px-4 py-3">
                        {p.status === "paid" && (
                          <Link
                            href={`/receipt/${p.id}`}
                            className="text-xs text-[var(--green-hi)] hover:text-[var(--green-face)] transition"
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
            {payments.length === 0 && (
              <p className="text-center text-[var(--muted)] py-12 text-sm">No payments found.</p>
            )}
          </div>
        )}

        {/* Analytics tab */}
        {tab === "analytics" && analytics && (
          <div className="space-y-6">
            <div className="grid gap-6 sm:grid-cols-2">
              <div className="card">
                <h3 className="font-semibold text-[var(--fg)] mb-4">Token Distribution</h3>
                {analytics.tokenBreakdown?.length > 0 ? (
                  <div className="space-y-4">
                    {analytics.tokenBreakdown.map((t: any, i: number) => (
                      <div key={t.symbol}>
                        <div className="flex justify-between text-sm mb-1">
                          <span className="font-medium text-[var(--fg-2)]">{t.symbol}</span>
                          <span className="text-[var(--muted)]">
                            {t.count} payment{t.count !== 1 ? "s" : ""} ({t.percentage.toFixed(1)}%)
                          </span>
                        </div>
                        <div className="w-full rounded-full h-3 overflow-hidden" style={{ background: "var(--surface-2)" }}>
                          <div
                            className={`h-full rounded-full ${BAR_COLORS[i % BAR_COLORS.length]} transition-all`}
                            style={{ width: `${Math.max(t.percentage, 2)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[var(--muted)] text-sm">No payment data yet.</p>
                )}
              </div>

              <div className="card">
                <h3 className="font-semibold text-[var(--fg)] mb-4">Summary</h3>
                <div className="space-y-1">
                  {[
                    { label: "Total Payments", value: `${analytics.totalPayments}` },
                    { label: "Total USDC", value: `${analytics.totalVolumeUsdc.toFixed(2)} USDC` },
                    { label: `Volume (${currency})`, value: `${symbol}${analytics.totalVolumeFiat.toLocaleString()}` },
                    {
                      label: "Avg. Payment",
                      value: analytics.totalPayments > 0
                        ? `${symbol}${(analytics.totalVolumeFiat / analytics.totalPayments).toLocaleString(undefined, { maximumFractionDigits: 0 })}`
                        : "—",
                    },
                  ].map((row) => (
                    <div
                      key={row.label}
                      className="flex justify-between items-center py-3 last:border-0"
                      style={{ borderBottom: "1px solid var(--border)" }}
                    >
                      <span className="text-sm text-[var(--muted)]">{row.label}</span>
                      <span className="font-semibold text-[var(--fg)]">{row.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="text-center">
              <button
                onClick={() => {
                  const csv = [
                    "ID,Amount,Currency,USDC,Token,Status,Date,Note,TxSignature",
                    ...payments.map((p) =>
                      [
                        p.id,
                        p.amount,
                        p.currency,
                        p.usdcAmount.toFixed(6),
                        p.payerTokenSymbol || "",
                        p.status,
                        new Date(p.createdAt).toISOString(),
                        `"${(p.note || "").replace(/"/g, '""')}"`,
                        p.txSignature || "",
                      ].join(",")
                    ),
                  ].join("\n");
                  const blob = new Blob([csv], { type: "text/csv" });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = `anypay-payments-${new Date().toISOString().slice(0, 10)}.csv`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="btn-ghost text-sm"
              >
                Export CSV
              </button>
            </div>
          </div>
        )}

        <footer className="text-center text-xs text-[var(--faint)] py-4">
          Data by{" "}
          <a href="https://www.coingecko.com/en/api" className="text-[var(--green-hi)] hover:text-[var(--green-face)] transition">
            CoinGecko API
          </a>
          {" · "}AnyPay
        </footer>
      </div>
    </main>
  );
}
