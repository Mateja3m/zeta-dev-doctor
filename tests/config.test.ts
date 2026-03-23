import { describe, expect, it } from 'vitest';
import { zetaDoctorConfigSchema } from '../src/config/schema.js';

describe('zetaDoctorConfigSchema', () => {
  it('accepts a valid minimal config', () => {
    const parsed = zetaDoctorConfigSchema.parse({
      network: 'athens3',
      zetaRpcUrl: 'https://zetachain-athens-evm.blockpi.network/v1/rpc/public',
      zetaApiUrl: 'https://zetachain-athens.blockpi.network/lcd',
      connectedChain: 'base-sepolia',
      explorerBaseUrl: 'https://athens.explorer.zetachain.com'
    });

    expect(parsed.network).toBe('athens3');
    expect(parsed.requestTimeoutMs).toBe(5000);
  });

  it('rejects invalid gateway addresses', () => {
    const result = zetaDoctorConfigSchema.safeParse({
      network: 'athens3',
      zetaRpcUrl: 'https://example.com/rpc',
      zetaApiUrl: 'https://example.com/api',
      connectedChain: 'base-sepolia',
      explorerBaseUrl: 'https://example.com',
      gatewayAddress: 'invalid'
    });

    expect(result.success).toBe(false);
  });
});
