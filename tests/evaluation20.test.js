import { describe, it, expect } from 'vitest';
import { analyzeWithRules, compareScopeChanges } from '../shared/analyzer.js';
import { verifyQuoteAgainstSource } from '../shared/quoteGuard.js';

const BENCHMARK_REQUESTS = [
  { text: 'Build a modern website quickly with login and payment.', expectMissing: ['Number of Pages / Screens', 'Content & Asset Ownership', 'Exact Target Delivery Date'] },
  { text: 'Need a clean landing page ASAP for our startup.', expectMissing: ['Number of Pages / Screens', 'Content & Asset Ownership', 'Exact Target Delivery Date'] },
  { text: 'Website pannanum seekiram with login venum and payment.', expectMissing: ['Number of Pages / Screens', 'Exact Target Delivery Date'] },
  { text: 'Hame ek achha e-commerce store jaldi banwana hai with Razorpay.', expectMissing: ['Number of Pages / Screens', 'Content & Asset Ownership'] },
  { text: 'Create an affordable mobile app for booking appointments.', expectMissing: ['Number of Pages / Screens', 'Exact Target Delivery Date'] },
  { text: 'Build a user-friendly SaaS dashboard with Stripe billing.', expectMissing: ['Number of Pages / Screens', 'Content & Asset Ownership', 'Payment Provider & Methods (Conditional)'] },
  { text: 'We want a portal like Airbnb with search and notifications soon.', expectMissing: ['Number of Pages / Screens', 'Hosting, Domain & Deployment Ownership'] },
  { text: 'Need a 5 pages website with login, hosted on Vercel, launch by 2027-05-01.', expectMissing: ['Content & Asset Ownership'] },
  { text: 'Simple one-page site with payment and admin dashboard ASAP by Friday.', expectMissing: ['Content & Asset Ownership'] },
  { text: 'Build a scalable web app with API integration and multi-language support.', expectMissing: ['Number of Pages / Screens', 'Exact Target Delivery Date'] },
  { text: 'Looking for a stylish portfolio website with 4 pages and contact form.', expectMissing: ['Content & Asset Ownership', 'Exact Target Delivery Date'] },
  { text: 'Need an AI chatbot integrated into our existing portal quickly.', expectMissing: ['Exact Target Delivery Date', 'Acceptance Criteria & Sign-off Process'] },
  { text: 'Build an interactive 3D product showcase website, mobile ready.', expectMissing: ['Number of Pages / Screens', 'Content & Asset Ownership'] },
  { text: 'We will provide copy and images for a 3-page site with Stripe checkout.', expectMissing: ['Exact Target Delivery Date', 'Hosting, Domain & Deployment Ownership'] },
  { text: 'Want a custom CRM dashboard with OAuth login and email notifications.', expectMissing: ['Number of Pages / Screens', 'Exact Target Delivery Date'] },
  { text: 'Create a booking website for our clinic, user-friendly and modern.', expectMissing: ['Number of Pages / Screens', 'Exact Target Delivery Date'] },
  { text: 'Need a fast e-commerce store with PayPal, search, and admin panel.', expectMissing: ['Number of Pages / Screens', 'Content & Asset Ownership'] },
  { text: 'Build an iOS app and Android app with push notifications and login.', expectMissing: ['Number of Pages / Screens', 'Exact Target Delivery Date'] },
  { text: 'Web platform with subscriptions, unlimited revisions, and hosting TBD.', expectMissing: ['Number of Pages / Screens', 'Exact Target Delivery Date'] },
  { text: 'Need a fresh site with login, payment, and analytics dashboard.', expectMissing: ['Number of Pages / Screens', 'Content & Asset Ownership'] }
];

describe('20-Request Evaluation Benchmark & Future Scope Features', () => {
  it('achieves 100% quote accuracy and >=80% missing-decision coverage across 20 requests', () => {
    let totalQuotes = 0;
    let validQuotes = 0;
    let expectedMissingTotal = 0;
    let detectedMissingTotal = 0;

    for (const sample of BENCHMARK_REQUESTS) {
      const res = analyzeWithRules(sample.text);

      for (const c of res.confirmed) {
        totalQuotes += 1;
        if (verifyQuoteAgainstSource(sample.text, c.quote)) validQuotes += 1;
      }
      for (const u of res.unclear) {
        totalQuotes += 1;
        if (verifyQuoteAgainstSource(sample.text, u.quote)) validQuotes += 1;
      }

      const foundMissing = new Set(res.missing.map((m) => m.decision));
      for (const exp of sample.expectMissing) {
        expectedMissingTotal += 1;
        if (foundMissing.has(exp) || [...foundMissing].some((f) => f.includes(exp.split(' ')[0]))) {
          detectedMissingTotal += 1;
        }
      }
    }

    expect(totalQuotes).toBeGreaterThan(20);
    expect(validQuotes).toBe(totalQuotes); // 100% quote accuracy
    expect(detectedMissingTotal / expectedMissingTotal).toBeGreaterThanOrEqual(0.8); // >=80% coverage
  });

  it('supports mixed-language Tanglish/Hinglish requests, tap-to-answer options, and structured To-be-confirmed fields', () => {
    const res = analyzeWithRules('Website pannanum seekiram with login venum and payment, design nalla irukanum.');
    expect(res.engine.mixedLanguageDetected).toBe(true);
    expect(res.unclear.some((u) => u.quickOptions.length > 0)).toBe(true);
    expect(res.brief.structuredFields.some((f) => f.value === 'To be confirmed.')).toBe(true);
  });

  it('supports Team Library project types, custom vague words, and suppressed rule feedback', () => {
    const ecom = analyzeWithRules('Build a storefront quickly.', {
      projectType: 'ecommerce',
      customVagueTerms: ['vibrant'],
      suppressedRuleIds: ['vague-quickly']
    });
    expect(ecom.missing.some((m) => m.decision.includes('SKU'))).toBe(true);
    expect(ecom.unclear.some((u) => u.quote.toLowerCase() === 'storefront')).toBe(true);
    expect(ecom.unclear.some((u) => u.ruleTag === 'vague-quickly')).toBe(false);
  });

  it('generates a polite change-request note in compareScopeChanges', () => {
    const diff = compareScopeChanges(
      'Build a website with login.',
      'Build a website with login and Stripe payment.'
    );
    expect(diff.changeRequestNote).toContain('Added: Payment & Checkout Integration');
  });
});
