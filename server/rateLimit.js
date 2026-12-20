const ipBuckets = new Map();

/**
 * Simple in-memory per-IP sliding-window rate limiter.
 * No pasted client text is stored.
 */
export function checkRateLimit(ip, { windowMs = 60_000, maxRequests = 45 } = {}) {
  const key = ip || 'unknown';
  const now = Date.now();
  const timestamps = (ipBuckets.get(key) || []).filter((ts) => now - ts < windowMs);

  if (timestamps.length >= maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.ceil((windowMs - (now - timestamps[0])) / 1000)
    };
  }

  timestamps.push(now);
  ipBuckets.set(key, timestamps);
  return {
    allowed: true,
    remaining: maxRequests - timestamps.length,
    retryAfterSec: 0
  };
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
