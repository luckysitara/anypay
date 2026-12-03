"use client";

import { TokenInfo } from "@/types";

interface TokenPickerProps {
  tokens: TokenInfo[];
  selectedToken: TokenInfo | null;
  onSelect: (token: TokenInfo) => void;
  paymentAmount: number;
  currencySymbol: string;
  dustCombinations?: [TokenInfo, TokenInfo][];
  onSelectDust?: (tokens: [TokenInfo, TokenInfo]) => void;
}

export default function TokenPicker({
  tokens,
  selectedToken,
  onSelect,
  paymentAmount,
  currencySymbol,
  dustCombinations,
  onSelectDust,
}: TokenPickerProps) {
  const sorted = [...tokens].sort((a, b) => a.costPercentage - b.costPercentage);

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
        Pick a token to pay with
      </p>

      {sorted.map((token) => {
        const canCover = token.fiatValue >= paymentAmount * 0.95;
        const isSelected = selectedToken?.address === token.address;
        const clickable = token.safe && canCover;

        return (
          <button
            key={token.address}
            onClick={() => clickable && onSelect(token)}
            disabled={!clickable}
            className={`w-full flex items-center justify-between p-4 rounded-xl border transition ${
              isSelected
                ? "border-brand-500 bg-brand-50 dark:bg-brand-950/20 ring-1 ring-brand-500"
                : clickable
                  ? "border-gray-200 dark:border-gray-700 hover:border-brand-300"
                  : "border-gray-100 dark:border-gray-800 opacity-40 cursor-not-allowed"
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold ${
                  token.safe
                    ? "bg-brand-100 text-brand-700 dark:bg-brand-900 dark:text-brand-300"
                    : "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300"
                }`}
              >
                {token.symbol.slice(0, 2)}
              </div>
              <div className="text-left">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-gray-900 dark:text-white">
                    {token.symbol}
                  </span>
                  {token.safe && canCover && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300 font-medium">
                      ✓ safe
                    </span>
                  )}
                </div>
                <span className="block text-xs text-gray-500">
                  {token.balance.toLocaleString(undefined, {
                    maximumFractionDigits: 4,
                  })}{" "}
                  · ${token.fiatValue.toFixed(2)}
                </span>
              </div>
            </div>

            <div className="text-right">
              {!token.safe ? (
                <span className="text-xs text-red-400">
                  {token.safetyReason || "Can't pay safely"}
                </span>
              ) : !canCover ? (
                <span className="text-xs text-gray-400">Not enough</span>
              ) : (
                <>
                  <span className="text-sm font-medium text-gray-900 dark:text-white">
                    {currencySymbol}
                    {paymentAmount.toLocaleString()}
                  </span>
                  {token.costPercentage > 0 && (
                    <span className="block text-xs text-gray-400">
                      +{token.costPercentage.toFixed(1)}% cost
                    </span>
                  )}
                </>
              )}
            </div>
          </button>
        );
      })}

      {dustCombinations && dustCombinations.length > 0 && onSelectDust && (
        <div className="pt-4 border-t border-gray-200 dark:border-gray-800 mt-4">
          <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Pay with your dust
          </p>
          <p className="text-xs text-gray-400 mb-3">
            Combine small balances into one payment
          </p>
          {dustCombinations.map(([a, b], i) => (
            <button
              key={i}
              onClick={() => onSelectDust([a, b])}
              className="w-full flex items-center justify-between p-3 rounded-xl border border-dashed border-gray-300 dark:border-gray-600 hover:border-brand-400 transition mb-2"
            >
              <div className="flex items-center gap-2">
                <div className="flex -space-x-2">
                  <div className="w-8 h-8 rounded-full bg-brand-100 dark:bg-brand-900 flex items-center justify-center text-[10px] font-bold text-brand-700 dark:text-brand-300 ring-2 ring-white dark:ring-gray-950">
                    {a.symbol.slice(0, 2)}
                  </div>
                  <div className="w-8 h-8 rounded-full bg-purple-100 dark:bg-purple-900 flex items-center justify-center text-[10px] font-bold text-purple-700 dark:text-purple-300 ring-2 ring-white dark:ring-gray-950">
                    {b.symbol.slice(0, 2)}
                  </div>
                </div>
                <span className="text-sm text-gray-700 dark:text-gray-300">
                  {a.symbol} + {b.symbol}
                </span>
              </div>
              <span className="text-sm font-medium text-gray-900 dark:text-white">
                {currencySymbol}
                {paymentAmount.toLocaleString()}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
