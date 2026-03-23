import { toError } from '@idoa/dev-doctor-utils';

export interface EndpointProbeResult {
  ok: boolean;
  statusCode?: number;
  latencyMs: number;
  error?: string;
}

export async function probeHttpEndpoint(
  url: string,
  timeoutMs: number,
  init: RequestInit = {}
): Promise<EndpointProbeResult> {
  const controller = new AbortController();
  const startedAt = Date.now();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...init,
      signal: controller.signal
    });

    return {
      ok: response.ok,
      statusCode: response.status,
      latencyMs: Date.now() - startedAt
    };
  } catch (error) {
    const message = toError(error).message;

    return {
      ok: false,
      latencyMs: Date.now() - startedAt,
      error: message
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function probeJsonRpcEndpoint(
  url: string,
  timeoutMs: number
): Promise<EndpointProbeResult> {
  return probeHttpEndpoint(url, timeoutMs, {
    method: 'POST',
    headers: {
      'content-type': 'application/json'
    },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 'zeta-doctor',
      method: 'eth_chainId',
      params: []
    })
  });
}
