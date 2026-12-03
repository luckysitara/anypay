"use client";

import { useState, useCallback } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { Currency, CURRENCY_SYMBOLS, Payment, SplitConfig } from "@/types";
import PaymentQRCode from "@/components/merchant/QRCode";
import Link from "next/link";

const CURRENCIES: Currency[] = ["NGN", "USD", "GBP", "EUR", "PHP"];

export default function CreatePayment() {
  const { publicKey, connected } = useWallet();
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState<Currency>("USD");
  const [merchantName, setMerchantName] = useState("");
  const [note, setNote] = useState("");
  const [tipEnabled, setTipEnabled] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [paid, setPaid] = useState(false);
  const [copied, setCopied] = useState("");

  const [splitEnabled, setSplitEnabled] = useState(false);
  const [splits, setSplits] = useState<SplitConfig[]>([
    { address: "", label: "Supplier", percentage: 10 },
  ]);

  const merchantAddress = publicKey?.toString() || "";

  async function handleCreate() {
    if (!amount || !merchantAddress) return;
    setLoading(true);
    try {
      const body: any = {
        merchantAddress,
        merchantName: merchantName || "Merchant",
        amount: parseFloat(amount),
        currency,
        note: note || undefined,
        tipEnabled,
      };
      if (splitEnabled && splits.some((s) => s.address && s.percentage > 0)) {
        body.splitConfig = splits.filter((s) => s.address && s.percentage > 0);
      }
      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setResult(data);
      pollPaymentStatus(data.payment.id);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  }

  const pollPaymentStatus = useCallback((id: string) => {
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/payments/${id}`);
        const data = await res.json();
        if (data.payment?.status === "paid") {
          setPaid(true);
          setResult((prev: any) => ({ ...prev, payment: data.payment }));
          clearInterval(interval);
        }
      } catch {}
    }, 2000);
    setTimeout(() => clearInterval(interval), 300_000);
  }, []);

  function copyToClipboard(text: string, label: string) {
    navigator.clipboard.writeText(text);
    setCopied(label);
    setTimeout(() => setCopied(""), 2000);
  }

  /* ── Not connected ── */
  if (!connected) {
    return (
      <main className="min-h-screen flex items-center justify-center px-4">
        <div className="card max-w-sm w-full text-center space-y-5">
          <div className="w-16 h-16 mx-auto rounded-[16px] bg-[var(--green-wash)] border border-[rgba(92,206,20,0.25)] flex items-center justify-center">
            <svg className="w-8 h-8 text-[var(--green-face)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a2.25 2.25 0 00-2.25-2.25H15a3 3 0 11-6 0H5.25A2.25 2.25 0 003 12m18 0v6a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 18v-6m18 0V9M3 12V9m18 0a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 013 9m18 0V6a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 013 6v3" />
            </svg>
          </div>
          <h1 className="text-xl font-bold text-[var(--fg)]">Connect Your Wallet</h1>
          <p className="text-sm text-[var(--muted)]">
            Connect a Solana wallet to create payment requests and start accepting any token.
          </p>
          <p className="text-xs text-[var(--faint)]">
            Use the Connect&nbsp;Wallet button in the navigation bar
          </p>
        </div>
      </main>
    );
  }

  /* ── Paid ── */
  if (paid && result) {
    const symbol = CURRENCY_SYMBOLS[result.payment.currency as Currency];
    const p: Payment = result.payment;
    return (
      <main className="min-h-screen flex items-center justify-center px-4" style={{ background: "var(--green-face)" }}>
        <div className="max-w-md w-full text-center space-y-6" style={{ color: "var(--green-ink)" }}>
          <div className="w-24 h-24 mx-auto rounded-full bg-white/20 flex items-center justify-center">
            <svg className="w-14 h-14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <div>
            <h1 className="text-5xl font-bold">
              {symbol}{p.amount.toLocaleString()}
            </h1>
            <p className="text-lg mt-2 opacity-70">
              Received {p.usdcAmount.toFixed(2)} USDC
            </p>
          </div>
          {p.payerTokenSymbol && (
            <p className="text-sm opacity-60">Customer paid with {p.payerTokenSymbol}</p>
          )}
          {p.txSignature && (
            <a
              href={`https://solscan.io/tx/${p.txSignature}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block text-sm underline opacity-70 hover:opacity-100 transition"
            >
              View on Solscan ↗
            </a>
          )}
          <div className="flex gap-3 justify-center pt-4">
            <Link
              href={`/receipt/${p.id}`}
              className="px-6 py-3 bg-white/20 rounded-[10px] font-medium hover:bg-white/30 transition"
            >
              View Receipt
            </Link>
            <button
              onClick={() => { setResult(null); setPaid(false); setAmount(""); setNote(""); }}
              className="px-6 py-3 bg-white rounded-[10px] font-semibold hover:bg-white/90 transition"
              style={{ color: "var(--green-base)" }}
            >
              New Payment
            </button>
          </div>
        </div>
      </main>
    );
  }

  /* ── Result / waiting ── */
  if (result) {
    const symbol = CURRENCY_SYMBOLS[result.payment.currency as Currency];
    return (
      <main className="min-h-screen flex items-center justify-center px-4 py-8">
        <div className="max-w-md w-full space-y-6">
          <div className="text-center space-y-2">
            <span className="eyebrow">Waiting for payment</span>
            <h1 className="text-5xl font-bold text-[var(--fg)]" style={{ letterSpacing: "-0.035em" }}>
              {symbol}{result.payment.amount.toLocaleString()}
            </h1>
            <p className="text-[var(--muted)]">
              {result.payment.usdcAmount.toFixed(2)} USDC
            </p>
            {result.payment.note && (
              <p className="text-sm text-[var(--faint)]">{result.payment.note}</p>
            )}
          </div>

          <div className="card space-y-4">
            <div className="flex justify-center">
              <PaymentQRCode url={result.payUrl} size={200} />
            </div>
            <p className="text-xs text-center text-[var(--faint)]">
              Scan to open payment page
            </p>
          </div>

          <div className="space-y-2">
            <button
              onClick={() => copyToClipboard(result.payUrl, "link")}
              className="btn-primary w-full"
            >
              {copied === "link" ? "Copied!" : "Copy Payment Link"}
            </button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(result.whatsappText)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 w-full py-3 px-4 rounded-[10px] font-semibold text-[15px] text-white transition-colors"
              style={{ background: "#25D366" }}
            >
              Share on WhatsApp
            </a>
            <button
              onClick={() => copyToClipboard(result.solanaPayUrl, "solana")}
              className="btn-ghost w-full text-sm"
            >
              {copied === "solana" ? "Copied!" : "Copy Solana Pay URL"}
            </button>
          </div>

          <div className="flex items-center justify-center gap-2 text-sm text-[var(--muted)]">
            <span className="relative flex" style={{ width: 7, height: 7 }}>
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75" style={{ background: "var(--amber)" }} />
              <span className="relative inline-flex rounded-full h-full w-full" style={{ background: "var(--amber)" }} />
            </span>
            Waiting for payment…
          </div>

          <p className="text-xs text-center text-[var(--faint)]">
            Data by{" "}
            <a href="https://www.coingecko.com/en/api" className="text-[var(--green-hi)] hover:text-[var(--green-face)] transition">CoinGecko API</a>
          </p>
        </div>
      </main>
    );
  }

  /* ── Form ── */
  return (
    <main className="min-h-screen flex items-center justify-center px-4 py-8">
      <div className="max-w-lg w-full space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold text-[var(--fg)]" style={{ letterSpacing: "-0.02em" }}>
            Create Payment
          </h1>
          <p className="text-[var(--muted)] text-sm">
            Set a price in any currency — your customer pays with any token, you get USDC.
          </p>
        </div>

        <div className="card space-y-5">
          {/* Connected wallet badge */}
          <div className="flex items-center gap-2 px-3 py-2.5 rounded-[6px]" style={{ background: "var(--green-wash)", border: "1px solid rgba(92,206,20,0.25)" }}>
            <span className="rounded-full" style={{ width: 7, height: 7, background: "var(--green-hi)", boxShadow: "0 0 0 3px var(--green-wash)" }} />
            <span className="text-xs font-mono text-[var(--green-hi)]">
              {merchantAddress.slice(0, 6)}…{merchantAddress.slice(-4)}
            </span>
            <span className="text-xs text-[var(--faint)] ml-auto">Connected</span>
          </div>

          {/* Business name */}
          <div>
            <label className="block text-sm font-medium text-[var(--fg-2)] mb-1.5">Business name</label>
            <input
              type="text"
              value={merchantName}
              onChange={(e) => setMerchantName(e.target.value)}
              placeholder="Your business or display name"
              className="input-field"
            />
          </div>

          {/* Amount */}
          <div>
            <label className="block text-sm font-medium text-[var(--fg-2)] mb-1.5">Amount</label>
            <div className="flex gap-2">
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as Currency)}
                className="px-3 py-3 rounded-[10px] text-sm appearance-none cursor-pointer"
                style={{ background: "var(--surface)", border: "1px solid var(--border-strong)", color: "var(--fg)" }}
              >
                {CURRENCIES.map((c) => (
                  <option key={c} value={c} style={{ background: "var(--bg)" }}>
                    {CURRENCY_SYMBOLS[c]} {c}
                  </option>
                ))}
              </select>
              <div className="relative flex-1">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--muted)] text-xl font-semibold">
                  {CURRENCY_SYMBOLS[currency]}
                </span>
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  min="0"
                  step="any"
                  className="input-field pl-10 text-2xl font-semibold"
                />
              </div>
            </div>
          </div>

          {/* Note */}
          <div>
            <label className="block text-sm font-medium text-[var(--fg-2)] mb-1.5">
              Note <span className="text-[var(--faint)] font-normal">(optional)</span>
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="What is this payment for?"
              className="input-field"
            />
          </div>

          {/* Toggles */}
          <div className="space-y-3 pt-1">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-sm font-medium text-[var(--fg-2)]">Enable tips</span>
                <p className="text-xs text-[var(--faint)]">Let customers add a tip</p>
              </div>
              <button
                onClick={() => setTipEnabled(!tipEnabled)}
                className="relative w-11 h-6 rounded-full transition-colors"
                style={{ background: tipEnabled ? "var(--green-face)" : "var(--surface-2)" }}
              >
                <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${tipEnabled ? "left-[22px]" : "left-0.5"}`} />
              </button>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <span className="text-sm font-medium text-[var(--fg-2)]">Split settlement</span>
                <p className="text-xs text-[var(--faint)]">Split USDC across wallets</p>
              </div>
              <button
                onClick={() => setSplitEnabled(!splitEnabled)}
                className="relative w-11 h-6 rounded-full transition-colors"
                style={{ background: splitEnabled ? "var(--green-face)" : "var(--surface-2)" }}
              >
                <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${splitEnabled ? "left-[22px]" : "left-0.5"}`} />
              </button>
            </div>
          </div>

          {/* Split config */}
          {splitEnabled && (
            <div className="space-y-3 p-4 rounded-[10px]" style={{ background: "var(--bg-2)", border: "1px solid var(--border)" }}>
              <p className="text-xs text-[var(--muted)]">Split each payment across multiple wallets</p>
              {splits.map((split, i) => (
                <div key={i} className="flex gap-2">
                  <input
                    type="text"
                    value={split.label}
                    onChange={(e) => { const n = [...splits]; n[i] = { ...split, label: e.target.value }; setSplits(n); }}
                    placeholder="Label"
                    className="input-field w-24 text-sm py-2"
                  />
                  <input
                    type="text"
                    value={split.address}
                    onChange={(e) => { const n = [...splits]; n[i] = { ...split, address: e.target.value }; setSplits(n); }}
                    placeholder="Wallet address"
                    className="input-field flex-1 text-sm py-2 font-mono"
                  />
                  <input
                    type="number"
                    value={split.percentage}
                    onChange={(e) => { const n = [...splits]; n[i] = { ...split, percentage: Number(e.target.value) }; setSplits(n); }}
                    className="input-field w-16 text-sm py-2 text-center"
                    min="1"
                    max="99"
                  />
                  <span className="self-center text-sm text-[var(--faint)]">%</span>
                </div>
              ))}
              {splits.length < 3 && (
                <button
                  onClick={() => setSplits([...splits, { address: "", label: "", percentage: 5 }])}
                  className="text-sm text-[var(--green-hi)] hover:text-[var(--green-face)] transition"
                >
                  + Add recipient
                </button>
              )}
            </div>
          )}
        </div>

        <button
          onClick={handleCreate}
          disabled={loading || !amount}
          className="btn-primary w-full text-lg py-4"
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <div className="w-5 h-5 border-2 border-[var(--green-ink)]/30 border-t-[var(--green-ink)] rounded-full animate-spin" />
              Creating…
            </span>
          ) : (
            `Create ${CURRENCY_SYMBOLS[currency]}${amount || "0"} Payment`
          )}
        </button>

        <p className="text-xs text-center text-[var(--faint)]">
          Data by{" "}
          <a href="https://www.coingecko.com/en/api" className="text-[var(--green-hi)] hover:text-[var(--green-face)] transition">CoinGecko API</a>
          {" · "}Built on Solana
        </p>
      </div>
    </main>
  );
}
