/**
 * Client-side security, input sanitization, upload validation, timeout, and rate-limiting helpers.
 * Note: For live multi-user production, matching checks must also be enforced on the backend server.
 */

const rateBucketMap = new Map<string, number[]>();
const duplicateLockMap = new Map<string, number>();

export function sanitizeText(raw: string, maxLength = 500): string {
  if (!raw) return '';
  // Remove control characters, null bytes, and angle-bracket tags
  let cleaned = '';
  for (let i = 0; i < raw.length; i += 1) {
    const code = raw.charCodeAt(i);
    if ((code >= 32 && code !== 127) || code === 9 || code === 10) {
      cleaned += raw[i];
    }
  }
  return cleaned.replace(/<[^>]*>/g, '').trim().slice(0, maxLength);
}

export function sanitizeUrl(raw: string): string | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return undefined;
    }
    return parsed.toString();
  } catch {
    return undefined;
  }
}

export function validateUploadFile(
  file: File,
  allowedExtPattern: RegExp,
  maxBytes: number
): { ok: true } | { ok: false; error: string } {
  const name = file.name.trim();
  if (!name || name.includes('..') || /[/\\]/.test(name)) {
    return { ok: false, error: 'Invalid filename detected.' };
  }
  if (!allowedExtPattern.test(name)) {
    return { ok: false, error: 'Unsupported file format. Please upload PDF, DOC, DOCX, or TXT.' };
  }
  if (/\.(exe|bat|cmd|sh|js|vbs|ps1|php|html|svg)\./i.test(name)) {
    return { ok: false, error: 'Suspicious double file extension blocked for safety.' };
  }
  if (file.size <= 0) {
    return { ok: false, error: 'Uploaded file appears to be empty (0 bytes).' };
  }
  if (file.size > maxBytes) {
    const mb = (file.size / (1024 * 1024)).toFixed(1);
    const limitMb = Math.round(maxBytes / (1024 * 1024));
    return { ok: false, error: `File is too large (${mb} MB). Max size allowed is ${limitMb} MB.` };
  }
  return { ok: true };
}

export function checkRateLimit(
  actionKey: string,
  maxAttempts: number,
  windowMs: number
): { allowed: true } | { allowed: false; retryAfterSec: number } {
  const now = Date.now();
  const prev = (rateBucketMap.get(actionKey) || []).filter((ts) => now - ts < windowMs);
  if (prev.length >= maxAttempts) {
    const oldest = prev[0];
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    rateBucketMap.set(actionKey, prev);
    return { allowed: false, retryAfterSec };
  }
  prev.push(now);
  rateBucketMap.set(actionKey, prev);
  return { allowed: true };
}

export function resetRateLimit(actionKey: string): void {
  rateBucketMap.delete(actionKey);
}

export function preventDuplicateSubmit(actionKey: string, cooldownMs = 2000): boolean {
  const now = Date.now();
  const lastTs = duplicateLockMap.get(actionKey) || 0;
  if (now - lastTs < cooldownMs) {
    return false;
  }
  duplicateLockMap.set(actionKey, now);
  return true;
}

export async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs = 8000
): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
    });
  } finally {
    window.clearTimeout(timer);
  }
}

