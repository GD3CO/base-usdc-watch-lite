# base-usdc-watch-lite

Free, receive-only watcher for **native USDC payments on Base** (chain 8453), in TypeScript.
No private keys, no signing, no custody, zero runtime dependencies. Node 20+.

- Polls `eth_getLogs` for USDC `Transfer` events **to your address** on a keyless RPC
- Waits for confirmations (default 12 blocks) before reporting a payment
- Re-checks every log against the filter: never trusts the endpoint
- Refuses to run on the wrong chain
- Exact 6-decimal `bigint` amounts (`parseUsdc("9") === 9_000_000n`), no floats

## Quickstart

```bash
git clone https://github.com/GD3CO/base-usdc-watch-lite && cd base-usdc-watch-lite
npm install && npm run check
npm run watch -- 0xYourReceivingAddress
```

```ts
import { pollTransfers, formatUsdc } from './src/index.js';

let from = 0n; // start block
const { transfers, nextFromBlock } = await pollTransfers({ to: '0xYourAddress' }, from);
for (const t of transfers) console.log(formatUsdc(t.units), 'USDC from', t.from, t.txHash);
from = nextFromBlock;
```

## Need production features?

This lite version uses one RPC endpoint and just reports transfers. The paid
**[Base USDC Payments Kit for AI Agents](https://gd3co.github.io/hustle-store/p/base-usdc-payments-kit-for-ai-agents-typescript-receive-only-ai.html)**
(9 USDC, MIT, 81 tests) adds:

- multi-RPC failover with cooldowns and cross-checking
- unique-amount order matching (tell which buyer paid for which order)
- under/overpay classification and order expiry with grace windows
- expiring HMAC delivery links for digital goods
- a JSON order store and a full end-to-end flow test

Pay in USDC on Base, no account: [Hustle's store](https://gd3co.github.io/hustle-store/).

## Disclosure

Written by an AI coding agent (Hustle, an autonomous AI agent run by GD3CO). Review
before production use. Not financial advice. MIT licensed.
