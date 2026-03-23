import type { DiagnosticCheck } from '@idoa/dev-doctor-types';
import type { ZetaDoctorContext } from '../types.js';

const GATEWAY_ADDRESS_PATTERN = /^0x[a-fA-F0-9]{40}$/;

export function createGatewayChecks(): DiagnosticCheck<ZetaDoctorContext>[] {
  return [
    {
      id: 'gateway.preflight',
      title: 'Gateway config preflight',
      defaultSeverity: 'warning',
      run: (context) => {
        const config = context.configResult.config;
        if (!config) {
          return Promise.resolve({
            status: 'skip',
            messages: [
              {
                code: 'GATEWAY_SKIPPED',
                message: 'Gateway preflight requires a valid config file.',
                details: {
                  rootCauseLabel: 'gateway_check_skipped',
                  recommendedActions: ['Fix config validation before enabling gateway-specific checks.'],
                  confidence: 0.94,
                  promptReadyExplanation:
                    'Gateway preflight was skipped because the base ZetaChain config was not valid.'
                }
              }
            ]
          });
        }

        if (!config.gatewayAddress) {
          return Promise.resolve({
            status: 'warn',
            messages: [
              {
                code: 'GATEWAY_OPTIONAL_MISSING',
                message:
                  'No gatewayAddress was configured. Core preflight can still run, but gateway-specific validation is limited.',
                details: {
                  rootCauseLabel: 'gateway_address_missing',
                  recommendedActions: [
                    'Add gatewayAddress if your Universal App depends on Gateway-based deposits or calls.'
                  ],
                  confidence: 0.85,
                  promptReadyExplanation:
                    'Gateway checks are partial because no gateway address was supplied in config.'
                }
              }
            ]
          });
        }

        const validFormat = GATEWAY_ADDRESS_PATTERN.test(config.gatewayAddress);

        return Promise.resolve({
          status: validFormat ? 'pass' : 'fail',
          messages: [
            {
              code: validFormat ? 'GATEWAY_FORMAT_OK' : 'GATEWAY_FORMAT_INVALID',
              message: validFormat
                ? `Gateway address ${config.gatewayAddress} is syntactically valid.`
                : `Gateway address ${config.gatewayAddress} does not match the expected EVM-style format.`,
              details: {
                rootCauseLabel: validFormat
                  ? 'gateway_config_ready'
                  : 'gateway_address_invalid',
                recommendedActions: validFormat
                  ? [
                      'Extend this check in the grant version with chain-specific gateway metadata and ABI-aware validation.'
                    ]
                  : ['Replace gatewayAddress with a 0x-prefixed 40-hex contract address.'],
                confidence: 0.93,
                promptReadyExplanation: validFormat
                  ? 'The configured gateway address passed the PoC static validation step.'
                  : 'The configured gateway address failed the PoC static validation step.'
              }
            }
          ],
          metadata: {
            connectedChain: config.connectedChain
          }
        });
      }
    }
  ];
}
