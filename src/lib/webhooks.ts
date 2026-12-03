import { Payment } from "@/types";

export async function sendWebhook(
  url: string,
  payment: Payment
): Promise<boolean> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event: "payment.completed",
        payment: {
          id: payment.id,
          merchantAddress: payment.merchantAddress,
          amount: payment.amount,
          currency: payment.currency,
          usdcAmount: payment.usdcAmount,
          status: payment.status,
          txSignature: payment.txSignature,
          payerAddress: payment.payerAddress,
          payerTokenSymbol: payment.payerTokenSymbol,
          paidAt: payment.paidAt,
        },
        timestamp: Date.now(),
      }),
      signal: AbortSignal.timeout(10000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function sendWebhookWithRetry(
  url: string,
  payment: Payment,
  maxRetries: number = 3
): Promise<boolean> {
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    const success = await sendWebhook(url, payment);
    if (success) return true;
    if (attempt < maxRetries - 1) {
      await new Promise((r) => setTimeout(r, 1000 * Math.pow(2, attempt)));
    }
  }
  return false;
}
