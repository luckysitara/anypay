"use client";

import { useState } from "react";

export default function EmbedPage() {
  const [merchant, setMerchant] = useState("YOUR_SOLANA_ADDRESS");
  const [amount, setAmount] = useState("15000");
  const [currency, setCurrency] = useState("NGN");
  const [name, setName] = useState("My Store");
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  const [copied, setCopied] = useState(false);

  const appUrl =
    typeof window !== "undefined" ? window.location.origin : "https://anypay.app";

  const snippet = `<!-- AnyPay Button -->
<div
  data-anypay
  data-merchant="${merchant}"
  data-amount="${amount}"
  data-currency="${currency}"
  data-name="${name}"
  data-theme="${theme}"
></div>
<script src="${appUrl}/embed.js" async></script>`;

  function handleCopy() {
    navigator.clipboard.writeText(snippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const symbolMap: Record<string, string> = { NGN: "₦", USD: "$", GBP: "£", EUR: "€", PHP: "₱" };

  return (
    <main className="min-h-screen px-4 py-12">
      <div className="max-w-3xl mx-auto space-y-10">
        {/* Header */}
        <div className="space-y-3">
          <span className="eyebrow">Developers</span>
          <h1 className="text-3xl font-bold text-[var(--fg)]" style={{ letterSpacing: "-0.02em" }}>
            Embeddable Pay Button
          </h1>
          <p className="text-[var(--fg-2)] text-[15px]" style={{ lineHeight: 1.55, maxWidth: 560 }}>
            Add a one-click crypto checkout to any website with a single snippet.
            Your customers pay with any Solana token — you receive USDC.
          </p>
        </div>

        {/* Config + Preview */}
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-[var(--fg)]">Configure</h2>

            <div>
              <label className="block text-sm font-medium text-[var(--fg-2)] mb-1.5">
                Merchant Solana address
              </label>
              <input
                value={merchant}
                onChange={(e) => setMerchant(e.target.value)}
                className="input-field font-mono"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-[var(--fg-2)] mb-1.5">Amount</label>
                <input
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--fg-2)] mb-1.5">Currency</label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="input-field appearance-none cursor-pointer"
                >
                  {["NGN", "USD", "GBP", "EUR", "PHP"].map((c) => (
                    <option key={c} value={c} style={{ background: "var(--bg)" }}>{c}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-[var(--fg-2)] mb-1.5">Business name</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[var(--fg-2)] mb-1.5">Theme</label>
              <div className="flex gap-2">
                {(["light", "dark"] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setTheme(t)}
                    className={`flex-1 py-2 rounded-[10px] text-sm font-medium transition border ${
                      theme === t
                        ? "bg-[var(--green-wash)] border-[rgba(92,206,20,0.25)] text-[var(--green-hi)]"
                        : "bg-[var(--surface)] border-[var(--border)] text-[var(--muted)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    {t.charAt(0).toUpperCase() + t.slice(1)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Live Preview + Code */}
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-[var(--fg)]">Preview</h2>
            <div
              className="p-8 rounded-[16px] border flex items-center justify-center"
              style={{
                background: theme === "dark" ? "var(--bg-2)" : "#fafafa",
                borderColor: theme === "dark" ? "var(--border)" : "#e5e7eb",
              }}
            >
              <button
                style={{
                  background: "var(--green-face)",
                  color: "var(--green-ink)",
                  border: "none",
                  borderRadius: "10px",
                  padding: "14px 28px",
                  fontSize: "16px",
                  fontWeight: 600,
                  cursor: "pointer",
                  fontFamily: "Inter, system-ui, sans-serif",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  boxShadow: "0 4px 0 0 var(--green-base), 0 10px 30px -10px var(--green-glow)",
                }}
              >
                <span style={{ fontSize: "20px" }}>◎</span>
                Pay {symbolMap[currency] || "$"}{Number(amount).toLocaleString()} with AnyPay
              </button>
            </div>

            <h2 className="text-lg font-semibold text-[var(--fg)] pt-2">Code</h2>
            <div className="relative">
              <pre
                className="p-4 rounded-[10px] text-xs overflow-x-auto leading-relaxed whitespace-pre-wrap font-mono"
                style={{ background: "var(--bg-2)", color: "var(--fg-2)", border: "1px solid var(--border)" }}
              >
                {snippet}
              </pre>
              <button
                onClick={handleCopy}
                className="absolute top-3 right-3 px-3 py-1 rounded-[6px] text-xs transition"
                style={{
                  background: "var(--surface-2)",
                  color: copied ? "var(--green-hi)" : "var(--fg-2)",
                  border: "1px solid var(--border-strong)",
                }}
              >
                {copied ? "Copied!" : "Copy"}
              </button>
            </div>
          </div>
        </div>

        {/* How it works */}
        <div className="space-y-3">
          <h2 className="text-lg font-semibold text-[var(--fg)]">How it works</h2>
          <ol className="list-decimal list-inside space-y-2 text-sm text-[var(--fg-2)]" style={{ lineHeight: 1.55 }}>
            <li>Paste the snippet into your website HTML.</li>
            <li>The script renders a styled &ldquo;Pay with AnyPay&rdquo; button.</li>
            <li>When clicked, it creates a payment via the AnyPay API and opens the checkout in a popup.</li>
            <li>The customer picks any Solana token and pays in one tap — zero gas.</li>
            <li>You receive exact USDC in your wallet.</li>
          </ol>
        </div>

        {/* REST API */}
        <div className="card space-y-3">
          <h2 className="text-lg font-semibold text-[var(--fg)]">REST API</h2>
          <p className="text-sm text-[var(--fg-2)]">
            For deeper integrations, use the JSON API directly:
          </p>
          <div className="space-y-2">
            {[
              { method: "POST", path: "/api/payments", desc: "Create a payment" },
              { method: "GET", path: "/api/payments/:id", desc: "Get payment status" },
              { method: "POST", path: "/api/quote", desc: "Get a swap quote" },
              { method: "POST", path: "/api/transaction", desc: "Build the transaction" },
              { method: "POST", path: "/api/confirm", desc: "Confirm on-chain" },
              { method: "POST", path: "/api/auth/nonce", desc: "Get auth nonce" },
              { method: "POST", path: "/api/auth/verify", desc: "Verify wallet signature" },
              { method: "GET", path: "/api/health", desc: "Service health check" },
              { method: "GET", path: "/api/actions/pay/:id", desc: "Solana Actions / Blinks" },
            ].map((ep) => (
              <div key={ep.path} className="flex items-center gap-3 text-sm">
                <code
                  className="font-mono text-xs px-2 py-0.5 rounded-[4px]"
                  style={{
                    background: ep.method === "POST" ? "var(--green-wash)" : "rgba(88,166,255,0.1)",
                    color: ep.method === "POST" ? "var(--green-hi)" : "#58a6ff",
                  }}
                >
                  {ep.method}
                </code>
                <code className="font-mono text-xs text-[var(--fg-2)]">{ep.path}</code>
                <span className="text-[var(--faint)] ml-auto hidden sm:inline">{ep.desc}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Webhooks */}
        <div className="note">
          <p className="text-sm font-semibold text-[var(--fg)] mb-1">Webhooks</p>
          <p className="text-sm text-[var(--fg-2)]">
            Pass <code className="font-mono text-[var(--green-hi)]">webhookUrl</code> when creating a payment.
            AnyPay will POST to your URL when the payment is confirmed on-chain, with retry and exponential backoff.
          </p>
        </div>

        <p className="text-xs text-center text-[var(--faint)] pb-4">
          Data by{" "}
          <a href="https://www.coingecko.com/en/api" className="text-[var(--green-hi)] hover:text-[var(--green-face)] transition">
            CoinGecko API
          </a>
          {" · "}AnyPay
        </p>
      </div>
    </main>
  );
}
