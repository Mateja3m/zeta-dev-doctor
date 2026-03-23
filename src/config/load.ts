import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { ConfigLoadResult } from '../types.js';
import { formatSchemaErrors, zetaDoctorConfigSchema } from './schema.js';

export const DEFAULT_CONFIG_FILES = ['zeta-doctor.config.json', '.zeta-doctor.json'] as const;

export function loadConfig(cwd: string, explicitPath?: string): ConfigLoadResult {
  if (explicitPath) {
    return fromFile(resolve(cwd, explicitPath), 'explicit');
  }

  for (const filename of DEFAULT_CONFIG_FILES) {
    const path = resolve(cwd, filename);
    if (existsSync(path)) {
      return fromFile(path, 'default-path');
    }
  }

  return {
    found: false,
    source: 'missing',
    errors: [
      `No config file found. Create ${DEFAULT_CONFIG_FILES[0]} with ZetaChain RPC/API settings.`
    ]
  };
}

function fromFile(path: string, source: 'explicit' | 'default-path'): ConfigLoadResult {
  if (!existsSync(path)) {
    return {
      found: false,
      source,
      path,
      errors: [`Config file not found at ${path}`]
    };
  }

  try {
    const content = readFileSync(path, 'utf8');
    const raw = JSON.parse(content) as unknown;
    const parsed = zetaDoctorConfigSchema.safeParse(raw);

    if (!parsed.success) {
      return {
        found: true,
        source,
        path,
        raw,
        errors: formatSchemaErrors(parsed.error)
      };
    }

    return {
      found: true,
      source,
      path,
      raw,
      config: parsed.data,
      errors: []
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown config error';

    return {
      found: true,
      source,
      path,
      errors: [`Unable to parse JSON config: ${message}`]
    };
  }
}
