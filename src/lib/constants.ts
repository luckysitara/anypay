import { PublicKey } from "@solana/web3.js";

export const USDC_MINT = new PublicKey(
  process.env.NEXT_PUBLIC_USDC_MINT ||
    "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v"
);

export const COINGECKO_BASE_URL = "https://pro-api.coingecko.com/api/v3";
export const COINGECKO_ONCHAIN_URL = `${COINGECKO_BASE_URL}/onchain`;

export const JUPITER_API_URL =
  process.env.JUPITER_API_URL || "https://quote-api.jup.ag/v6";

export const MIN_POOL_RESERVE_USD = 25_000;
export const MAX_PRICE_DEVIATION_PERCENT = 3;
export const QUOTE_EXPIRY_SECONDS = 60;

export const APP_URL =
  process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export const SUPPORTED_CURRENCIES = ["NGN", "USD", "GBP", "EUR", "PHP"] as const;

export const COINGECKO_CURRENCY_IDS: Record<string, string> = {
  NGN: "ngn",
  USD: "usd",
  GBP: "gbp",
  EUR: "eur",
  PHP: "php",
};
