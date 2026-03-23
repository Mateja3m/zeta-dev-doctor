import type { DiagnosticCheck } from '@idoa/dev-doctor-types';
import type { ZetaDoctorContext } from '../types.js';

export function createConfigChecks(): DiagnosticCheck<ZetaDoctorContext>[] {
  return [
    {
      id: 'config.file',
      title: 'Config file discovery',
      defaultSeverity: 'critical',
      run: (context) => {
        const found = context.configResult.found;

        return Promise.resolve({
          status: found ? 'pass' : 'fail',
          messages: [
            {
              code: found ? 'CONFIG_FOUND' : 'CONFIG_MISSING',
              message: found
                ? `Loaded config from ${context.configResult.path ?? 'default resolution'}.`
                : context.configResult.errors[0] ?? 'Zeta doctor config file was not found.',
              details: {
                rootCauseLabel: found ? 'config_present' : 'config_missing',
                recommendedActions: found
                  ? []
                  : ['Create zeta-doctor.config.json using the example file in this repository.'],
                confidence: 0.99,
                promptReadyExplanation: found
                  ? 'A config file was discovered for this ZetaChain diagnostics run.'
                  : 'The diagnostics run cannot validate network-specific settings because no config file was found.'
              }
            }
          ],
          metadata: {
            source: context.configResult.source,
            path: context.configResult.path
          }
        });
      }
    },
    {
      id: 'config.schema',
      title: 'Config schema validation',
      defaultSeverity: 'critical',
      run: (context) => {
        const valid = Boolean(context.configResult.config);

        return Promise.resolve({
          status: valid ? 'pass' : context.configResult.found ? 'fail' : 'skip',
          messages: valid
            ? [
                {
                  code: 'CONFIG_VALID',
                  message: 'Config matches the zeta-doctor.config.json schema.',
                  details: {
                    rootCauseLabel: 'config_valid',
                    recommendedActions: [],
                    confidence: 0.98,
                    promptReadyExplanation:
                      'The config file provides the minimum fields required for the PoC checks.'
                  }
                }
              ]
            : [
                {
                  code: context.configResult.found ? 'CONFIG_INVALID' : 'CONFIG_NOT_AVAILABLE',
                  message:
                    context.configResult.errors.join('; ') ||
                    'Config validation could not run because no config was loaded.',
                  details: {
                    rootCauseLabel: context.configResult.found
                      ? 'config_validation_failed'
                      : 'config_missing',
                    recommendedActions: context.configResult.found
                      ? [
                          'Fix the reported schema errors in zeta-doctor.config.json.',
                          'Re-run `zeta-doctor doctor preflight` after correcting the config.'
                        ]
                      : ['Create a config file before relying on network-specific diagnostics.'],
                    confidence: 0.97,
                    promptReadyExplanation: context.configResult.found
                      ? 'The config file exists but does not satisfy the expected ZetaChain schema.'
                      : 'Schema validation was skipped because no config file was available.'
                  }
                }
              ],
          metadata: {
            errors: context.configResult.errors
          }
        });
      }
    }
  ];
}
