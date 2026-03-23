import type { CctxLookupResult, DoctorExecutionResult } from '../types.js';

export function renderHumanOutput(result: DoctorExecutionResult): string {
  if (result.mode === 'cctx' && result.cctx) {
    return renderCctxOutput(result.cctx);
  }

  if (!result.aiReport) {
    return 'No report available.';
  }

  const { aiReport } = result;
  const lines = [
    `Zeta Dev Doctor (${aiReport.generatedAt})`,
    `Status: ${aiReport.status.toUpperCase()} | Score: ${aiReport.score}/100`,
    `Checks: ${aiReport.summary.total} | Pass: ${aiReport.summary.passed} | Warn: ${aiReport.summary.warned} | Fail: ${aiReport.summary.failed} | Skip: ${aiReport.summary.skipped}`,
    ''
  ];

  if (aiReport.target.network || aiReport.target.connectedChain) {
    lines.push(
      `Target: ${aiReport.target.network ?? 'unknown network'} -> ${aiReport.target.connectedChain ?? 'unknown connected chain'}`
    );
    lines.push('');
  }

  for (const finding of aiReport.findings) {
    lines.push(`[${finding.status.toUpperCase()}] ${finding.title}`);
    lines.push(`  Root cause: ${finding.rootCauseLabel}`);
    lines.push(`  ${finding.summary}`);
    if (finding.recommendedActions[0]) {
      lines.push(`  Next step: ${finding.recommendedActions[0]}`);
    }
  }

  if (aiReport.recommendedActions.length > 0) {
    lines.push('');
    lines.push('Priority actions:');
    for (const action of aiReport.recommendedActions.slice(0, 5)) {
      lines.push(`- ${action}`);
    }
  }

  return lines.join('\n');
}

function renderCctxOutput(result: CctxLookupResult): string {
  const lines = [
    `Zeta Dev Doctor CCTX Lookup`,
    `Hash: ${result.hash}`,
    `Mode: ${result.lookupMode}`,
    `Status: ${result.status}`,
    `Stage: ${result.stage}`,
    `Confidence: ${result.confidence}`,
    '',
    result.interpretation
  ];

  if (result.recommendedActions.length > 0) {
    lines.push('');
    lines.push('Next steps:');
    for (const action of result.recommendedActions) {
      lines.push(`- ${action}`);
    }
  }

  if (result.attemptedUrls && result.attemptedUrls.length > 0) {
    lines.push('');
    lines.push('Attempted endpoints:');
    for (const url of result.attemptedUrls) {
      lines.push(`- ${url}`);
    }
  }

  return lines.join('\n');
}
