/**
 * Receive-only USDC watcher for Base: one keyless JSON-RPC endpoint, eth_getLogs over
 * confirmed blocks, every log re-checked against the filter. No keys, no signing.
 */
import { BASE_CHAIN_ID, DEFAULT_CONFIRMATIONS, DEFAULT_MAX_BLOCK_RANGE, DEFAULT_RPC_URL, TRANSFER_TOPIC0, USDC_ADDRESS } from './config.js';

export interface Transfer {
  readonly from: string;
  readonly to: string;
  readonly units: bigint;
  readonly txHash: string;
  readonly logIndex: number;
  readonly blockNumber: bigint;
}

export interface WatchOptions {
  readonly to: string;
  readonly rpcUrl?: string;
  readonly confirmations?: number;
  readonly maxBlockRange?: number;
  readonly fetchImpl?: typeof fetch;
}

const ADDR = /^0x[0-9a-fA-F]{40}$/;
export const topicFor = (addr: string): string => {
  if (!ADDR.test(addr)) throw new Error(`not an address: ${addr}`);
  return '0x' + addr.slice(2).toLowerCase().padStart(64, '0');
};
const addrFromTopic = (t: string): string => '0x' + t.slice(-40).toLowerCase();

export class RpcClient {
  private id = 0;
  constructor(private readonly url: string = DEFAULT_RPC_URL, private readonly fetchImpl: typeof fetch = fetch) {}
  async call<T>(method: string, params: unknown[]): Promise<T> {
    const res = await this.fetchImpl(this.url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: ++this.id, method, params }),
    });
    if (!res.ok) throw new Error(`${method}: HTTP ${res.status}`);
    const body = (await res.json()) as { result?: T; error?: { message?: string } };
    if (body.error) throw new Error(`${method}: ${body.error.message ?? 'rpc error'}`);
    if (body.result === undefined) throw new Error(`${method}: empty result`);
    return body.result;
  }
}

interface RawLog { address: string; topics: string[]; data: string; transactionHash: string; logIndex: string; blockNumber: string; removed?: boolean }

/** Native USDC transfers to `to` in blocks [fromBlock, latest - confirmations]. Returns the next fromBlock. */
export async function pollTransfers(opts: WatchOptions, fromBlock: bigint): Promise<{ transfers: Transfer[]; nextFromBlock: bigint }> {
  const rpc = new RpcClient(opts.rpcUrl, opts.fetchImpl ?? fetch);
  const toTopic = topicFor(opts.to);
  const chainId = BigInt(await rpc.call<string>('eth_chainId', []));
  if (chainId !== BigInt(BASE_CHAIN_ID)) throw new Error(`wrong chain ${chainId}, expected ${BASE_CHAIN_ID}`);
  const head = BigInt(await rpc.call<string>('eth_blockNumber', []));
  const safe = head - BigInt(opts.confirmations ?? DEFAULT_CONFIRMATIONS);
  const range = BigInt(opts.maxBlockRange ?? DEFAULT_MAX_BLOCK_RANGE);
  const transfers: Transfer[] = [];
  let start = fromBlock;
  while (start <= safe) {
    const end = start + range - 1n < safe ? start + range - 1n : safe;
    const logs = await rpc.call<RawLog[]>('eth_getLogs', [{
      address: USDC_ADDRESS, fromBlock: '0x' + start.toString(16), toBlock: '0x' + end.toString(16),
      topics: [TRANSFER_TOPIC0, null, toTopic],
    }]);
    for (const l of logs) {
      // Never trust the endpoint's filtering: re-check every field.
      if (l.removed || l.address.toLowerCase() !== USDC_ADDRESS.toLowerCase()) continue;
      if (l.topics.length !== 3 || l.topics[0]?.toLowerCase() !== TRANSFER_TOPIC0 || l.topics[2]?.toLowerCase() !== toTopic) continue;
      const bn = BigInt(l.blockNumber);
      if (bn < start || bn > end) continue;
      transfers.push({ from: addrFromTopic(l.topics[1] ?? ''), to: opts.to.toLowerCase(), units: BigInt(l.data), txHash: l.transactionHash, logIndex: Number(BigInt(l.logIndex)), blockNumber: bn });
    }
    start = end + 1n;
  }
  return { transfers, nextFromBlock: start };
}
