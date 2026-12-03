"use client";

import { Payment, TokenInfo, CURRENCY_SYMBOLS } from "@/types";

interface TransactionPreviewProps {
  payment: Payment;
  selectedToken: TokenInfo;
  inputAmount: number;
  timeLeft: number;
  onConfirm: () => void;
  confirming: boolean;
  tip?: number;
}

export default function TransactionPreview({
  payment,
  selectedToken,
  inputAmount,
  timeLeft,
  onConfirm,
  confirming,
  tip,
}: TransactionPreviewProps) {
  const symbol = CURRENCY_SYMBOLS[payment.currency];
  const formatted = inputAmount.toLocaleString(undefined, {
    maximumFractionDigits: selectedToken.decimals > 4 ? 0 : 4,
  });
  const rate = (selectedToken.usdPrice).toLocaleString(undefined, {
    maximumFractionDigits: 2,
  });

  return (
    <div className="space-y-4">
      <div className="p-4 bg-gray-50 dark:bg-gray-900 rounded-xl space-y-2">
        <p className="text-sm text-gray-700 dark:text-gray-300">
          You send{" "}
          <strong className="text-gray-900 dark:text-white">
            {formatted} {selectedToken.symbol}
          </strong>
          .
        </p>
        <p className="text-sm text-gray-700 dark:text-gray-300">
          {payment.merchantName} receives{" "}
          <strong className="text-gray-900 dark:text-white">
            {payment.usdcAmount.toFixed(2)} USDC
          </strong>
          .
        </p>
        {tip != null && tip > 0 && (
          <p className="text-xs text-brand-600 dark:text-brand-400">
            Includes {tip}% tip.
          </p>
        )}

        <div className="flex items-center justify-between pt-2 border-t border-gray-200 dark:border-gray-800 text-xs text-gray-400">
          <span>
            1 {selectedToken.symbol} = ${rate}
          </span>
          <span>
            Rate locked for{" "}
            <span
              className={
                timeLeft < 10 ? "text-red-500 font-bold" : "font-medium"
              }
            >
              {timeLeft}s
            </span>
          </span>
        </div>
      </div>

      <div className="flex justify-center">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-50 dark:bg-brand-950/30 text-brand-700 dark:text-brand-300 text-xs font-medium">
          <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="currentColor">
            <path d="M8 1a7 7 0 100 14A7 7 0 008 1zm3.7 5.3a.75.75 0 00-1.06-1.06L7.5 8.38 5.86 6.74a.75.75 0 00-1.06 1.06l2.18 2.18a.75.75 0 001.06 0l3.66-3.68z" />
          </svg>
          No gas fees
        </span>
      </div>

      <button
        onClick={onConfirm}
        disabled={confirming || timeLeft <= 0}
        className="w-full py-4 bg-brand-500 text-white rounded-xl text-lg font-semibold hover:bg-brand-600 disabled:opacity-50 disabled:cursor-not-allowed transition"
      >
        {confirming
          ? "Confirming..."
          : timeLeft <= 0
            ? "Rate expired — pick again"
            : `Pay ${symbol}${payment.amount.toLocaleString()}`}
      </button>
    </div>
  );
}