export function generateIdempotencyKey(prefix = 'rsg'): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`;
}

export type CircuitState = 'CLOSED' | 'OPEN' | 'HALF_OPEN';

const circuitTracker = {
  state: 'CLOSED' as CircuitState,
  consecutiveFailures: 0,
  openedAt: 0,
  failureThreshold: 3,
  cooldownMs: 30_000,
};

export function getWebhookCircuitStatus(): {
  state: CircuitState;
  consecutiveFailures: number;
  cooldownRemainingSec: number;
} {
  const now = Date.now();
  if (circuitTracker.state === 'OPEN') {
    const elapsed = now - circuitTracker.openedAt;
    if (elapsed >= circuitTracker.cooldownMs) {
      circuitTracker.state = 'HALF_OPEN';
    } else {
      return {
        state: 'OPEN',
        consecutiveFailures: circuitTracker.consecutiveFailures,
        cooldownRemainingSec: Math.ceil((circuitTracker.cooldownMs - elapsed) / 1000),
      };
    }
  }
  return {
    state: circuitTracker.state,
    consecutiveFailures: circuitTracker.consecutiveFailures,
    cooldownRemainingSec: 0,
  };
}

function recordCircuitSuccess() {
  circuitTracker.state = 'CLOSED';
  circuitTracker.consecutiveFailures = 0;
  circuitTracker.openedAt = 0;
}

function recordCircuitFailure() {
  circuitTracker.consecutiveFailures += 1;
  if (
    circuitTracker.state === 'HALF_OPEN' ||
    circuitTracker.consecutiveFailures >= circuitTracker.failureThreshold
  ) {
    circuitTracker.state = 'OPEN';
    circuitTracker.openedAt = Date.now();
  }
}

function sleepMs(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export async function resilientPostWithBackoff(opts: {
  url: string;
  body: Record<string, unknown>;
  idempotencyKey?: string;
  timeoutMs?: number;
  maxRetries?: number;
}): Promise<{ ok: true; status: number } | { ok: false; error: string; attempts: number }> {
  const key = opts.idempotencyKey || generateIdempotencyKey('wh');
  const circuit = getWebhookCircuitStatus();
  if (circuit.state === 'OPEN') {
    return {
      ok: false,
      attempts: 0,
      error: `Circuit Breaker OPEN (pausing requests for ${circuit.cooldownRemainingSec}s after repeated failures). Event queued in Dead Letter Queue.`,
    };
  }

  const maxRetries = opts.maxRetries ?? 2;
  const timeoutMs = opts.timeoutMs ?? 8000;
  let lastError = 'Unknown network error';

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      const res = await fetchWithTimeout(
        opts.url,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Idempotency-Key': key,
          },
          body: JSON.stringify({ ...opts.body, idempotencyKey: key }),
        },
        timeoutMs
      );

      if (res.ok) {
        recordCircuitSuccess();
        return { ok: true, status: res.status };
      }

      lastError = `HTTP ${res.status}`;
      // Do not retry 4xx client errors (except 429 rate-limit)
      if (res.status >= 400 && res.status < 500 && res.status !== 429) {
        recordCircuitFailure();
        return { ok: false, error: lastError, attempts: attempt + 1 };
      }
    } catch (err) {
      lastError =
        err instanceof Error && err.name === 'AbortError'
          ? `Request timed out after ${Math.round(timeoutMs / 1000)}s`
          : err instanceof Error
            ? err.message
            : 'Network failure';
    }

    if (attempt < maxRetries) {
      // Exponential backoff with jitter: ~500ms, ~1000ms, ~2000ms
      const baseDelay = 500 * Math.pow(2, attempt);
      const jitter = Math.floor(Math.random() * 200);
      await sleepMs(baseDelay + jitter);
    }
  }

  recordCircuitFailure();
  return { ok: false, error: lastError, attempts: maxRetries + 1 };
}

const SENSITIVE_KEYS = new Set([
  'password',
  'password_plain',
  'securitypin',
  'pin',
  'token',
  'apikey',
  'api_key',
  'secret',
  'authorization',
  'access_token',
]);

export function redactSensitiveData(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => redactSensitiveData(item));
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEYS.has(k.toLowerCase())) {
        out[k] = '[REDACTED]';
      } else {
        out[k] = redactSensitiveData(v);
      }
    }
    return out;
  }
  return value;
}

export const SESSION_USER_KEY = 'rsg_auth_session_v1';

export function readSessionUser<T>(): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(SESSION_USER_KEY);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function writeSessionUser(user: unknown): void {
  if (typeof window === 'undefined') return;
  try {
    if (!user) {
      sessionStorage.removeItem(SESSION_USER_KEY);
    } else {
      sessionStorage.setItem(SESSION_USER_KEY, JSON.stringify(user));
    }
  } catch {
    // ignore storage quota errors
  }
}
