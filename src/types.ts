import type { DiagnosticContext, PipelineReport, Severity } from '@idoa/dev-doctor-types';
import type { ZetaDoctorConfig } from './config/schema.js';

export type OutputFormat = 'human' | 'json';

export type DoctorCommand = 'doctor' | 'env' | 'preflight' | 'json' | 'cctx';

export interface ConfigLoadResult {
  found: boolean;
  source: 'explicit' | 'default-path' | 'missing';
  path?: string;
  config?: ZetaDoctorConfig;
  raw?: unknown;
  errors: string[];
}

export interface ZetaDoctorContext extends DiagnosticContext {
  cwd: string;
  env: NodeJS.ProcessEnv;
  configResult: ConfigLoadResult;
  requestedHash?: string;
}

export interface DoctorCliOptions {
  format: OutputFormat;
  configPath?: string;
  txHash?: string;
}

export type AiReportStatus = 'healthy' | 'degraded' | 'blocked';

export interface AiFinding {
  id: string;
  title: string;
  status: 'pass' | 'warn' | 'fail' | 'skip';
  severity: Severity;
  rootCauseLabel: string;
  confidence: number;
  summary: string;
  recommendedActions: string[];
  promptReadyExplanation: string;
  evidence: string[];
  metadata?: Record<string, unknown>;
}

export interface AiDiagnosticReport {
  schemaVersion: '1.0.0';
  generatedAt: string;
  tool: {
    name: 'zeta-doctor';
    packageName: '@idoa/dev-doctor-zeta';
    chain: 'zetachain';
  };
  target: {
    network?: string;
    connectedChain?: string;
    configPath?: string;
    cwd: string;
  };
  status: AiReportStatus;
  score: number;
  summary: PipelineReport['summary'];
  findings: AiFinding[];
  recommendedActions: string[];
  promptReadyExplanation: string;
}

export interface CctxLookupResult {
  hash: string;
  lookupMode: 'live' | 'placeholder';
  status: 'found' | 'not_found' | 'unavailable';
  stage: string;
  confidence: number;
  interpretation: string;
  recommendedActions: string[];
  promptReadyExplanation: string;
  raw?: unknown;
  attemptedUrls?: string[];
}

export interface DoctorExecutionResult {
  mode: 'pipeline' | 'cctx';
  pipelineReport?: PipelineReport;
  aiReport?: AiDiagnosticReport;
  cctx?: CctxLookupResult;
  sharedOutput?: string;
}
