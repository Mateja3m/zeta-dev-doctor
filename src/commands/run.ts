import type { DiagnosticCheck } from '@idoa/dev-doctor-types';
import { runZetaChecks } from '../adapters/idoa.js';
import { envChecks, preflightChecks } from '../checks/index.js';
import { loadConfig } from '../config/load.js';
import { createAiDiagnosticReport } from '../reporters/ai.js';
import { lookupCctx } from '../services/cctx.js';
import type {
  DoctorCliOptions,
  DoctorCommand,
  DoctorExecutionResult,
  ZetaDoctorContext
} from '../types.js';

export async function executeDoctorCommand(
  command: DoctorCommand,
  options: DoctorCliOptions
): Promise<DoctorExecutionResult> {
  const context = createContext(process.cwd(), options);

  if (command === 'cctx') {
    if (!options.txHash) {
      throw new Error('Usage: zeta-doctor doctor cctx --hash <txHash> [--json] [--config <path>]');
    }

    return {
      mode: 'cctx',
      cctx: await lookupCctx(options.txHash, context)
    };
  }

  const checks = selectChecks(command);
  const { report: pipelineReport, output } = await runZetaChecks(
    checks,
    context,
    options.format === 'json' ? 'json' : 'terminal'
  );
  const aiReport = createAiDiagnosticReport(pipelineReport, context);

  return {
    mode: 'pipeline',
    pipelineReport,
    aiReport,
    sharedOutput: output
  };
}

function createContext(cwd: string, options: DoctorCliOptions): ZetaDoctorContext {
  return {
    cwd,
    env: process.env,
    configResult: loadConfig(cwd, options.configPath),
    requestedHash: options.txHash
  };
}

function selectChecks(command: Exclude<DoctorCommand, 'cctx'>): DiagnosticCheck<ZetaDoctorContext>[] {
  switch (command) {
    case 'env':
      return envChecks();
    case 'preflight':
    case 'doctor':
    case 'json':
      return preflightChecks();
    default:
      return preflightChecks();
  }
}
