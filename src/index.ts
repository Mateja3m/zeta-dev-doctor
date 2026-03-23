export { runDoctor, parseDoctorArgs } from './commands/doctor.js';
export { executeDoctorCommand } from './commands/run.js';
export { loadConfig, DEFAULT_CONFIG_FILES } from './config/load.js';
export { zetaDoctorConfigSchema } from './config/schema.js';
export { createAiDiagnosticReport, aiDiagnosticReportSchema } from './reporters/ai.js';
export { lookupCctx } from './services/cctx.js';
export type {
  AiDiagnosticReport,
  CctxLookupResult,
  ConfigLoadResult,
  DoctorCliOptions,
  DoctorExecutionResult,
  ZetaDoctorContext
} from './types.js';
