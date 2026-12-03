"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useWallet } from "@solana/wallet-adapter-react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";

const NAV_LINKS = [
  { href: "/merchant/create", label: "Create" },
  { href: "/merchant", label: "Dashboard" },
  { href: "/embed", label: "Developers" },
];

export default function Navbar() {
  const pathname = usePathname();
  const { publicKey, disconnect, connected } = useWallet();
  const { setVisible } = useWalletModal();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (pathname?.startsWith("/pay/") || pathname?.startsWith("/receipt/")) return null;

  const address = publicKey?.toBase58() || "";
  const truncated = address ? `${address.slice(0, 4)}...${address.slice(-4)}` : "";

  return (
    <nav className="sticky top-0 z-50 bg-[rgba(13,18,23,0.82)] backdrop-blur-xl saturate-150 border-b border-[rgba(223,229,236,0.09)]">
      <div className="max-w-[1180px] mx-auto px-6 flex items-center justify-between h-16">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-3 text-[var(--fg)] shrink-0">
          <div className="w-7 h-7 rounded-lg bg-[var(--green-face)] flex items-center justify-center">
            <span className="text-[var(--green-ink)] font-bold text-xs">A</span>
          </div>
          <span className="text-lg font-semibold tracking-tight">
            Any<span className="gradient-text">Pay</span>
          </span>
        </Link>

        {/* Desktop nav */}
        <div className="hidden md:flex items-center gap-1 ml-8">
          {NAV_LINKS.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`px-3 py-1.5 text-sm rounded-[6px] transition-colors ${
                  active
                    ? "text-[var(--fg)] bg-[var(--surface-2)]"
                    : "text-[var(--fg-2)] hover:text-[var(--fg)] hover:bg-[var(--surface-2)]"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </div>

        {/* Right side */}
        <div className="flex items-center gap-3 ml-auto">
          {connected ? (
            <div className="hidden sm:flex items-center gap-2">
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-[6px] bg-[var(--surface)] border border-[var(--border)]">
                <span className="w-[7px] h-[7px] rounded-full bg-[var(--green-hi)] shadow-[0_0_0_3px_var(--green-wash)]" />
                <span className="text-sm font-mono text-[var(--fg-2)]">{truncated}</span>
              </div>
              <button
                onClick={() => disconnect()}
                className="text-xs text-[var(--muted)] hover:text-[var(--fg)] transition-colors"
              >
                Disconnect
              </button>
            </div>
          ) : (
            <button
              onClick={() => setVisible(true)}
              className="hidden sm:inline-flex btn-primary text-sm py-2 px-4"
            >
              Connect Wallet
            </button>
          )}

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden p-2 rounded-[6px] text-[var(--fg)] border border-[var(--border-strong)]"
          >
            {mobileOpen ? (
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 9h16.5m-16.5 6.75h16.5" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[var(--border)] bg-[var(--bg)] animate-slide-down">
          <div className="px-6 py-3 space-y-1">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className={`block px-3 py-2.5 rounded-[6px] text-sm transition-colors ${
                  pathname === link.href
                    ? "text-[var(--fg)] bg-[var(--surface-2)]"
                    : "text-[var(--fg-2)] hover:text-[var(--fg)] hover:bg-[var(--surface-2)]"
                }`}
              >
                {link.label}
              </Link>
            ))}
            <div className="pt-2 mt-2 border-t border-[var(--border)]">
              {connected ? (
                <div className="flex items-center justify-between px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    <span className="w-[7px] h-[7px] rounded-full bg-[var(--green-hi)]" />
                    <span className="text-sm font-mono text-[var(--fg-2)]">{truncated}</span>
                  </div>
                  <button onClick={() => { disconnect(); setMobileOpen(false); }} className="text-xs text-[var(--muted)]">
                    Disconnect
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => { setVisible(true); setMobileOpen(false); }}
                  className="w-full btn-primary text-sm py-2.5"
                >
                  Connect Wallet
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}
