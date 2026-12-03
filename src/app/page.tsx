import Link from "next/link";

const FEATURES = [
  {
    title: "Multi-Currency",
    desc: "Price in ₦ NGN, $ USD, £ GBP, € EUR or ₱ PHP. Your customers see the price they understand.",
  },
  {
    title: "Any Token",
    desc: "SOL, BONK, JUP, WIF — your customer picks. We swap it to USDC in one atomic transaction.",
  },
  {
    title: "Instant Settlement",
    desc: "Merchants receive the exact USDC amount. No slippage surprises, no delayed settlement.",
  },
  {
    title: "Zero Gas",
    desc: "We pay the transaction fees. Your customers never need SOL for gas — just tap and pay.",
  },
  {
    title: "Fiat Protection",
    desc: "Settling in USDC shields you from local currency depreciation. Your revenue stays stable.",
  },
  {
    title: "Developer Ready",
    desc: "Embed a pay button in 2 lines of code. REST API, Solana Actions and Blinks — all built in.",
  },
];

const STEPS = [
  { title: "Price in fiat", desc: "Merchant enters ₦15,000 or $25 or £20 — any supported currency." },
  { title: "Share the link", desc: "QR code, WhatsApp, Blink on X — any channel gets customers to the checkout." },
  { title: "Pay with any token", desc: "SOL, BONK, JUP — customer picks what to spend. One tap, one signature." },
  { title: "Merchant gets USDC", desc: "Exact amount, settled instantly. The customer paid gas-free." },
];

