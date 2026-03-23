import type { ZetaDoctorContext } from '../types.js';
import type { CctxLookupResult } from '../types.js';
import { probeHttpEndpoint } from './endpoints.js';

const HASH_PATTERN = /^0x[a-fA-F0-9]{64}$/;

export async function lookupCctx(
  hash: string,
  context: ZetaDoctorContext
): Promise<CctxLookupResult> {
  if (!HASH_PATTERN.test(hash)) {
    return {
      hash,
      lookupMode: 'placeholder',
      status: 'unavailable',
      stage: 'invalid_hash',
      confidence: 0.98,
      interpretation: 'The supplied transaction hash is not a 0x-prefixed 32-byte hex value.',
      recommendedActions: [
        'Re-run with the source transaction hash emitted by the Universal App workflow.',
        'Avoid explorer URLs or short hashes. Pass the raw transaction hash string.'
      ],
      promptReadyExplanation:
        'CCTX lookup did not start because the input hash format is invalid for a ZetaChain-linked transaction lookup.'
    };
  }

  const config = context.configResult.config;
  if (!config) {
    return {
      hash,
      lookupMode: 'placeholder',
      status: 'unavailable',
      stage: 'missing_api_configuration',
      confidence: 0.9,
      interpretation:
        'Live CCTX lookup is not available because the ZetaChain API base URL is not configured or failed validation.',
      recommendedActions: [
        'Add a valid zetaApiUrl to zeta-doctor.config.json.',
        'Run `zeta-doctor doctor preflight` first to validate endpoint reachability.'
      ],
      promptReadyExplanation:
        'The PoC has a CCTX tracker service boundary, but it cannot perform a live lookup without a valid ZetaChain API endpoint.'
    };
  }

  const baseUrl = config.zetaApiUrl.replace(/\/$/, '');
  const attemptedUrls = [
    `${baseUrl}/zeta-chain/crosschain/cctx/${hash}`,
    `${baseUrl}/crosschain/cctx/${hash}`,
    `${baseUrl}/cctx/${hash}`
  ];

  for (const url of attemptedUrls) {
    const response = await fetchJson(url, config.requestTimeoutMs);
    if (!response.ok) {
      continue;
    }

    return interpretLivePayload(hash, response.payload, attemptedUrls);
  }

  return {
    hash,
    lookupMode: 'placeholder',
    status: 'unavailable',
    stage: 'lookup_unavailable',
    confidence: 0.38,
    interpretation:
      'The tracker service boundary is in place, but no compatible CCTX endpoint responded to the PoC lookup strategy.',
    recommendedActions: [
      'Verify that zetaApiUrl points to a ZetaChain API instance that exposes CCTX tracking endpoints.',
      'Extend src/services/cctx.ts with the specific explorer or indexer endpoint used by your stack.',
      'Use the attempted URLs in this output to align the future grant version with the chosen tracker backend.'
    ],
    promptReadyExplanation:
      'The CCTX lookup flow is wired for extension, but the current PoC could not match a live endpoint response. Treat this as an integration gap rather than a transaction-state conclusion.',
    attemptedUrls
  };
}

async function fetchJson(
  url: string,
  timeoutMs: number
): Promise<{ ok: boolean; payload?: unknown }> {
  const probe = await probeHttpEndpoint(url, timeoutMs, {
    headers: {
      accept: 'application/json'
    }
  });

  if (!probe.ok) {
    return { ok: false };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      headers: {
        accept: 'application/json'
      },
      signal: controller.signal
    });

    return {
      ok: response.ok,
      payload: await response.json()
    };
  } catch {
    return { ok: false };
  } finally {
    clearTimeout(timeout);
  }
}

function interpretLivePayload(
  hash: string,
  payload: unknown,
  attemptedUrls: string[]
): CctxLookupResult {
  const stage = deriveStage(payload);
  const status = stage === 'not_found' ? 'not_found' : 'found';
  const interpretation =
    status === 'found'
      ? `A live CCTX payload was returned. Current interpreted stage: ${stage}.`
      : 'The endpoint responded, but the payload did not contain a recognizable CCTX record.';

  return {
    hash,
    lookupMode: 'live',
    status,
    stage,
    confidence: status === 'found' ? 0.72 : 0.45,
    interpretation,
    recommendedActions:
      status === 'found'
        ? [
            'Compare the interpreted stage with the corresponding source-chain and destination-chain events.',
            'If the stage is unexpected, add chain-specific payload parsing in src/services/cctx.ts for your explorer or indexer.'
          ]
        : [
            'Confirm the hash belongs to a cross-chain flow that should produce a CCTX record.',
            'Add a tracker-specific response parser if your API uses a different payload shape.'
          ],
    promptReadyExplanation:
      status === 'found'
        ? `A live CCTX response was retrieved for ${hash}. The PoC interpretation stage is ${stage}, and deeper field-level parsing can be added later without changing the CLI contract.`
        : `A live endpoint responded for ${hash}, but the PoC could not confidently identify a CCTX object in the payload.`,
    raw: payload,
    attemptedUrls
  };
}

function deriveStage(payload: unknown): string {
  if (!payload || typeof payload !== 'object') {
    return 'not_found';
  }

  const candidate = payload as Record<string, unknown>;
  const directStatus = takeString(candidate.status) ?? takeString(candidate.cctx_status);
  if (directStatus) {
    return normalizeStage(directStatus);
  }

  const cctx = asRecord(candidate.CrossChainTx) ?? asRecord(candidate.cctx) ?? asRecord(candidate.CCTX);
  if (cctx) {
    const nestedStatus =
      takeString(cctx.status) ??
      takeString(cctx.cctx_status) ??
      takeString(asRecord(cctx.CctxStatus)?.status);

    if (nestedStatus) {
      return normalizeStage(nestedStatus);
    }
  }

  return 'observed';
}

function normalizeStage(stage: string): string {
  return stage.trim().toLowerCase().replace(/\s+/g, '_');
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : undefined;
}

function takeString(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}
