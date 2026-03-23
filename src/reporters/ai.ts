import { z } from 'zod';
import type { CheckMessage, CheckResult, PipelineReport } from '@idoa/dev-doctor-types';
import type { AiDiagnosticReport, AiFinding, AiReportStatus, ZetaDoctorContext } from '../types.js';

export const aiDiagnosticReportSchema = z.object({
  schemaVersion: z.literal('1.0.0'),
  generatedAt: z.string(),
  tool: z.object({
    name: z.literal('zeta-doctor'),
    packageName: z.literal('@idoa/dev-doctor-zeta'),
    chain: z.literal('zetachain')
  }),
  target: z.object({
    network: z.string().optional(),
    connectedChain: z.string().optional(),
    configPath: z.string().optional(),
    cwd: z.string()
  }),
  status: z.enum(['healthy', 'degraded', 'blocked']),
  score: z.number().int().min(0).max(100),
  summary: z.object({
    total: z.number().int(),
    passed: z.number().int(),
    warned: z.number().int(),
    failed: z.number().int(),
    skipped: z.number().int(),
    highestSeverity: z.enum(['info', 'warning', 'error', 'critical'])
  }),
  findings: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      status: z.enum(['pass', 'warn', 'fail', 'skip']),
      severity: z.enum(['info', 'warning', 'error', 'critical']),
      rootCauseLabel: z.string(),
      confidence: z.number().min(0).max(1),
      summary: z.string(),
      recommendedActions: z.array(z.string()),
      promptReadyExplanation: z.string(),
      evidence: z.array(z.string()),
      metadata: z.record(z.unknown()).optional()
    })
  ),
  recommendedActions: z.array(z.string()),
  promptReadyExplanation: z.string()
});

export function createAiDiagnosticReport(
  report: PipelineReport,
  context: ZetaDoctorContext
): AiDiagnosticReport {
  const findings = report.results.map((result) => toFinding(result));
  const score = computeScore(report);
  const status = deriveStatus(report);
  const recommendedActions = unique(
    findings.flatMap((finding) => finding.recommendedActions).filter((value) => value.length > 0)
  );

  const aiReport: AiDiagnosticReport = {
    schemaVersion: '1.0.0',
    generatedAt: report.finishedAt,
    tool: {
      name: 'zeta-doctor',
      packageName: '@idoa/dev-doctor-zeta',
      chain: 'zetachain'
    },
    target: {
      network: context.configResult.config?.network,
      connectedChain: context.configResult.config?.connectedChain,
      configPath: context.configResult.path,
      cwd: context.cwd
    },
    status,
    score,
    summary: report.summary,
    findings,
    recommendedActions,
    promptReadyExplanation: buildPromptReadyExplanation(status, score, report, findings)
  };

  return aiDiagnosticReportSchema.parse(aiReport);
}

function toFinding(result: CheckResult): AiFinding {
  const details: Record<string, unknown> = result.messages[0]?.details ?? {};
  const recommendationList = coerceStringArray(details.recommendedActions);
  const evidence = result.messages.map((message) => `${message.code}: ${message.message}`);

  return {
    id: result.id,
    title: result.title,
    status: result.status,
    severity: result.severity,
    rootCauseLabel: takeString(details.rootCauseLabel) ?? deriveRootCauseLabel(result.messages),
    confidence: coerceConfidence(details.confidence),
    summary: result.messages[0]?.message ?? result.title,
    recommendedActions: recommendationList,
    promptReadyExplanation:
      takeString(details.promptReadyExplanation) ??
      `${result.title} completed with status ${result.status}.`,
    evidence,
    metadata: result.metadata
  };
}

function deriveStatus(report: PipelineReport): AiReportStatus {
  if (report.summary.failed > 0) {
    return 'blocked';
  }

  if (report.summary.warned > 0) {
    return 'degraded';
  }

  return 'healthy';
}

function computeScore(report: PipelineReport): number {
  let score = 100;

  for (const result of report.results) {
    if (result.status === 'fail') {
      score -= result.severity === 'critical' ? 30 : 18;
    } else if (result.status === 'warn') {
      score -= 8;
    } else if (result.status === 'skip') {
      score -= 3;
    }
  }

  return Math.max(0, score);
}

function buildPromptReadyExplanation(
  status: AiReportStatus,
  score: number,
  report: PipelineReport,
  findings: AiFinding[]
): string {
  const blockingFindings = findings
    .filter((finding) => finding.status === 'fail' || finding.status === 'warn')
    .slice(0, 3)
    .map((finding) => `${finding.id}=${finding.rootCauseLabel}`)
    .join(', ');

  return `ZetaChain Universal App preflight finished with status ${status} and score ${score}/100. Summary: ${report.summary.passed} pass, ${report.summary.warned} warn, ${report.summary.failed} fail, ${report.summary.skipped} skip. Primary diagnostic labels: ${blockingFindings || 'none'}.`;
}

function deriveRootCauseLabel(messages: CheckMessage[]): string {
  return messages[0]?.code.toLowerCase() ?? 'unknown';
}

function takeString(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

function coerceStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
}

function coerceConfidence(value: unknown): number {
  return typeof value === 'number' && value >= 0 && value <= 1 ? value : 0.7;
}

function unique(values: string[]): string[] {
  return [...new Set(values)];
}