export default function Home() {
  return (
    <main>
      {/* ---- Hero ---- */}
      <section className="relative overflow-hidden" style={{ padding: "56px 0 24px" }}>
        {/* glow backdrop */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: [
              "radial-gradient(600px 420px at 78% 42%, rgba(140,255,40,0.13), transparent 70%)",
              "radial-gradient(520px 380px at 92% 70%, rgba(190,60,255,0.14), transparent 70%)",
              "linear-gradient(rgba(223,229,236,.035) 1px, transparent 1px) 0 0 / 56px 56px",
              "linear-gradient(90deg, rgba(223,229,236,.035) 1px, transparent 1px) 0 0 / 56px 56px",
            ].join(", "),
            maskImage: "linear-gradient(#000 60%, transparent)",
            WebkitMaskImage: "linear-gradient(#000 60%, transparent)",
          }}
        />

        <div className="relative max-w-[1180px] mx-auto px-6" style={{ display: "grid", gap: 22, paddingBlock: 24 }}>
          <span className="eyebrow">Solana Pay · Any Token · Any Currency</span>

          <h1 style={{ fontSize: "clamp(40px, 6.4vw, 72px)", fontWeight: 750, letterSpacing: "-0.035em", lineHeight: 1.15 }}>
            Pay with <span className="gradient-text">any token</span>.
          </h1>

          <p style={{ fontSize: "clamp(17px, 2vw, 20px)", lineHeight: 1.55, color: "var(--fg-2)", maxWidth: 560 }}>
            Price in any currency. Get paid in USDC. Accept any Solana token — gasless, instant, global.
          </p>

          <div className="flex flex-wrap gap-3 mt-1">
            <Link href="/merchant/create" className="btn-primary">
              Create Payment
            </Link>
            <Link href="/merchant" className="btn-ghost">
              View Dashboard
            </Link>
          </div>
        </div>
      </section>

      {/* ---- Stats bar ---- */}
      <section className="max-w-[1180px] mx-auto px-6">
        <div
          className="grid grid-cols-2 sm:grid-cols-4"
          style={{
            background: "rgba(19,25,31,0.9)",
            backdropFilter: "blur(8px)",
            WebkitBackdropFilter: "blur(8px)",
            border: "1px solid var(--border)",
            borderRadius: 16,
          }}
        >
          {[
            { value: "5", label: "currencies" },
            { value: "Any", label: "Solana token" },
            { value: "Zero", label: "gas fees" },
            { value: "60s", label: "locked rates" },
          ].map((s, i) => (
            <div
              key={s.label}
              className="py-[22px] px-6 grid gap-1"
              style={i > 0 ? { borderLeft: "1px solid var(--border)" } : undefined}
            >
              <b
                className="font-mono"
                style={{ fontSize: "clamp(24px, 3vw, 32px)", fontWeight: 700, letterSpacing: "-0.03em", color: "var(--green-face)" }}
              >
                {s.value}
              </b>
              <span className="text-sm" style={{ color: "var(--muted)" }}>{s.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ---- Features ---- */}
      <section style={{ padding: "88px 0", borderTop: "1px solid var(--border)", marginTop: 88 }}>
        <div className="max-w-[1180px] mx-auto px-6">
          <div className="grid gap-3 max-w-[720px] mb-10">
            <span className="eyebrow">Features</span>
            <h2 style={{ fontSize: "clamp(26px, 3.4vw, 38px)", fontWeight: 650, letterSpacing: "-0.02em", lineHeight: 1.15 }}>
              One checkout for every market
            </h2>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            {FEATURES.map((f) => (
              <a key={f.title} className="card card-hover cursor-default" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <h3 style={{ fontSize: 19, fontWeight: 650, letterSpacing: "-0.01em" }}>{f.title}</h3>
                <p style={{ fontSize: 15, color: "var(--fg-2)", lineHeight: 1.55 }}>{f.desc}</p>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* ---- How it works ---- */}
      <section style={{ padding: "88px 0", borderTop: "1px solid var(--border)" }}>
        <div className="max-w-[1180px] mx-auto px-6">
          <div className="grid gap-3 max-w-[720px] mb-10">
            <span className="eyebrow">How it works</span>
            <h2 style={{ fontSize: "clamp(26px, 3.4vw, 38px)", fontWeight: 650, letterSpacing: "-0.02em", lineHeight: 1.15 }}>
              From zero to paid
            </h2>
          </div>

          <div className="grid gap-[14px] max-w-[640px]">
            {STEPS.map((step, i) => (
              <div key={i} className="grid gap-4 items-start" style={{ gridTemplateColumns: "36px minmax(0,1fr)" }}>
                <div
                  className="grid place-items-center font-mono"
                  style={{
                    width: 36, height: 36, borderRadius: 10,
                    fontWeight: 700, fontSize: 14,
                    color: "var(--green-ink)",
                    background: "var(--green-face)",
                  }}
                >
                  {i + 1}
                </div>
                <div>
                  <h3 style={{ fontSize: 19, fontWeight: 650, letterSpacing: "-0.01em", marginBottom: 4 }}>
                    {step.title}
                  </h3>
                  <p style={{ fontSize: 15, color: "var(--fg-2)", lineHeight: 1.55 }}>
                    {step.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---- Bottom CTA ---- */}
      <section style={{ padding: "88px 0", borderTop: "1px solid var(--border)" }}>
        <div className="max-w-[1180px] mx-auto px-6 text-center grid gap-4 justify-items-center">
          <h2 style={{ fontSize: "clamp(26px, 3.4vw, 38px)", fontWeight: 650, letterSpacing: "-0.02em", lineHeight: 1.15 }}>
            Ready to accept <span className="gradient-text">any token</span>?
          </h2>
          <p style={{ fontSize: "clamp(17px, 2vw, 20px)", color: "var(--fg-2)", lineHeight: 1.55 }}>
            Create your first payment in under 30 seconds. No signup required.
          </p>
          <Link href="/merchant/create" className="btn-primary mt-2">
            Get Started ↗
          </Link>
        </div>
      </section>

      {/* ---- Footer ---- */}
      <footer style={{ borderTop: "1px solid var(--border)", padding: "48px 0 64px", color: "var(--muted)", fontSize: 14 }}>
        <div className="max-w-[1180px] mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <span style={{ fontWeight: 600, fontSize: 15, color: "var(--fg)" }}>
            Any<span className="gradient-text">Pay</span>
          </span>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm" style={{ color: "var(--muted)" }}>
            <span>
              Data by{" "}
              <a href="https://www.coingecko.com/en/api" target="_blank" rel="noopener noreferrer" className="hover:text-[var(--green-face)]" style={{ color: "var(--green-hi)", textDecoration: "none" }}>
                CoinGecko API
              </a>
            </span>
            <span>·</span>
            <span>
              Built on{" "}
              <a href="https://solana.com" target="_blank" rel="noopener noreferrer" className="hover:text-[var(--green-face)]" style={{ color: "var(--green-hi)", textDecoration: "none" }}>
                Solana
              </a>
            </span>
            <span>·</span>
            <span>
              Powered by{" "}
              <a href="https://jup.ag" target="_blank" rel="noopener noreferrer" className="hover:text-[var(--green-face)]" style={{ color: "var(--green-hi)", textDecoration: "none" }}>
                Jupiter
              </a>
            </span>
          </div>
        </div>
      </footer>
    </main>
  );
}
