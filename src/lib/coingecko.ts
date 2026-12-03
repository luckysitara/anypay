import {
  COINGECKO_BASE_URL,
  COINGECKO_ONCHAIN_URL,
  MIN_POOL_RESERVE_USD,
  MAX_PRICE_DEVIATION_PERCENT,
  COINGECKO_CURRENCY_IDS,
} from "./constants";

const API_KEY = process.env.COINGECKO_API_KEY || "";

const headers = { "x-cg-pro-api-key": API_KEY };

const priceCache = new Map<string, { data: any; expiry: number }>();
const CACHE_TTL_MS = 30_000;

function cached<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
  const entry = priceCache.get(key);
  if (entry && entry.expiry > Date.now()) return Promise.resolve(entry.data);
  return fetcher().then((data) => {
    priceCache.set(key, { data, expiry: Date.now() + CACHE_TTL_MS });
    return data;
  });
}

export async function getUsdcFiatRate(
  currency: string
): Promise<number> {
  const vs = COINGECKO_CURRENCY_IDS[currency] || "usd";
  return cached(`usdc-${vs}`, async () => {
    const res = await fetch(
      `${COINGECKO_BASE_URL}/simple/price?ids=usd-coin&vs_currencies=${vs}`,
      { headers }
    );
    if (!res.ok) throw new Error(`CoinGecko price error: ${res.status}`);
    const data = await res.json();
    return data["usd-coin"]?.[vs] ?? 1;
  });
}

export async function getTokenPrices(
  addresses: string[]
): Promise<Record<string, number>> {
  if (addresses.length === 0) return {};
  const joined = addresses.join(",");
  return cached(`token-prices-${joined}`, async () => {
    const res = await fetch(
      `${COINGECKO_ONCHAIN_URL}/simple/networks/solana/token_price/${joined}`,
      { headers }
    );
    if (!res.ok) throw new Error(`CoinGecko token price error: ${res.status}`);
    const data = await res.json();
    const prices: Record<string, number> = {};
    const attrs = data?.data?.attributes?.token_prices;
    if (attrs) {
      for (const [addr, price] of Object.entries(attrs)) {
        prices[addr] = parseFloat(price as string);
      }
    }
    return prices;
  });
}

export async function getPoolLiquidity(
  tokenAddress: string
): Promise<{ reserveUsd: number; topPoolId: string | null }> {
  return cached(`pool-${tokenAddress}`, async () => {
    const res = await fetch(
      `${COINGECKO_ONCHAIN_URL}/networks/solana/tokens/${tokenAddress}/pools?page=1`,
      { headers }
    );
    if (!res.ok) return { reserveUsd: 0, topPoolId: null };
    const data = await res.json();
    const pools = data?.data || [];
    if (pools.length === 0) return { reserveUsd: 0, topPoolId: null };
    const top = pools[0];
    return {
      reserveUsd: parseFloat(top.attributes?.reserve_in_usd || "0"),
      topPoolId: top.id,
    };
  });
}

export interface TokenSafetyResult {
  safe: boolean;
  reason?: string;
  poolReserveUsd: number;
  priceDeviationPercent: number;
}

export async function checkTokenSafety(
  tokenAddress: string,
  jupiterPriceUsd: number
): Promise<TokenSafetyResult> {
  const [coingeckoPrices, poolInfo] = await Promise.all([
    getTokenPrices([tokenAddress]),
    getPoolLiquidity(tokenAddress),
  ]);

  const cgPrice = coingeckoPrices[tokenAddress];

  if (poolInfo.reserveUsd < MIN_POOL_RESERVE_USD) {
    return {
      safe: false,
      reason: `Pool liquidity too low ($${poolInfo.reserveUsd.toFixed(0)} < $${MIN_POOL_RESERVE_USD.toLocaleString()})`,
      poolReserveUsd: poolInfo.reserveUsd,
      priceDeviationPercent: 0,
    };
  }

  if (!cgPrice || cgPrice === 0) {
    return {
      safe: false,
      reason: "No CoinGecko price available",
      poolReserveUsd: poolInfo.reserveUsd,
      priceDeviationPercent: 100,
    };
  }

  const deviation =
    Math.abs(jupiterPriceUsd - cgPrice) / cgPrice * 100;

  if (deviation > MAX_PRICE_DEVIATION_PERCENT) {
    return {
      safe: false,
      reason: `Price deviation ${deviation.toFixed(1)}% exceeds ${MAX_PRICE_DEVIATION_PERCENT}% limit`,
      poolReserveUsd: poolInfo.reserveUsd,
      priceDeviationPercent: deviation,
    };
  }

  return {
    safe: true,
    poolReserveUsd: poolInfo.reserveUsd,
    priceDeviationPercent: deviation,
  };
}

export async function getFiatProtectionInsight(
  usdcAmount: number,
  currency: string,
  originalRate: number
): Promise<{ currentFiatValue: number; savedAmount: number }> {
  const currentRate = await getUsdcFiatRate(currency);
  const currentFiatValue = usdcAmount * currentRate;
  const originalFiatValue = usdcAmount * originalRate;
  return {
    currentFiatValue,
    savedAmount: currentFiatValue - originalFiatValue,
  };
}
