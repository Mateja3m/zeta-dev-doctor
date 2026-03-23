import { runAdapterCli } from '@idoa/dev-doctor-cli-kit';
import type { ChainAdapter, DiagnosticCheck, PipelineReport } from '@idoa/dev-doctor-types';
import type { ZetaDoctorContext } from '../types.js';

export function createZetaAdapter(
  checks: DiagnosticCheck<ZetaDoctorContext>[],
  context: ZetaDoctorContext
): ChainAdapter<ZetaDoctorContext> {
  return {
    chainName: 'zetachain',
    createContext: () => Promise.resolve(context),
    checks
  };
}

export async function runZetaChecks(
  checks: DiagnosticCheck<ZetaDoctorContext>[],
  context: ZetaDoctorContext,
  format: 'json' | 'terminal'
): Promise<{ report: PipelineReport; output: string }> {
  // cli-kit currently exposes a non-generic adapter signature, so narrow here at the boundary.
  return runAdapterCli(createZetaAdapter(checks, context) as unknown as ChainAdapter, {
    format
  });
}
