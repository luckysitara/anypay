"use client";

export default function Attribution({ className }: { className?: string }) {
  return (
    <p className={`text-xs text-gray-400 dark:text-gray-600 ${className ?? ""}`}>
      Data by{" "}
      <a
        href="https://www.coingecko.com/en/api"
        target="_blank"
        rel="noopener noreferrer"
        className="underline hover:text-brand-500 transition-colors"
      >
        CoinGecko API
      </a>
      {" · "}Built on{" "}
      <a
        href="https://solana.com"
        target="_blank"
        rel="noopener noreferrer"
        className="underline hover:text-brand-500 transition-colors"
      >
        Solana
      </a>
    </p>
  );
}
