import { describe, it, expect } from 'vitest';
import { verifyQuoteAgainstSource, applyQuoteGuard } from '../shared/quoteGuard.js';

describe('Evidence Quote Guard', () => {
  const source = 'Build a modern website quickly with login and payment.';

  it('verifies exact verbatim substrings and preserves exact source casing', () => {
    expect(verifyQuoteAgainstSource(source, 'with login')).toBe('with login');
    expect(verifyQuoteAgainstSource(source, 'MODERN WEBSITE')).toBe('modern website');
  });

  it('rejects fabricated quotes not present in the original client text', () => {
    expect(verifyQuoteAgainstSource(source, '5 pages with Stripe')).toBeNull();
  });

  it('strips unverified items from analysis payload and records rejections', () => {
    const guarded = applyQuoteGuard(source, {
      confirmed: [
        { id: '1', point: 'Login', category: 'Feature', quote: 'with login', verified: true, userStatus: 'accepted' },
        { id: '2', point: 'Hallucinated CRM', category: 'Feature', quote: 'Salesforce CRM sync', verified: true, userStatus: 'accepted' }
      ],
      unclear: [
        { id: 'u1', point: 'Design', quote: 'modern', reason: 'Ambiguous', verified: true, userStatus: 'pending' }
      ],
      conflicts: [],
      scopeWarnings: [],
      dependencies: [],
      brief: { projectTitle: 'Test', summary: 'Test', deliverables: [], assumptionsGuard: [] }
    });

    expect(guarded.confirmed).toHaveLength(1);
    expect(guarded.confirmed[0].point).toBe('Login');
    expect(guarded.quoteGuard.rejectedCount).toBe(1);
    expect(guarded.quoteGuard.verifiedCount).toBe(2);
  });
});
