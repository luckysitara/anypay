import { JUPITER_API_URL, USDC_MINT } from "./constants";

export interface JupiterQuote {
  inputMint: string;
  outputMint: string;
  inAmount: string;
  outAmount: string;
  priceImpactPct: string;
  routePlan: any[];
  swapMode: string;
}

export async function getSwapQuote(
  inputMint: string,
  usdcAmountLamports: bigint
): Promise<JupiterQuote> {
  const params = new URLSearchParams({
    inputMint,
    outputMint: USDC_MINT.toString(),
    amount: usdcAmountLamports.toString(),
    swapMode: "ExactOut",
    slippageBps: "50",
  });

  const res = await fetch(`${JUPITER_API_URL}/quote?${params}`);
  if (!res.ok) {
    if (res.status === 400) {
      return getSwapQuoteExactIn(inputMint, usdcAmountLamports);
    }
    throw new Error(`Jupiter quote error: ${res.status}`);
  }
  return res.json();
}

async function getSwapQuoteExactIn(
  inputMint: string,
  usdcAmountLamports: bigint
): Promise<JupiterQuote> {
  const estimatedInput = usdcAmountLamports * BigInt(105) / BigInt(100);
  const params = new URLSearchParams({
    inputMint,
    outputMint: USDC_MINT.toString(),
    amount: estimatedInput.toString(),
    swapMode: "ExactIn",
    slippageBps: "100",
  });

  const res = await fetch(`${JUPITER_API_URL}/quote?${params}`);
  if (!res.ok) throw new Error(`Jupiter ExactIn quote error: ${res.status}`);
  return res.json();
}

export async function getSwapTransaction(
  quote: JupiterQuote,
  userPublicKey: string,
  destinationTokenAccount?: string
): Promise<{ swapTransaction: string }> {
  const body: any = {
    quoteResponse: quote,
    userPublicKey,
    wrapAndUnwrapSol: true,
    dynamicComputeUnitLimit: true,
    prioritizationFeeLamports: "auto",
  };

  if (destinationTokenAccount) {
    body.destinationTokenAccount = destinationTokenAccount;
  }

  const res = await fetch(`${JUPITER_API_URL}/swap`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!res.ok) throw new Error(`Jupiter swap error: ${res.status}`);
  return res.json();
}
