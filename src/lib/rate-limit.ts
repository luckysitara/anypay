const MAX_IP_REQUESTS = 10;
const MAX_WALLET_REQUESTS = 5;
const WINDOW_MS = 60_000;
const DAILY_FEE_BUDGET_LAMPORTS = 1_000_000_000; // 1 SOL

const hits = new Map<string, { count: number; resetAt: number }>();
let dailyFeeSpend = 0;
let dailyResetAt = nextMidnight();

function nextMidnight(): number {
  const d = new Date();
  d.setUTCHours(24, 0, 0, 0);
  return d.getTime();
}

export function checkRateLimit(
  key: string,
  maxRequests: number = MAX_IP_REQUESTS,
  windowMs: number = WINDOW_MS
): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const entry = hits.get(key);

  if (!entry || entry.resetAt < now) {
    hits.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: maxRequests - 1 };
  }

  entry.count++;
  if (entry.count > maxRequests) {
    return { allowed: false, remaining: 0 };
  }
  return { allowed: true, remaining: maxRequests - entry.count };
}

export function checkIpLimit(ip: string): boolean {
  return checkRateLimit(`ip:${ip}`, MAX_IP_REQUESTS, WINDOW_MS).allowed;
}

export function checkWalletLimit(wallet: string): boolean {
  return checkRateLimit(`wallet:${wallet}`, MAX_WALLET_REQUESTS, WINDOW_MS).allowed;
}

export function checkFeeBudget(feeLamports: number = 5000): boolean {
  const now = Date.now();
  if (now >= dailyResetAt) {
    dailyFeeSpend = 0;
    dailyResetAt = nextMidnight();
  }
  if (dailyFeeSpend + feeLamports > DAILY_FEE_BUDGET_LAMPORTS) return false;
  dailyFeeSpend += feeLamports;
  return true;
}

export function getFeeBudgetRemaining(): number {
  if (Date.now() >= dailyResetAt) {
    dailyFeeSpend = 0;
    dailyResetAt = nextMidnight();
  }
  return DAILY_FEE_BUDGET_LAMPORTS - dailyFeeSpend;
}
