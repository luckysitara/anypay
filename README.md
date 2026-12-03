# AnyPay — Pay With Any Token

**Price in any currency, get paid in dollars, accept any token — and nobody needs to know what gas is.**

AnyPay is a Solana Pay checkout where merchants price in local fiat (NGN, USD, GBP, EUR, PHP), customers pay with any Solana token, and merchants receive exact USDC — gasless, in one tap.

Built for the [Long Tail hackathon](https://superteam.fun/earn/hackathon/long-tail) (CoinGecko API × Superteam, Consumer Apps track).

## How it works

1. **Merchant** enters a fiat amount (e.g. ₦15,000) and shares a QR code, WhatsApp link, or Blink
2. **Customer** opens the link, picks any token from their wallet, sees a plain-English preview, and pays in one tap
3. **CoinGecko API** provides the fiat rate, prices every token, and runs two safety gates (liquidity + price deviation)
4. **Jupiter** swaps the customer's token to exact USDC for the merchant — atomically, in one transaction
5. **AnyPay's server** pays the gas fee, so the customer needs no SOL

## How CoinGecko API is used

CoinGecko is the guard, not a display. It sets the fiat rate and decides which tokens may be used to pay.

| Endpoint | Role |
|----------|------|
| `/simple/price?ids=usd-coin&vs_currencies=ngn,eur,gbp,php,usd` | Converts the merchant's fiat amount to exact USDC owed |
| `/onchain/simple/networks/solana/token_price/{addresses}` | Prices every token in the customer's wallet for the ranked picker |
| `/onchain/networks/solana/tokens/{address}/pools` | Liquidity gate: blocks tokens with pools below $25k reserve |

**Two gates before any transaction:**
- **Liquidity gate** — tokens with pool reserves < $25,000 are blocked
- **Price sanity check** — blocked if Jupiter's quote deviates > 3% from CoinGecko's price

## How Solana is used

- **Solana Pay transaction requests** — the server builds a swap-and-settle transaction; the customer signs once
- **Jupiter Swap API (ExactOut)** — merchant receives the exact USDC owed
- **Reference keys** — every payment verified on chain, never on the client's word
- **Solana Actions/Blinks** — pay links work on X and Blink-aware clients
- **Fee payer** — server pays gas so customers holding only BONK can still pay

## Setup

```bash
git clone https://github.com/preciousudoessien/anypay.git
cd anypay
cp .env.example .env
# Fill in your keys in .env
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment variables

See `.env.example` for all required keys:
- `COINGECKO_API_KEY` — Free Analyst plan key from the hackathon
- `SOLANA_RPC_URL` / `HELIUS_API_KEY` — Solana RPC endpoint
- `FEE_PAYER_SECRET_KEY` — Server's fee-payer wallet (small SOL float)
- `DEFAULT_MERCHANT_USDC_ADDRESS` — Demo settlement address

## Security model

| Threat | Control |
|--------|---------|
| Merchant underpaid | Simulate every transaction; refuse unless merchant USDC account receives at least the quoted amount |
| Fee drain | Fee payer signs only valid, unexpired quotes that pass simulation; rate limits per IP/wallet; daily fee budget |
| Fake "paid" claims | Server verifies by reference key, amount, mint and recipient on chain |
| Replay / stale price | One-time payment IDs; 60-second quote expiry; used references can't settle twice |
| Manipulated pool | Liquidity gate + Jupiter-vs-CoinGecko price check (3% max deviation) |

## Stack

Next.js 14 · TypeScript · Tailwind CSS · `@solana/pay` · `@solana/web3.js` · Jupiter Swap API · CoinGecko SDK · Helius RPC

## Attribution

Data by [CoinGecko API](https://www.coingecko.com/en/api) · Built on [Solana](https://solana.com)
