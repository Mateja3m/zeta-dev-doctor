import { spawnSync } from 'node:child_process';

export interface CommandProbe {
  name: string;
  found: boolean;
  path?: string;
}

export function compareNodeVersion(current: string, minimum: string): number {
  const currentParts = current.split('.').map((value) => Number.parseInt(value, 10));
  const minimumParts = minimum.split('.').map((value) => Number.parseInt(value, 10));
  const length = Math.max(currentParts.length, minimumParts.length);

  for (let index = 0; index < length; index += 1) {
    const currentValue = currentParts[index] ?? 0;
    const minimumValue = minimumParts[index] ?? 0;

    if (currentValue > minimumValue) {
      return 1;
    }

    if (currentValue < minimumValue) {
      return -1;
    }
  }

  return 0;
}

export function findCommand(name: string): CommandProbe {
  const result = spawnSync('which', [name], {
    stdio: 'pipe',
    encoding: 'utf8'
  });

  if (result.status === 0) {
    return {
      name,
      found: true,
      path: result.stdout.trim()
    };
  }

  return {
    name,
    found: false
  };
}

export function findFirstAvailableCommand(names: string[]): CommandProbe | undefined {
  return names.map(findCommand).find((probe) => probe.found);
}
