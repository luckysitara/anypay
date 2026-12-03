export type Currency = "NGN" | "USD" | "GBP" | "EUR" | "PHP";

export const CURRENCY_SYMBOLS: Record<Currency, string> = {
  NGN: "₦",
  USD: "$",
  GBP: "£",
  EUR: "€",
  PHP: "₱",
};

export const CURRENCY_NAMES: Record<Currency, string> = {
  NGN: "Nigerian Naira",
  USD: "US Dollar",
  GBP: "British Pound",
  EUR: "Euro",
  PHP: "Philippine Peso",
};

export interface Payment {
  id: string;
  merchantAddress: string;
  merchantName: string;
  amount: number;
  currency: Currency;
  usdcAmount: number;
  note?: string;
  status: "pending" | "quoted" | "paid" | "expired" | "failed";
  createdAt: number;
  expiresAt: number;
  paidAt?: number;
  payerAddress?: string;
  payerToken?: string;
  payerTokenSymbol?: string;
  payerTokenAmount?: number;
  txSignature?: string;
  referenceKey: string;
  tip?: number;
  splitConfig?: SplitConfig[];
  webhookUrl?: string;
}

export interface SplitConfig {
  address: string;
  label: string;
  percentage: number;
}

export interface TokenInfo {
  address: string;
  symbol: string;
  name: string;
  decimals: number;
  logoURI?: string;
  balance: number;
  usdPrice: number;
  fiatValue: number;
  totalCostFiat: number;
  costPercentage: number;
  safe: boolean;
  safetyReason?: string;
  poolReserveUsd?: number;
  priceDeviationPercent?: number;
}

export interface Quote {
  paymentId: string;
  token: TokenInfo;
  inputAmount: number;
  outputAmount: number;
  rate: string;
  expiresAt: number;
  priceImpact: number;
}

export interface MerchantProfile {
  address: string;
  usdcAddress: string;
  name: string;
  defaultCurrency: Currency;
  verified: boolean;
  solName?: string;
  iconUrl?: string;
  margin?: number;
}

export interface PaymentAnalytics {
  totalPayments: number;
  totalVolumeFiat: number;
  totalVolumeUsdc: number;
  currency: Currency;
  tokenBreakdown: { symbol: string; count: number; percentage: number }[];
  dailyVolume: { date: string; amount: number }[];
  fiatProtection: number;
}
