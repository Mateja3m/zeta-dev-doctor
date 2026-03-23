import type { DiagnosticCheck } from '@idoa/dev-doctor-types';
import type { ZetaDoctorContext } from '../types.js';
import { createConfigChecks } from './config.js';
import { createEndpointChecks } from './endpoints.js';
import { createEnvChecks } from './env.js';
import { createGatewayChecks } from './gateway.js';

export const ZETA_CHECKS = {
  env: createEnvChecks,
  config: createConfigChecks,
  endpoints: createEndpointChecks,
  gateway: createGatewayChecks
} as const;

export function envChecks(): DiagnosticCheck<ZetaDoctorContext>[] {
  return createEnvChecks();
}

export function preflightChecks(): DiagnosticCheck<ZetaDoctorContext>[] {
  return [
    ...createEnvChecks(),
    ...createConfigChecks(),
    ...createEndpointChecks(),
    ...createGatewayChecks()
  ];
}
