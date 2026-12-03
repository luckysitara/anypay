"use client";

interface TokenAnalyticsProps {
  breakdown: { symbol: string; count: number; percentage: number }[];
}

const COLORS = [
  "bg-brand-500",
  "bg-purple-500",
  "bg-blue-500",
  "bg-orange-500",
  "bg-pink-500",
  "bg-teal-500",
];

export default function TokenAnalytics({ breakdown }: TokenAnalyticsProps) {
  if (breakdown.length === 0) {
    return (
      <p className="text-sm text-gray-400 py-4 text-center">
        No payment data yet
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
        Customers Paid With
      </h3>
      {breakdown.map((item, i) => (
        <div key={item.symbol} className="flex items-center gap-3">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300 w-14 shrink-0">
            {item.symbol}
          </span>
          <div className="flex-1 bg-gray-100 dark:bg-gray-800 rounded-full h-5 overflow-hidden">
            <div
              className={`${COLORS[i % COLORS.length]} h-full rounded-full transition-all duration-500`}
              style={{ width: `${Math.max(item.percentage, 2)}%` }}
            />
          </div>
          <span className="text-sm text-gray-500 w-14 text-right shrink-0">
            {item.percentage.toFixed(0)}%
          </span>
          <span className="text-xs text-gray-400 w-10 text-right shrink-0">
            ({item.count})
          </span>
        </div>
      ))}
    </div>
  );
}
