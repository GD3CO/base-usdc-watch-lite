/** Protocol constants for native USDC on Base. No I/O. */
export const BASE_CHAIN_ID = 8453;
/** Native (Circle-issued) USDC on Base. NOT bridged USDbC. */
export const USDC_ADDRESS = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913';
export const USDC_DECIMALS = 6;
/** keccak256("Transfer(address,address,uint256)") */
export const TRANSFER_TOPIC0 =
  '0xddf252ad1be2c89b69c2b068fc378daa952ba7f1' + '63c4a11628f55a4df523b3ef';
/** Keyless public endpoint. Override with `rpcUrl` (or BASE_RPC_URL for the CLI). */
export const DEFAULT_RPC_URL = 'https://base-rpc.publicnode.com';
/** ~24 s at ~2 s blocks. A pragmatic default for low-value goods, not L1 finality. */
export const DEFAULT_CONFIRMATIONS = 12;
export const DEFAULT_MAX_BLOCK_RANGE = 1_000;
