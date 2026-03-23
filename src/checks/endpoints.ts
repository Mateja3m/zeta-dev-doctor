import type { DiagnosticCheck } from '@idoa/dev-doctor-types';
import type { ZetaDoctorContext } from '../types.js';
import { probeHttpEndpoint, probeJsonRpcEndpoint } from '../services/endpoints.js';

export function createEndpointChecks(): DiagnosticCheck<ZetaDoctorContext>[] {
  return [
    {
      id: 'endpoint.api',
      title: 'ZetaChain API reachability',
      defaultSeverity: 'error',
      timeoutMs: 7000,
      run: async (context) => {
        const config = context.configResult.config;
        if (!config) {
          return skip('API reachability requires a valid zetaApiUrl in config.', 'api_url_missing');
        }

        const result = await probeHttpEndpoint(config.zetaApiUrl, config.requestTimeoutMs, {
          headers: {
            accept: 'application/json'
          }
        });

        const status = result.ok ? 'pass' : 'fail';
        const recommendation = result.ok
          ? []
          : [
              'Verify the zetaApiUrl value and confirm the API host is reachable from this machine.',
              'If the endpoint is protected, add the required proxy or auth integration in a future version.'
            ];

        return {
          status,
          messages: [
            {
              code: result.ok ? 'API_REACHABLE' : 'API_UNREACHABLE',
              message: result.ok
                ? `API responded in ${result.latencyMs}ms${result.statusCode ? ` with HTTP ${result.statusCode}` : ''}.`
                : `API probe failed after ${result.latencyMs}ms${
                    result.error ? `: ${result.error}` : ''
                  }`,
              details: {
                rootCauseLabel: result.ok ? 'api_reachable' : 'api_unreachable',
                recommendedActions: recommendation,
                confidence: result.ok ? 0.92 : 0.88,
                promptReadyExplanation: result.ok
                  ? 'The configured ZetaChain API endpoint is reachable and suitable for PoC diagnostics.'
                  : 'The configured ZetaChain API endpoint could not be reached, which blocks preflight and tracking workflows.'
              }
            }
          ],
          metadata: { ...result }
        };
      }
    },
    {
      id: 'endpoint.rpc',
      title: 'ZetaChain RPC reachability',
      defaultSeverity: 'error',
      timeoutMs: 7000,
      run: async (context) => {
        const config = context.configResult.config;
        if (!config) {
          return skip('RPC reachability requires a valid zetaRpcUrl in config.', 'rpc_url_missing');
        }

        const result = await probeJsonRpcEndpoint(config.zetaRpcUrl, config.requestTimeoutMs);

        return {
          status: result.ok ? 'pass' : 'fail',
          messages: [
            {
              code: result.ok ? 'RPC_REACHABLE' : 'RPC_UNREACHABLE',
              message: result.ok
                ? `RPC responded in ${result.latencyMs}ms${result.statusCode ? ` with HTTP ${result.statusCode}` : ''}.`
                : `RPC probe failed after ${result.latencyMs}ms${
                    result.error ? `: ${result.error}` : ''
                  }`,
              details: {
                rootCauseLabel: result.ok ? 'rpc_reachable' : 'rpc_unreachable',
                recommendedActions: result.ok
                  ? []
                  : [
                      'Verify the zetaRpcUrl value and confirm the endpoint accepts JSON-RPC POST requests.',
                      'Check firewall, VPN, or rate-limit issues if the endpoint is correct.'
                    ],
                confidence: result.ok ? 0.92 : 0.9,
                promptReadyExplanation: result.ok
                  ? 'The configured ZetaChain RPC endpoint answered a JSON-RPC probe.'
                  : 'The configured ZetaChain RPC endpoint did not answer a basic JSON-RPC readiness probe.'
              }
            }
          ],
          metadata: { ...result }
        };
      }
    }
  ];
}

function skip(message: string, label: string) {
  return {
    status: 'skip' as const,
    messages: [
      {
        code: 'CHECK_SKIPPED',
        message,
        details: {
          rootCauseLabel: label,
          recommendedActions: ['Fix config validation first, then rerun the preflight command.'],
          confidence: 0.95,
          promptReadyExplanation:
            'This reachability check was skipped because the required endpoint configuration was not available.'
        }
      }
    ]
  };
}
