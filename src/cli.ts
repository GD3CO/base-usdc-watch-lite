#!/usr/bin/env node
// Usage: base-usdc-watch <address> [lookbackBlocks=1800]  (polls every 30 s, prints confirmed USDC received)
// Set BASE_RPC_URL to use your own endpoint.
import { formatUsdc, pollTransfers, RpcClient } from './index.js';
const [to, back = '1800'] = process.argv.slice(2);
const rpcUrl = process.env.BASE_RPC_URL || undefined;
if (!to) { console.error('usage: base-usdc-watch <0xaddress> [lookbackBlocks]'); process.exit(2); }
let from = BigInt(await new RpcClient(rpcUrl).call<string>('eth_blockNumber', [])) - BigInt(back);
for (;;) {
  const r = await pollTransfers({ to, rpcUrl }, from);
  for (const t of r.transfers) console.log(`${formatUsdc(t.units)} USDC from ${t.from} tx ${t.txHash} block ${t.blockNumber}`);
  from = r.nextFromBlock;
  await new Promise((s) => setTimeout(s, 30_000));
}
