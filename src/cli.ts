#!/usr/bin/env node
import { toError } from '@idoa/dev-doctor-utils';
import { runDoctor } from './commands/doctor.js';

async function main(): Promise<void> {
  const [, , group, ...rest] = process.argv;

  if (group !== 'doctor') {
    process.stderr.write(
      'Usage: zeta-doctor doctor [env|preflight|json|cctx --hash <txHash>] [--json] [--config <path>]\n'
    );
    process.exitCode = 1;
    return;
  }

  try {
    process.exitCode = await runDoctor(rest);
  } catch (error) {
    process.stderr.write(`${toError(error).message}\n`);
    process.exitCode = 1;
  }
}

void main();
