import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatUsdc, parseUsdc, pollTransfers, topicFor, TRANSFER_TOPIC0, USDC_ADDRESS } from '../src/index.js';

const TO = '0x' + 'ab'.repeat(20);
const FROM = '0x' + 'cd'.repeat(20);
const pad = (a: string) => '0x' + a.slice(2).padStart(64, '0');
const log = (o: Partial<Record<string, unknown>> = {}) => ({ address: USDC_ADDRESS, topics: [TRANSFER_TOPIC0, pad(FROM), pad(TO)], data: '0x' + (9_000_000).toString(16), transactionHash: '0x' + '11'.repeat(32), logIndex: '0x1', blockNumber: '0x64', ...o });

function fakeFetch(head: number, logs: unknown[], chain = '0x2105') {
  const calls: any[] = [];
  const f = (async (_u: string, init: any) => {
    const b = JSON.parse(init.body); calls.push(b);
    const result = b.method === 'eth_chainId' ? chain : b.method === 'eth_blockNumber' ? '0x' + head.toString(16) : logs;
    return { ok: true, status: 200, json: async () => ({ jsonrpc: '2.0', id: b.id, result }) } as any;
  }) as unknown as typeof fetch;
  return { f, calls };
}

test('amount round trip', () => { assert.equal(parseUsdc('9'), 9_000_000n); assert.equal(formatUsdc(5_000_123n), '5.000123'); assert.throws(() => parseUsdc('1.0000001')); });
test('topicFor pads and validates', () => { assert.equal(topicFor(TO), pad(TO)); assert.throws(() => topicFor('0x12')); });
test('finds a confirmed transfer', async () => {
  const { f } = fakeFetch(120, [log()]);
  const r = await pollTransfers({ to: TO, fetchImpl: f }, 90n);
  assert.equal(r.transfers.length, 1); assert.equal(r.transfers[0]!.units, 9_000_000n); assert.equal(r.transfers[0]!.from, FROM); assert.equal(r.nextFromBlock, 109n);
});
test('drops logs that do not match the filter', async () => {
  const bad = [log({ address: '0x' + '00'.repeat(20) }), log({ topics: [TRANSFER_TOPIC0, pad(FROM), pad(FROM)] }), log({ removed: true }), log({ blockNumber: '0x1' })];
  const { f } = fakeFetch(120, bad);
  assert.equal((await pollTransfers({ to: TO, fetchImpl: f }, 90n)).transfers.length, 0);
});
test('refuses the wrong chain', async () => { const { f } = fakeFetch(120, [], '0x1'); await assert.rejects(pollTransfers({ to: TO, fetchImpl: f }, 90n), /wrong chain/); });
test('waits for confirmations', async () => { const { f, calls } = fakeFetch(100, [log()]); const r = await pollTransfers({ to: TO, fetchImpl: f }, 95n); assert.equal(r.transfers.length, 0); assert.equal(calls.filter((c) => c.method === 'eth_getLogs').length, 0); });
test('splits wide ranges', async () => { const { f, calls } = fakeFetch(3011, []); await pollTransfers({ to: TO, fetchImpl: f, maxBlockRange: 1000 }, 0n); assert.equal(calls.filter((c) => c.method === 'eth_getLogs').length, 3); });
