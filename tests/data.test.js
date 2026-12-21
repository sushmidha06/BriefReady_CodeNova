import { describe, it, expect } from 'vitest';
import handler from '../api/data.js';

function mkRes() {
  const r = { code: 200, body: null, headers: {}, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; }, setHeader(k, v) { this.headers[k] = v; }, getHeader() {}, end() {} };
  return r;
}

describe('api/data', () => {
  it('rejects unauthenticated requests', async () => {
    const res = mkRes();
    await handler({ method: 'POST', headers: {}, body: { action: 'pull' }, socket: {} }, res);
    expect(res.code).toBe(401);
  });
  it('rejects non-POST', async () => {
    const res = mkRes();
    await handler({ method: 'GET', headers: {}, socket: {} }, res);
    expect(res.code).toBe(405);
  });
});
