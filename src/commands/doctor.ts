import type { DoctorCliOptions, DoctorCommand, OutputFormat } from '../types.js';
import { renderOutput } from '../reporters/index.js';
import { executeDoctorCommand } from './run.js';

const SUBCOMMANDS = new Set<DoctorCommand>(['doctor', 'env', 'preflight', 'json', 'cctx']);

export async function runDoctor(argv: string[]): Promise<number> {
  const { command, options } = parseDoctorArgs(argv);
  const result = await executeDoctorCommand(command, options);
  process.stdout.write(`${renderOutput(result, options.format)}\n`);

  if (result.mode === 'cctx') {
    return result.cctx?.status === 'found' ? 0 : 1;
  }

  return result.aiReport?.status === 'blocked' ? 1 : 0;
}

export function parseDoctorArgs(argv: string[]): { command: DoctorCommand; options: DoctorCliOptions } {
  const subcommand = argv[0];
  const command: DoctorCommand = !subcommand ? 'doctor' : normalizeCommand(subcommand);
  const options: DoctorCliOptions = {
    format: command === 'json' ? 'json' : 'human'
  };

  for (let index = 1; index < argv.length; index += 1) {
    const part = argv[index];

    if (part === '--json') {
      options.format = 'json';
      continue;
    }

    if (part === '--config') {
      const value = argv[index + 1];
      if (!value) {
        throw new Error('Missing value for --config');
      }
      options.configPath = value;
      index += 1;
      continue;
    }

    if (part === '--hash') {
      const value = argv[index + 1];
      if (!value) {
        throw new Error('Missing value for --hash');
      }
      options.txHash = value;
      index += 1;
      continue;
    }

    throw new Error(`Unknown argument: ${part}`);
  }

  return {
    command,
    options: {
      ...options,
      format: normalizeFormat(options.format, command)
    }
  };
}

function normalizeCommand(subcommand: string): DoctorCommand {
  if (!SUBCOMMANDS.has(subcommand as DoctorCommand)) {
    throw new Error(
      'Usage: zeta-doctor doctor [env|preflight|json|cctx --hash <txHash>] [--json] [--config <path>]'
    );
  }

  return subcommand as DoctorCommand;
}

function normalizeFormat(format: OutputFormat, command: DoctorCommand): OutputFormat {
  return command === 'json' ? 'json' : format;
}
