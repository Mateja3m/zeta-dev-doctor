import { z } from 'zod';

const gatewayAddressSchema = z
  .string()
  .regex(/^0x[a-fA-F0-9]{40}$/, 'Expected a 0x-prefixed 40-hex gateway address');

export const zetaDoctorConfigSchema = z.object({
  network: z.enum(['athens3', 'mainnet', 'localnet']),
  zetaRpcUrl: z.string().url(),
  zetaApiUrl: z.string().url(),
  connectedChain: z.string().min(2, 'connectedChain must identify the connected external chain'),
  explorerBaseUrl: z.string().url(),
  gatewayAddress: gatewayAddressSchema.optional(),
  requestTimeoutMs: z.number().int().positive().max(30000).default(5000)
});

export type ZetaDoctorConfig = z.infer<typeof zetaDoctorConfigSchema>;

export function formatSchemaErrors(error: z.ZodError): string[] {
  return error.issues.map((issue) => {
    const path = issue.path.length > 0 ? issue.path.join('.') : 'config';
    return `${path}: ${issue.message}`;
  });
}
