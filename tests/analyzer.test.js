import { describe, it, expect } from 'vitest';
import { analyzeWithRules, compareScopeChanges, computeReadinessScore } from '../shared/analyzer.js';
import { AnalysisResultSchema } from '../shared/schemas.js';

describe('BriefReady Rules & Analysis Engine', () => {
  it('reproduces PDF Section 6 example with 100% verified quotes', () => {
    const input = 'Build a modern website quickly with login and payment.';
    const result = analyzeWithRules(input);

    expect(() => AnalysisResultSchema.parse(result)).not.toThrow();

    const confirmedPoints = result.confirmed.map((c) => c.point);
    expect(confirmedPoints).toContain('Core Web Deliverable');
    expect(confirmedPoints).toContain('User Authentication & Login');
    expect(confirmedPoints).toContain('Payment & Checkout Integration');

    const unclearQuotes = result.unclear.map((u) => u.quote.toLowerCase());
    expect(unclearQuotes).toContain('modern');
    expect(unclearQuotes).toContain('quickly');

    const missingDecisions = result.missing.map((m) => m.decision);
    expect(missingDecisions).toContain('Number of Pages / Screens');
    expect(missingDecisions).toContain('Content & Asset Ownership');
    expect(missingDecisions).toContain('Payment Provider & Methods (Conditional)');

    expect(result.quoteGuard.rejectedCount).toBe(0);
    expect(result.readiness.status).toBe('Needs Clarification');
  });

  it('detects conflicts and scope creep signals with dual source quotes', () => {
    const input =
      'We need a simple one-page website ASAP by Friday, with full e-commerce marketplace features, payment, and unlimited revisions until we are 100% happy.';
    const result = analyzeWithRules(input);

    expect(result.conflicts.length).toBeGreaterThanOrEqual(1);
    expect(result.scopeWarnings.length).toBeGreaterThanOrEqual(1);
    expect(result.readiness.status).toBe('High Scope Risk');
  });

  it('compares original and updated messages in Scope Change Tracker', () => {
    const orig = 'Build a modern website quickly with login.';
    const updated = 'Build a website with login, payment, and booking calendar by June 15, 2027.';
    const diff = compareScopeChanges(orig, updated);

    const addedTopics = diff.items.filter((i) => i.changeType === 'Added').map((i) => i.topic);
    expect(addedTopics).toContain('Payment & Checkout Integration');
    expect(addedTopics).toContain('Booking & Scheduling System');
    expect(diff.quoteGuard.rejectedCount).toBe(0);
  });

  it('calculates Ready to Quote when missing/unclear items are resolved', () => {
    const ready = computeReadinessScore({
      confirmedCount: 3,
      unclearItems: [{ point: 'Design', userStatus: 'clarified' }],
      missingItems: [{ decision: 'Pages', impact: 'high', userStatus: 'answered' }],
      conflictsCount: 0,
      warningsCount: 0
    });
    expect(ready.score).toBe(100);
    expect(ready.status).toBe('Ready to Quote');
  });
});
