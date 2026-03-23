import { createJsonReport, createTerminalReport } from '@idoa/dev-doctor-reporter';
import type { DoctorExecutionResult, OutputFormat } from '../types.js';
import { renderHumanOutput } from './human.js';

export function renderOutput(result: DoctorExecutionResult, format: OutputFormat): string {
  if (format === 'json') {
    if (result.mode === 'pipeline' && result.pipelineReport) {
      return JSON.stringify(
        {
          aiReport: result.aiReport,
          pipelineReport: result.pipelineReport,
          sharedJsonReport: createJsonReport(result.pipelineReport)
        },
        null,
        2
      );
    }

    return JSON.stringify(result.cctx, null, 2);
  }

  if (result.mode === 'pipeline' && result.pipelineReport) {
    const sharedSummary = summarizeSharedReport(createTerminalReport(result.pipelineReport));
    return `${renderHumanOutput(result)}\n\nShared pipeline snapshot:\n${sharedSummary}`;
  }

  return renderHumanOutput(result);
}

function summarizeSharedReport(report: string): string {
  return report.split('\n').slice(0, 6).join('\n');
}
