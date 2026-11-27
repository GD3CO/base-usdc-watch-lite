/**
 * USDC amounts are `bigint` micro-units everywhere (6 decimals): 5.000123 USDC
 * is `5_000_123n`. No floats: a comparison off by one unit is a missed payment.
 */

import { USDC_DECIMALS } from './config.js';

const UNIT = 10n ** BigInt(USDC_DECIMALS);

export class AmountError extends Error {
  override readonly name = 'AmountError';
}

/** Parse `"5"`, `"5.5"`, `"5.000123"`. Rejects anything that would need rounding. */
export function parseUsdc(value: string): bigint {
  const match = typeof value === 'string' ? /^(\d+)(?:\.(\d{1,6}))?$/.exec(value.trim()) : null;
  if (match === null) {
    throw new AmountError(
      `not an exact USDC amount: ${JSON.stringify(value)} (plain decimal, at most 6 places)`,
    );
  }
  return BigInt(match[1] ?? '0') * UNIT + BigInt((match[2] ?? '').padEnd(USDC_DECIMALS, '0'));
}

/** Always 6 places, so `5.000000` and `5.000123` look different to a buyer. */
export function formatUsdc(units: bigint): string {
  assertUnits(units);
  return `${units / UNIT}.${(units % UNIT).toString().padStart(USDC_DECIMALS, '0')}`;
}

export function assertUnits(units: bigint, label = 'amount'): void {
  if (typeof units !== 'bigint' || units < 0n) {
    throw new AmountError(`${label} must be a non-negative bigint of micro-USDC`);
  }
}
