"use client";

import { Currency, CURRENCY_SYMBOLS } from "@/types";

interface FiatProtectionProps {
  usdcAmount: number;
  originalRate: number;
  currentRate: number;
  currency: Currency;
  currencySymbol: string;
}

export default function FiatProtection({
  usdcAmount,
  originalRate,
  currentRate,
  currency,
  currencySymbol,
}: FiatProtectionProps) {
  const originalFiat = usdcAmount * originalRate;
  const currentFiat = usdcAmount * currentRate;
  const saved = currentFiat - originalFiat;
  const positive = saved >= 0;

  return (
    <div
      className={`p-4 rounded-xl border ${
        positive
          ? "border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-950/30"
          : "border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950/30"
      }`}
    >
      <div className="flex items-start gap-3">
        <span className="text-xl mt-0.5">{positive ? "📈" : "📉"}</span>
        <div className="space-y-1">
          <p className="text-sm text-gray-700 dark:text-gray-300">
            This {currencySymbol}
            {originalFiat.toLocaleString(undefined, { maximumFractionDigits: 0 })}{" "}
            sale is now worth{" "}
            <strong
              className={
                positive
                  ? "text-green-700 dark:text-green-400"
                  : "text-red-700 dark:text-red-400"
              }
            >
              {currencySymbol}
              {currentFiat.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </strong>
          </p>
          <p
            className={`text-sm font-medium ${
              positive
                ? "text-green-600 dark:text-green-400"
                : "text-red-600 dark:text-red-400"
            }`}
          >
            You {positive ? "kept" : "lost"} {currencySymbol}
            {Math.abs(saved).toLocaleString(undefined, {
              maximumFractionDigits: 0,
            })}{" "}
            vs. holding {currency === "NGN" ? "naira" : currency}
          </p>
        </div>
      </div>
    </div>
  );
}
