import crypto from 'crypto';

const ipBuckets = new Map();

export function hashIp(ip) {
  return crypto
    .createHash('sha256')
    .update(String(ip || 'unknown'))
    .digest('hex')
    .slice(0, 24);
}

/**
 * In-memory per-IP sliding-window rate limiter.
 * Stores hashed IPs only; no pasted client text is retained.
 */
export function checkRateLimit(ip, { windowMs = 60_000, maxRequests = 45 } = {}) {
  const key = hashIp(ip);
  const now = Date.now();
  const timestamps = (ipBuckets.get(key) || []).filter((ts) => now - ts < windowMs);

  if (timestamps.length >= maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.ceil((windowMs - (now - timestamps[0])) / 1000),
      backend: 'memory'
    };
  }

  timestamps.push(now);
  ipBuckets.set(key, timestamps);
  return {
    allowed: true,
    remaining: maxRequests - timestamps.length,
    retryAfterSec: 0,
    backend: 'memory'
  };
}

/**
 * Production rate limiter using Upstash Redis / Vercel KV REST API when configured
 * (`UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` or `KV_REST_API_URL` + `KV_REST_API_TOKEN`),
 * falling back cleanly to the in-memory sliding window limiter.
 */
export async function checkRateLimitAsync(ip, { windowMs = 60_000, maxRequests = 45 } = {}) {
  const kvUrl =
    typeof process !== 'undefined'
      ? process.env?.UPSTASH_REDIS_REST_URL || process.env?.KV_REST_API_URL
      : '';
  const kvToken =
    typeof process !== 'undefined'
      ? process.env?.UPSTASH_REDIS_REST_TOKEN || process.env?.KV_REST_API_TOKEN
      : '';

  if (!kvUrl || !kvToken) {
    return checkRateLimit(ip, { windowMs, maxRequests });
  }

  const windowSec = Math.max(1, Math.ceil(windowMs / 1000));
  const hashedKey = `br:rl:${hashIp(ip)}:${Math.floor(Date.now() / windowMs)}`;

  try {
    const resp = await fetch(`${kvUrl.replace(/\/$/, '')}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${kvToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify([
        ['INCR', hashedKey],
        ['EXPIRE', hashedKey, String(windowSec)]
      ])
    });

    if (!resp.ok) {
      return checkRateLimit(ip, { windowMs, maxRequests });
    }

    const results = await resp.json();
    const count = Number(results?.[0]?.result ?? 1);
    const allowed = count <= maxRequests;

    return {
      allowed,
      remaining: Math.max(0, maxRequests - count),
      retryAfterSec: allowed ? 0 : windowSec,
      backend: 'upstash-kv'
    };
  } catch {
    return checkRateLimit(ip, { windowMs, maxRequests });
  }
}

/**
 * Security guard for honeypot & minimum submit-time checks.
 */
export function validateSubmissionGuard(body) {
  if (body?.honeypot && String(body.honeypot).trim().length > 0) {
    return { ok: false, status: 400, error: 'Automated submission blocked.' };
  }

  if (typeof body?.formRenderedAt === 'number' && body.formRenderedAt > 0) {
    const elapsed = Date.now() - body.formRenderedAt;
    if (elapsed >= 0 && elapsed < 250) {
      return { ok: false, status: 429, error: 'Submission too fast; please review and submit again.' };
    }
  }

  return { ok: true };
}

/**
 * Client IP. On Vercel the platform sets x-forwarded-for itself, so its first entry is trusted;
 * elsewhere the header is client-controlled, so the socket address is used instead.
 */
export function getClientIp(req) {
  if (process.env.VERCEL) {
    const fwd = req.headers?.['x-forwarded-for']?.toString().split(',')[0]?.trim();
    if (fwd) return fwd;
  }
  return req.socket?.remoteAddress || req.ip || 'unknown';
}

/**
 * Shared rate-limit guard for every API handler. Sends the 429 itself and returns false when
 * blocked. Each scope is counted at most once per request, so Express middleware and the
 * handlers it delegates to do not double-count.
 */
export async function enforceRateLimit(req, res, { scope = 'api', maxRequests = 45, windowMs = 60_000 } = {}) {
  req.__rateChecked = req.__rateChecked || {};
  if (req.__rateChecked[scope]) return true;
  req.__rateChecked[scope] = true;

  const rl = await checkRateLimitAsync(`${scope}:${getClientIp(req)}`, { windowMs, maxRequests });
  res.setHeader?.('X-RateLimit-Remaining', String(rl.remaining));
  if (!rl.allowed) {
    res.setHeader?.('Retry-After', String(rl.retryAfterSec));
    res.status(429).json({ error: `Rate limit exceeded. Retry in ${rl.retryAfterSec}s.` });
    return false;
  }
  return true;
}
