import { describe, expect, it } from 'vitest';
import { createAiDiagnosticReport } from '../src/reporters/ai.js';
import type { ZetaDoctorContext } from '../src/types.js';

describe('createAiDiagnosticReport', () => {
  it('produces a stable AI-ready shape', () => {
    const report = createAiDiagnosticReport(
      {
        startedAt: new Date().toISOString(),
        finishedAt: new Date().toISOString(),
        durationMs: 42,
        summary: {
          total: 1,
          passed: 0,
          warned: 1,
          failed: 0,
          skipped: 0,
          highestSeverity: 'warning'
        },
        results: [
          {
            id: 'gateway.preflight',
            title: 'Gateway config preflight',
            status: 'warn',
            severity: 'warning',
            durationMs: 42,
            messages: [
              {
                code: 'GATEWAY_OPTIONAL_MISSING',
                message: 'Gateway address is missing.',
                details: {
                  rootCauseLabel: 'gateway_address_missing',
                  recommendedActions: ['Add a gateway address.'],
                  confidence: 0.8,
                  promptReadyExplanation: 'Gateway validation is partial because no gateway was set.'
                }
              }
            ]
          }
        ]
      },
      {
        cwd: '/tmp/project',
        env: process.env,
        configResult: {
          found: true,
          source: 'default-path',
          path: '/tmp/project/zeta-doctor.config.json',
          config: {
            network: 'athens3',
            zetaRpcUrl: 'https://example.com/rpc',
            zetaApiUrl: 'https://example.com/api',
            connectedChain: 'base-sepolia',
            explorerBaseUrl: 'https://example.com/explorer',
            requestTimeoutMs: 5000
          },
          errors: []
        }
      } satisfies ZetaDoctorContext
    );

    expect(report.schemaVersion).toBe('1.0.0');
    expect(report.status).toBe('degraded');
    expect(report.findings[0]?.rootCauseLabel).toBe('gateway_address_missing');
  });
});
