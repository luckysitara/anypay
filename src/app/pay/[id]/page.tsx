"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import { Payment, CURRENCY_SYMBOLS, TokenInfo } from "@/types";
import Link from "next/link";

interface DustCombo {
  tokens: [TokenInfo, TokenInfo];
  totalFiat: number;
}

export default function PayPage() {
  const params = useParams();
  const id = params.id as string;
  const [payment, setPayment] = useState<Payment | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tokens, setTokens] = useState<TokenInfo[]>([]);
  const [dustCombos, setDustCombos] = useState<DustCombo[]>([]);
  const [selectedToken, setSelectedToken] = useState<TokenInfo | null>(null);
  const [selectedDust, setSelectedDust] = useState<DustCombo | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [timeLeft, setTimeLeft] = useState(60);
  const [tip, setTip] = useState(0);
  const [tipEnabled, setTipEnabled] = useState(false);
  const [walletAddress, setWalletAddress] = useState("");
  const [walletConnected, setWalletConnected] = useState(false);
  const [fetchingTokens, setFetchingTokens] = useState(false);
  const [txResult, setTxResult] = useState<{
    success: boolean;
    signature?: string;
    error?: string;
  } | null>(null);

  useEffect(() => {
    fetch(`/api/payments/${id}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.error) setError(data.error);
        else {
          setPayment(data.payment);
          setTipEnabled(!!data.payment.tipEnabled);
        }
      })
      .catch(() => setError("Failed to load payment"))
      .finally(() => setLoading(false));
  }, [id]);

  const fetchWalletTokens = useCallback(
    async (address: string) => {
      if (!payment) return;
      setFetchingTokens(true);
      try {
        const res = await fetch("/api/quote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            paymentId: id,
            walletAddress: address,
            listTokens: true,
          }),
        });
        const data = await res.json();
        if (data.tokens) {
          setTokens(data.tokens);
          setDustCombos(data.dustCombinations || []);
        }
      } catch {
        setTokens(getMockTokens());
      } finally {
        setFetchingTokens(false);
      }
    },
    [id, payment]
  );

  function getMockTokens(): TokenInfo[] {
    return [
      {
        address: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
        symbol: "USDC",
        name: "USD Coin",
        decimals: 6,
        balance: 50,
        usdPrice: 1,
        fiatValue: 50,
        totalCostFiat: 0,
        costPercentage: 0,
        safe: true,
      },
      {
        address: "So11111111111111111111111111111111111111112",
        symbol: "SOL",
        name: "Solana",
        decimals: 9,
        balance: 2.5,
        usdPrice: 73,
        fiatValue: 182.5,
        totalCostFiat: 0.3,
        costPercentage: 0.3,
        safe: true,
      },
      {
        address: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263",
        symbol: "BONK",
        name: "Bonk",
        decimals: 5,
        balance: 15_000_000,
        usdPrice: 0.000012,
        fiatValue: 180,
        totalCostFiat: 0.5,
        costPercentage: 0.5,
        safe: true,
        poolReserveUsd: 500_000,
      },
      {
        address: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
        symbol: "JUP",
        name: "Jupiter",
        decimals: 6,
        balance: 500,
        usdPrice: 1.2,
        fiatValue: 600,
        totalCostFiat: 0.3,
        costPercentage: 0.3,
        safe: true,
        poolReserveUsd: 2_000_000,
      },
    ];
  }

  useEffect(() => {
    if (!selectedToken && !selectedDust) return;
    setTimeLeft(60);
    const interval = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          setSelectedToken(null);
          setSelectedDust(null);
          return 60;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [selectedToken, selectedDust]);

  async function connectWallet() {
    try {
      const solana = (window as any).solana;
      if (!solana?.isPhantom) {
        window.open("https://phantom.app/", "_blank");
        return;
      }
      const resp = await solana.connect();
      const addr = resp.publicKey.toString();
      setWalletAddress(addr);
      setWalletConnected(true);
      fetchWalletTokens(addr);
    } catch {
      setWalletAddress("");
      setWalletConnected(false);
      setTokens(getMockTokens());
    }
  }

  function handleManualAddress(addr: string) {
    setWalletAddress(addr);
    if (addr.length >= 32) {
      setWalletConnected(true);
      fetchWalletTokens(addr);
    }
  }

  async function handlePay() {
    if (!selectedToken || !payment) return;
    setConfirming(true);
    setTxResult(null);

    try {
      const res = await fetch("/api/transaction", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paymentId: id,
          tokenAddress: selectedToken.address,
          walletAddress,
          tip,
        }),
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error);

      if (data.transaction) {
        const solana = (window as any).solana;
        if (solana?.signAndSendTransaction) {
          const { Transaction } = await import("@solana/web3.js");
          const tx = Transaction.from(Buffer.from(data.transaction, "base64"));
          const { signature } = await solana.signAndSendTransaction(tx);

          await fetch("/api/confirm", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ paymentId: id, txSignature: signature }),
          });

          setTxResult({ success: true, signature });
        } else {
          throw new Error("Wallet does not support signing. Connect a Solana wallet.");
        }
      } else {
        setTxResult({
          success: false,
          error: "Transaction building not available — run npm install first",
        });
      }
    } catch (err: any) {
      setTxResult({ success: false, error: err.message });
    } finally {
      setConfirming(false);
    }
  }

  /* ---------- Loading ---------- */
  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-[3px] border-[var(--green-hi)] border-t-transparent rounded-full" />
      </main>
    );
  }

  /* ---------- Error ---------- */
  if (error || !payment) {
    return (
      <main className="min-h-screen flex items-center justify-center px-4">
        <div className="note max-w-sm w-full text-center" style={{ borderLeftColor: "var(--red)" }}>
          <h1 className="text-lg font-semibold text-[var(--fg)] mb-1">{error || "Payment not found"}</h1>
          <p className="text-sm text-[var(--muted)]">This payment may have expired or been cancelled.</p>
        </div>
      </main>
    );
  }

  /* ---------- Success (just paid) ---------- */
  if (txResult?.success) {
    const symbol = CURRENCY_SYMBOLS[payment.currency];
    return (
      <main className="min-h-screen flex items-center justify-center px-4" style={{ background: "var(--green-face)" }}>
        <div className="max-w-md w-full text-center space-y-6">
          <div className="w-24 h-24 mx-auto rounded-full bg-[rgba(11,42,0,0.2)] flex items-center justify-center">
            <svg className="w-14 h-14 text-[var(--green-ink)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <div>
            <h1 className="text-[clamp(36px,6vw,52px)] font-bold tracking-[-0.03em] text-[var(--green-ink)]">
              Paid {symbol}{payment.amount.toLocaleString()}
            </h1>
            <p className="text-[var(--green-ink)]/70 text-lg mt-2">
              {payment.merchantName} received {payment.usdcAmount.toFixed(2)} USDC
            </p>
          </div>
          {txResult.signature && (
            <a
              href={`https://solscan.io/tx/${txResult.signature}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block text-sm underline text-[var(--green-ink)]/60 hover:text-[var(--green-ink)]"
            >
              View on Solscan ↗
            </a>
          )}
          <div className="flex gap-3 justify-center pt-2">
            <Link
              href={`/receipt/${id}`}
              className="btn-ghost"
              style={{ background: "rgba(11,42,0,0.15)", borderColor: "rgba(11,42,0,0.3)", color: "var(--green-ink)" }}
            >
              View Receipt
            </Link>
            <button
              onClick={() => {
                if (navigator.share) {
                  navigator.share({
                    title: `Payment to ${payment.merchantName}`,
                    text: `Paid ${symbol}${payment.amount.toLocaleString()} to ${payment.merchantName}`,
                    url: `${window.location.origin}/receipt/${id}`,
                  });
                }
              }}
              className="btn-primary"
            >
              Share Receipt
            </button>
          </div>
        </div>
      </main>
    );
  }

  /* ---------- Already paid ---------- */
  if (payment.status === "paid") {
    const symbol = CURRENCY_SYMBOLS[payment.currency];
    return (
      <main className="min-h-screen flex items-center justify-center px-4" style={{ background: "var(--green-face)" }}>
        <div className="text-center space-y-5">
          <div className="w-20 h-20 mx-auto rounded-full bg-[rgba(11,42,0,0.2)] flex items-center justify-center">
            <svg className="w-12 h-12 text-[var(--green-ink)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="text-3xl font-bold text-[var(--green-ink)] tracking-[-0.02em]">Already Paid</h1>
          <p className="text-[var(--green-ink)]/70">
            {symbol}{payment.amount.toLocaleString()} to {payment.merchantName}
          </p>
          <Link href={`/receipt/${id}`} className="inline-block text-sm underline text-[var(--green-ink)]/60 hover:text-[var(--green-ink)]">
            View receipt
          </Link>
        </div>
      </main>
    );
  }

  /* ---------- Expired ---------- */
  if (payment.status === "expired") {
    return (
      <main className="min-h-screen flex items-center justify-center px-4">
        <div className="card max-w-sm w-full text-center space-y-4">
          <div className="w-16 h-16 mx-auto rounded-[16px] bg-[var(--surface-2)] flex items-center justify-center">
            <svg className="w-8 h-8 text-[var(--muted)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h1 className="text-xl font-semibold text-[var(--fg)]">Payment Expired</h1>
          <p className="text-sm text-[var(--muted)]">Ask the merchant for a new payment link.</p>
        </div>
      </main>
    );
  }

  /* ---------- Main payment flow ---------- */
  const symbol = CURRENCY_SYMBOLS[payment.currency];
  const totalWithTip = payment.amount * (1 + tip / 100);
  const usdcWithTip = payment.usdcAmount * (1 + tip / 100);

  const affordableTokens = tokens.filter((t) => t.fiatValue >= usdcWithTip * 0.95);
  const unaffordableTokens = tokens.filter((t) => t.fiatValue < usdcWithTip * 0.95);

  return (
    <main className="min-h-screen flex items-center justify-center px-4 py-10">
      <div className="max-w-md w-full space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <p className="eyebrow">Pay {payment.merchantName}</p>
          <h1 className="text-[clamp(36px,8vw,52px)] font-bold text-[var(--fg)] tracking-[-0.03em] leading-none">
            {symbol}{totalWithTip.toLocaleString()}
          </h1>
          <p className="text-sm text-[var(--muted)]">
            ≈ {usdcWithTip.toFixed(2)} USDC
          </p>
          {payment.note && (
            <p className="text-[15px] text-[var(--fg-2)]">{payment.note}</p>
          )}
          {tip > 0 && (
            <p className="text-xs text-[var(--green-hi)] font-medium font-mono">Includes {tip}% tip</p>
          )}
        </div>

        {/* Tip selector */}
        {tipEnabled && (
          <div className="flex gap-2 justify-center">
            {[0, 5, 10].map((pct) => (
              <button
                key={pct}
                onClick={() => setTip(pct)}
                className={`px-4 py-2 rounded-full text-sm font-mono transition-colors border ${
                  tip === pct
                    ? "bg-[var(--green-wash)] border-[rgba(92,206,20,0.25)] text-[var(--green-hi)]"
                    : "bg-[var(--surface)] border-[var(--border)] text-[var(--fg-2)] hover:border-[var(--border-strong)]"
                }`}
              >
                {pct === 0 ? "No tip" : `${pct}%`}
              </button>
            ))}
          </div>
        )}

        {/* Wallet connection */}
        {!walletConnected ? (
          <div className="card space-y-4">
            <button
              onClick={connectWallet}
              className="btn-primary w-full py-4 text-base"
            >
              Connect Wallet
            </button>
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-[var(--border)]" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="px-3 bg-[var(--surface)] text-[var(--muted)]">or paste address</span>
              </div>
            </div>
            <input
              type="text"
              value={walletAddress}
              onChange={(e) => handleManualAddress(e.target.value)}
              placeholder="Paste your Solana wallet address"
              className="input-field font-mono"
            />
          </div>
        ) : (
          <>
            {/* Connected bar */}
            <div className="card flex items-center justify-between !p-3">
              <div className="flex items-center gap-2">
                <span
                  className="w-[7px] h-[7px] rounded-full bg-[var(--green-hi)]"
                  style={{ boxShadow: "0 0 0 3px var(--green-wash)" }}
                />
                <span className="text-sm font-mono text-[var(--fg-2)]">
                  {walletAddress.slice(0, 6)}...{walletAddress.slice(-4)}
                </span>
              </div>
              <button
                onClick={() => {
                  setWalletConnected(false);
                  setWalletAddress("");
                  setTokens([]);
                  setSelectedToken(null);
                }}
                className="text-xs text-[var(--muted)] hover:text-[var(--fg)] transition-colors"
              >
                Disconnect
              </button>
            </div>

            {/* Token picker */}
            {fetchingTokens ? (
              <div className="text-center py-10">
                <div className="animate-spin w-7 h-7 border-[3px] border-[var(--green-hi)] border-t-transparent rounded-full mx-auto" />
                <p className="text-sm text-[var(--muted)] mt-3">Loading your tokens...</p>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-[15px] font-semibold text-[var(--fg)] px-1">
                  Pick a token to pay with
                </p>

                {affordableTokens.map((token) => (
                  <button
                    key={token.address}
                    onClick={() => {
                      if (token.safe) {
                        setSelectedToken(token);
                        setSelectedDust(null);
                      }
                    }}
                    disabled={!token.safe}
                    className={`w-full flex items-center justify-between p-4 rounded-[16px] border transition-all ${
                      selectedToken?.address === token.address
                        ? "border-[rgba(92,206,20,0.45)] bg-[#151c23]"
                        : token.safe
                          ? "bg-[var(--surface)] border-[var(--border)] hover:border-[rgba(92,206,20,0.25)]"
                          : "bg-[var(--surface)] border-[var(--border)] opacity-50 cursor-not-allowed"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                          token.symbol === "USDC"
                            ? "bg-blue-500/15 text-blue-400"
                            : token.symbol === "SOL"
                              ? "bg-[var(--purple-wash)] text-purple-400"
                              : "bg-[var(--surface-2)] text-[var(--fg-2)]"
                        }`}
                      >
                        {token.symbol.slice(0, 3)}
                      </div>
                      <div className="text-left">
                        <span className="font-semibold text-[var(--fg)] text-sm">
                          {token.symbol}
                        </span>
                        <span className="block text-xs text-[var(--muted)]">
                          {token.balance.toLocaleString()} available
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      {token.safe ? (
                        <>
                          <span className="text-sm font-medium text-[var(--fg)]">
                            {symbol}{totalWithTip.toLocaleString()}
                          </span>
                          {token.costPercentage > 0 ? (
                            <span className="block text-xs text-[var(--muted)]">
                              +{token.costPercentage.toFixed(1)}% swap
                            </span>
                          ) : (
                            <span className="inline-block text-[11px] font-mono bg-[var(--green-wash)] text-[var(--green-hi)] rounded-full px-2 py-0.5 mt-0.5">
                              Direct transfer
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-xs text-[var(--red)]">
                          {token.safetyReason || "Can't pay safely"}
                        </span>
                      )}
                    </div>
                  </button>
                ))}

                {/* Insufficient balance */}
                {unaffordableTokens.length > 0 && (
                  <div className="pt-3">
                    <p className="text-xs text-[var(--faint)] mb-2 px-1">Insufficient balance</p>
                    {unaffordableTokens.slice(0, 3).map((token) => (
                      <div
                        key={token.address}
                        className="flex items-center justify-between p-3 rounded-[10px] bg-[var(--surface)] border border-[var(--border)] opacity-40 mb-1.5"
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-full bg-[var(--surface-2)] flex items-center justify-center text-xs text-[var(--muted)]">
                            {token.symbol.slice(0, 2)}
                          </div>
                          <span className="text-sm text-[var(--muted)]">{token.symbol}</span>
                        </div>
                        <span className="text-xs text-[var(--faint)]">
                          {symbol}{token.fiatValue.toLocaleString()} available
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Dust combos */}
                {dustCombos.length > 0 && (
                  <div className="pt-4 border-t border-[var(--border)]">
                    <p className="text-[15px] font-semibold text-[var(--fg)] mb-1 px-1">
                      Combine small balances
                    </p>
                    <p className="text-xs text-[var(--muted)] mb-3 px-1">
                      Use your dust to cover this payment
                    </p>
                    {dustCombos.slice(0, 3).map((combo, i) => (
                      <button
                        key={i}
                        onClick={() => {
                          setSelectedDust(combo);
                          setSelectedToken(null);
                        }}
                        className={`w-full flex items-center justify-between p-4 rounded-[16px] border transition-all mb-1.5 ${
                          selectedDust === combo
                            ? "border-[rgba(92,206,20,0.45)] bg-[#151c23]"
                            : "bg-[var(--surface)] border-[var(--border)] hover:border-[rgba(92,206,20,0.25)]"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex -space-x-2">
                            {combo.tokens.map((t) => (
                              <div
                                key={t.address}
                                className="w-8 h-8 rounded-full bg-[var(--surface-2)] flex items-center justify-center text-xs font-bold text-[var(--fg-2)] border-2 border-[var(--bg)]"
                              >
                                {t.symbol.slice(0, 2)}
                              </div>
                            ))}
                          </div>
                          <span className="text-sm text-[var(--fg-2)]">
                            {combo.tokens.map((t) => t.symbol).join(" + ")}
                          </span>
                        </div>
                        <span className="text-sm font-medium text-[var(--fg)]">
                          {symbol}{totalWithTip.toLocaleString()}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Transaction preview + pay button */}
            {(selectedToken || selectedDust) && (
              <div className="space-y-4 pt-2">
                <div className="card space-y-3">
                  {selectedToken && (
                    <>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-[var(--muted)]">You send</span>
                        <span className="text-sm font-semibold text-[var(--fg)]">
                          {(usdcWithTip / selectedToken.usdPrice).toLocaleString(
                            undefined,
                            { maximumFractionDigits: selectedToken.decimals > 4 ? 0 : 4 }
                          )}{" "}
                          {selectedToken.symbol}
                        </span>
                      </div>
                      <div className="flex justify-center text-[var(--faint)]">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19 14l-7 7m0 0l-7-7m7 7V3" />
                        </svg>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-[var(--muted)]">{payment.merchantName} receives</span>
                        <span className="text-sm font-semibold text-[var(--green-face)]">
                          {usdcWithTip.toFixed(2)} USDC
                        </span>
                      </div>
                    </>
                  )}
                  {selectedDust && (
                    <>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-[var(--muted)]">You send</span>
                        <span className="text-sm font-semibold text-[var(--fg)]">
                          {selectedDust.tokens.map((t, i) => (
                            <span key={t.address}>
                              {i > 0 && " + "}
                              {t.balance.toLocaleString()} {t.symbol}
                            </span>
                          ))}
                        </span>
                      </div>
                      <div className="flex justify-center text-[var(--faint)]">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19 14l-7 7m0 0l-7-7m7 7V3" />
                        </svg>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-[var(--muted)]">{payment.merchantName} receives</span>
                        <span className="text-sm font-semibold text-[var(--green-face)]">
                          {usdcWithTip.toFixed(2)} USDC
                        </span>
                      </div>
                    </>
                  )}
                  <div className="flex items-center justify-between pt-2 border-t border-[var(--border)]">
                    <span className="text-xs text-[var(--muted)]">
                      Rate locked{" "}
                      <span className={`font-mono ${timeLeft < 10 ? "text-[var(--red)] font-bold" : "text-[var(--fg-2)]"}`}>
                        {timeLeft}s
                      </span>
                    </span>
                    <span className="text-[11px] font-mono px-2 py-0.5 bg-[var(--green-wash)] text-[var(--green-hi)] rounded-full border border-[rgba(92,206,20,0.25)]">
                      No gas fees
                    </span>
                  </div>
                </div>

                {txResult?.error && (
                  <div className="note" style={{ borderLeftColor: "var(--red)" }}>
                    <p className="text-sm text-[var(--red)]">{txResult.error}</p>
                  </div>
                )}

                <button
                  onClick={handlePay}
                  disabled={confirming}
                  className="btn-primary w-full py-4 text-lg"
                >
                  {confirming ? (
                    <>
                      <div className="animate-spin w-5 h-5 border-2 border-[var(--green-ink)] border-t-transparent rounded-full" />
                      Confirming...
                    </>
                  ) : (
                    `Pay ${symbol}${totalWithTip.toLocaleString()}`
                  )}
                </button>
              </div>
            )}
          </>
        )}

        {/* Footer */}
        <p className="text-xs text-center text-[var(--faint)] pt-2">
          Data by{" "}
          <a href="https://www.coingecko.com/en/api" className="text-[var(--muted)] hover:text-[var(--green-hi)] transition-colors">
            CoinGecko API
          </a>
          {" · "}Powered by AnyPay
        </p>
      </div>
    </main>
  );
}
