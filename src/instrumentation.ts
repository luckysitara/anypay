export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { startPaymentWatcher } = await import("@/lib/payment-watcher");
    startPaymentWatcher();
  }
}
