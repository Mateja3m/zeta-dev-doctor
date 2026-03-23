import type { DiagnosticCheck } from '@idoa/dev-doctor-types';
import type { ZetaDoctorContext } from '../types.js';
import { compareNodeVersion, findCommand, findFirstAvailableCommand } from '../services/system.js';

const MINIMUM_NODE_VERSION = '20.0.0';

export function createEnvChecks(): DiagnosticCheck<ZetaDoctorContext>[] {
  return [
    {
      id: 'env.node',
      title: 'Node.js runtime',
      defaultSeverity: 'critical',
      run: () => {
        const current = process.versions.node;
        const compatible = compareNodeVersion(current, MINIMUM_NODE_VERSION) >= 0;

        return Promise.resolve({
          status: compatible ? 'pass' : 'fail',
          messages: [
            {
              code: compatible ? 'NODE_OK' : 'NODE_TOO_OLD',
              message: compatible
                ? `Node.js ${current} satisfies the minimum ${MINIMUM_NODE_VERSION} requirement.`
                : `Node.js ${current} is below the minimum supported version ${MINIMUM_NODE_VERSION}.`,
              details: {
                rootCauseLabel: compatible ? 'runtime_ready' : 'node_version_mismatch',
                recommendedActions: compatible
                  ? []
                  : ['Upgrade Node.js to version 20 or newer before running ZetaChain workflows.'],
                confidence: 0.99,
                promptReadyExplanation: compatible
                  ? 'The Node.js runtime is compatible with this ZetaChain diagnostics PoC.'
                  : 'The local Node.js runtime is too old for the PoC and likely for adjacent ZetaChain tooling.'
              }
            }
          ],
          metadata: {
            currentVersion: current,
            minimumVersion: MINIMUM_NODE_VERSION
          }
        });
      }
    },
    {
      id: 'env.package-manager',
      title: 'Package manager availability',
      defaultSeverity: 'error',
      run: () => {
        const npm = findCommand('npm');
        const pnpm = findCommand('pnpm');
        const available = [npm, pnpm].filter((probe) => probe.found);

        return Promise.resolve({
          status: available.length > 0 ? 'pass' : 'fail',
          messages: [
            {
              code: available.length > 0 ? 'PKG_OK' : 'PKG_MISSING',
              message:
                available.length > 0
                  ? `Available package managers: ${available.map((probe) => probe.name).join(', ')}.`
                  : 'Neither npm nor pnpm was found in PATH.',
              details: {
                rootCauseLabel:
                  available.length > 0 ? 'package_manager_ready' : 'package_manager_missing',
                recommendedActions:
                  available.length > 0
                    ? []
                    : ['Install npm or pnpm to manage Universal App and CLI dependencies.'],
                confidence: 0.96,
                promptReadyExplanation:
                  available.length > 0
                    ? 'At least one supported package manager is available for local ZetaChain development.'
                    : 'Package management tooling is missing, which blocks dependency installation and project bootstrap.'
              }
            }
          ],
          metadata: {
            npmPath: npm.path,
            pnpmPath: pnpm.path
          }
        });
      }
    },
    {
      id: 'env.zetachain-cli',
      title: 'ZetaChain CLI presence',
      defaultSeverity: 'warning',
      run: () => {
        const cli = findFirstAvailableCommand(['zetacored', 'zetaclientd', 'zetachain']);

        return Promise.resolve({
          status: cli ? 'pass' : 'warn',
          messages: [
            {
              code: cli ? 'ZETA_CLI_FOUND' : 'ZETA_CLI_OPTIONAL_MISSING',
              message: cli
                ? `Detected ZetaChain-related CLI binary: ${cli.name}.`
                : 'No ZetaChain CLI binary was detected. This is optional for the PoC, but limits local readiness checks.',
              details: {
                rootCauseLabel: cli ? 'zetachain_cli_ready' : 'zetachain_cli_not_detected',
                recommendedActions: cli
                  ? []
                  : [
                      'Install the ZetaChain CLI or daemon binary used by your workflow if you rely on local chain tooling.',
                      'Keep using RPC/API-only mode if your current Universal App workflow does not require the CLI.'
                    ],
                confidence: 0.78,
                promptReadyExplanation: cli
                  ? 'A ZetaChain CLI binary is available locally.'
                  : 'The environment can still run API-driven checks, but local ZetaChain CLI readiness is incomplete.'
              }
            }
          ],
          metadata: {
            detectedBinary: cli?.name,
            detectedPath: cli?.path
          }
        });
      }
    }
  ];
}
