import { getConnection, confirmPaymentOnChain } from "./solana";
import { getPendingPayments, updatePayment, getPayment } from "./payments";
import { getAssociatedTokenAddress } from "@solana/spl-token";
import { PublicKey } from "@solana/web3.js";
import { USDC_MINT } from "./constants";

const POLL_INTERVAL_MS = 5_000;
const EXPIRY_GRACE_MS = 5 * 60 * 1000;

let watcherInterval: ReturnType<typeof setInterval> | null = null;
const checking = new Set<string>();

async function checkPayment(paymentId: string): Promise<void> {
  if (checking.has(paymentId)) return;
  checking.add(paymentId);

  try {
    const payment = getPayment(paymentId);
    if (!payment) return;

    if (payment.status !== "pending" && payment.status !== "quoted") return;

    const now = Date.now();
    if (now > payment.expiresAt + EXPIRY_GRACE_MS) {
      updatePayment(paymentId, { status: "expired" });
      return;
    }

    const merchantAta = await getAssociatedTokenAddress(
      USDC_MINT,
      new PublicKey(payment.merchantAddress)
    );

    const result = await confirmPaymentOnChain(
      payment.referenceKey,
      merchantAta.toString(),
      payment.usdcAmount + (payment.tip || 0)
    );

    if (result.confirmed && result.signature) {
      updatePayment(paymentId, {
        status: "paid",
        txSignature: result.signature,
        paidAt: Date.now(),
      });

      if (payment.webhookUrl) {
        fireWebhook(payment.webhookUrl, paymentId).catch(() => {});
      }
    } else if (now > payment.expiresAt && !result.signature) {
      updatePayment(paymentId, { status: "expired" });
    }
  } catch {
    // Individual payment check failure — don't halt the watcher
  } finally {
    checking.delete(paymentId);
  }
}

async function pollPayments(): Promise<void> {
  const pending = getPendingPayments();
  await Promise.allSettled(pending.map((p) => checkPayment(p.id)));
}

async function fireWebhook(url: string, paymentId: string): Promise<void> {
  const payment = getPayment(paymentId);
  if (!payment) return;

  try {
    await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event: "payment.confirmed",
        payment: {
          id: payment.id,
          status: payment.status,
          amount: payment.amount,
          currency: payment.currency,
          usdcAmount: payment.usdcAmount,
          txSignature: payment.txSignature,
          paidAt: payment.paidAt,
          payerAddress: payment.payerAddress,
        },
      }),
    });
  } catch {
    // Webhook delivery failure — best-effort
  }
}

export function startPaymentWatcher(): void {
  if (watcherInterval) return;
  watcherInterval = setInterval(pollPayments, POLL_INTERVAL_MS);
  console.log("[AnyPay] Payment watcher started");
}

export function stopPaymentWatcher(): void {
  if (watcherInterval) {
    clearInterval(watcherInterval);
    watcherInterval = null;
    console.log("[AnyPay] Payment watcher stopped");
  }
}
