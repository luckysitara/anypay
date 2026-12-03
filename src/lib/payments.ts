import { Keypair } from "@solana/web3.js";
import bs58 from "bs58";
import Database from "better-sqlite3";
import path from "path";
import fs from "fs";
import { Payment, Currency } from "@/types";
import { QUOTE_EXPIRY_SECONDS } from "./constants";
import { getUsdcFiatRate } from "./coingecko";

let db: Database.Database | null = null;

function getDb(): Database.Database {
  if (db) return db;

  const dataDir = path.join(process.cwd(), "data");
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  db = new Database(path.join(dataDir, "anypay.db"));
  db.pragma("journal_mode = WAL");
  db.pragma("busy_timeout = 5000");

  db.exec(`
    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      merchantAddress TEXT NOT NULL,
      merchantName TEXT NOT NULL,
      amount REAL NOT NULL,
      currency TEXT NOT NULL,
      usdcAmount REAL NOT NULL,
      note TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      createdAt INTEGER NOT NULL,
      expiresAt INTEGER NOT NULL,
      paidAt INTEGER,
      payerAddress TEXT,
      payerToken TEXT,
      payerTokenSymbol TEXT,
      payerTokenAmount REAL,
      txSignature TEXT,
      referenceKey TEXT NOT NULL,
      tip REAL,
      splitConfig TEXT,
      webhookUrl TEXT
    )
  `);

  db.exec(`CREATE INDEX IF NOT EXISTS idx_payments_merchant ON payments(merchantAddress)`);
  db.exec(`CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status)`);
  db.exec(`CREATE INDEX IF NOT EXISTS idx_payments_created ON payments(createdAt)`);

  return db;
}

function generateId(): string {
  return bs58.encode(Keypair.generate().publicKey.toBytes()).slice(0, 12);
}

function generateReferenceKey(): string {
  return Keypair.generate().publicKey.toString();
}

function rowToPayment(row: any): Payment {
  return {
    ...row,
    splitConfig: row.splitConfig ? JSON.parse(row.splitConfig) : undefined,
    note: row.note || undefined,
    paidAt: row.paidAt || undefined,
    payerAddress: row.payerAddress || undefined,
    payerToken: row.payerToken || undefined,
    payerTokenSymbol: row.payerTokenSymbol || undefined,
    payerTokenAmount: row.payerTokenAmount || undefined,
    txSignature: row.txSignature || undefined,
    tip: row.tip || undefined,
    webhookUrl: row.webhookUrl || undefined,
  };
}

export async function createPayment(params: {
  merchantAddress: string;
  merchantName: string;
  amount: number;
  currency: Currency;
  note?: string;
  tip?: number;
  splitConfig?: Payment["splitConfig"];
  webhookUrl?: string;
}): Promise<Payment> {
  const rate = await getUsdcFiatRate(params.currency);
  const usdcAmount = params.amount / rate;

  const payment: Payment = {
    id: generateId(),
    merchantAddress: params.merchantAddress,
    merchantName: params.merchantName,
    amount: params.amount,
    currency: params.currency,
    usdcAmount: parseFloat(usdcAmount.toFixed(6)),
    note: params.note,
    status: "pending",
    createdAt: Date.now(),
    expiresAt: Date.now() + QUOTE_EXPIRY_SECONDS * 1000,
    referenceKey: generateReferenceKey(),
    tip: params.tip,
    splitConfig: params.splitConfig,
    webhookUrl: params.webhookUrl,
  };

  const d = getDb();
  d.prepare(`
    INSERT INTO payments (id, merchantAddress, merchantName, amount, currency,
      usdcAmount, note, status, createdAt, expiresAt, referenceKey, tip, splitConfig, webhookUrl)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    payment.id, payment.merchantAddress, payment.merchantName,
    payment.amount, payment.currency, payment.usdcAmount,
    payment.note || null, payment.status, payment.createdAt,
    payment.expiresAt, payment.referenceKey, payment.tip || null,
    payment.splitConfig ? JSON.stringify(payment.splitConfig) : null,
    payment.webhookUrl || null
  );

  return payment;
}

export function getPayment(id: string): Payment | undefined {
  const d = getDb();
  const row = d.prepare("SELECT * FROM payments WHERE id = ?").get(id);
  return row ? rowToPayment(row) : undefined;
}

export function updatePayment(
  id: string,
  updates: Partial<Payment>
): Payment | undefined {
  const d = getDb();
  const existing = d.prepare("SELECT * FROM payments WHERE id = ?").get(id);
  if (!existing) return undefined;

  const cols: string[] = [];
  const vals: any[] = [];

  const fields: (keyof Payment)[] = [
    "status", "paidAt", "payerAddress", "payerToken",
    "payerTokenSymbol", "payerTokenAmount", "txSignature",
    "note", "tip", "webhookUrl",
  ];

  for (const f of fields) {
    if (f in updates) {
      cols.push(`${f} = ?`);
      vals.push(updates[f] ?? null);
    }
  }

  if ("splitConfig" in updates) {
    cols.push("splitConfig = ?");
    vals.push(updates.splitConfig ? JSON.stringify(updates.splitConfig) : null);
  }

  if (cols.length === 0) return rowToPayment(existing);

  vals.push(id);
  d.prepare(`UPDATE payments SET ${cols.join(", ")} WHERE id = ?`).run(...vals);

  const updated = d.prepare("SELECT * FROM payments WHERE id = ?").get(id);
  return updated ? rowToPayment(updated) : undefined;
}

export function getPendingPayments(): Payment[] {
  const d = getDb();
  const rows = d.prepare(
    "SELECT * FROM payments WHERE status IN ('pending', 'quoted')"
  ).all();
  return rows.map(rowToPayment);
}

export function getAllPaymentsCount(): number {
  const d = getDb();
  const row = d.prepare("SELECT COUNT(*) as cnt FROM payments").get() as any;
  return row.cnt;
}

export function getMerchantPayments(merchantAddress: string): Payment[] {
  const d = getDb();
  const rows = d.prepare(
    "SELECT * FROM payments WHERE merchantAddress = ? ORDER BY createdAt DESC"
  ).all(merchantAddress);
  return rows.map(rowToPayment);
}

export function getPaymentAnalytics(merchantAddress: string, currency: Currency) {
  const d = getDb();
  const rows = d.prepare(
    "SELECT * FROM payments WHERE merchantAddress = ? AND status = 'paid'"
  ).all(merchantAddress) as any[];

  const tokenCounts: Record<string, number> = {};
  let totalUsdc = 0;
  let totalFiat = 0;

  for (const row of rows) {
    totalUsdc += row.usdcAmount;
    totalFiat += row.amount;
    const sym = row.payerTokenSymbol || "USDC";
    tokenCounts[sym] = (tokenCounts[sym] || 0) + 1;
  }

  const total = rows.length;
  const tokenBreakdown = Object.entries(tokenCounts)
    .map(([symbol, count]) => ({
      symbol,
      count,
      percentage: total > 0 ? (count / total) * 100 : 0,
    }))
    .sort((a, b) => b.count - a.count);

  return {
    totalPayments: total,
    totalVolumeFiat: totalFiat,
    totalVolumeUsdc: totalUsdc,
    currency,
    tokenBreakdown,
    dailyVolume: [],
    fiatProtection: 0,
  };
}
