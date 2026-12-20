import { performance } from 'perf_hooks';
import { analyzeWithRules } from '../shared/analyzer.js';
import { verifyQuoteAgainstSource } from '../shared/quoteGuard.js';

/**
 * Curated 20-request benchmark dataset with reference annotations:
 * - expectMissing: expected missing planning decisions
 * - expectVague: expected ambiguous expressions (words present in text that must NOT be labeled Confirmed)
 * - expectStatus: expected readiness band ('Ready to Quote' | 'Needs Clarification' | 'High Scope Risk')
 */
export const EVALUATION_SET_20 = [
  {
    id: 'R01',
    text: 'Build a modern website quickly with login and payment.',
    expectMissing: ['Number of Pages / Screens', 'Content & Asset Ownership', 'Exact Target Delivery Date'],
    expectVague: ['modern', 'quickly'],
    expectStatus: 'Needs Clarification'
  },
  {
    id: 'R02',
    text: 'Need a clean landing page ASAP for our startup.',
    expectMissing: ['Number of Pages / Screens', 'Content & Asset Ownership', 'Exact Target Delivery Date'],
    expectVague: ['clean', 'ASAP'],
    expectStatus: 'Needs Clarification'
  },
  {
    id: 'R03',
    text: 'Website pannanum seekiram with login venum and payment.',
    expectMissing: ['Number of Pages / Screens', 'Exact Target Delivery Date'],
    expectVague: ['seekiram'],
    expectStatus: 'Needs Clarification'
  },
  {
    id: 'R04',
    text: 'Hame ek achha e-commerce store jaldi banwana hai with Razorpay.',
    expectMissing: ['Number of Pages / Screens', 'Content & Asset Ownership'],
    expectVague: ['achha', 'jaldi'],
    expectStatus: 'Needs Clarification'
  },
  {
    id: 'R05',
    text: 'Create an affordable mobile app for booking appointments.',
    expectMissing: ['Number of Pages / Screens', 'Exact Target Delivery Date'],
    expectVague: ['affordable'],
    expectStatus: 'Needs Clarification'
  },
  {
    id: 'R06',
    text: 'Build a user-friendly SaaS dashboard with Stripe billing.',
    expectMissing: ['Number of Pages / Screens', 'Content & Asset Ownership', 'Exact Target Delivery Date'],
    expectVague: ['user-friendly'],
    expectStatus: 'Needs Clarification'
  },
  {
    id: 'R07',
    text: 'We want a portal like Airbnb with search and notifications soon.',
    expectMissing: ['Number of Pages / Screens', 'Hosting, Domain & Deployment Ownership'],
    expectVague: ['like Airbnb', 'soon'],
    expectStatus: 'Needs Clarification'
  },
  {
    id: 'R08',
    text: 'Need a 5 pages website with login, hosted on Vercel, launch by 2027-05-01.',
    expectMissing: ['Content & Asset Ownership'],
    expectVague: [],
    expectStatus: 'Needs Clarification'
  },
  {
    id: 'R09',
    text: 'Simple one-page site with payment and admin dashboard ASAP by Friday.',
    expectMissing: ['Content & Asset Ownership'],
    expectVague: ['Simple', 'ASAP'],
    expectStatus: 'Needs Clarification'
  },
  {
    id: 'R10',
    text: 'Build a scalable web app with API integration and multi-language support.',
    expectMissing: ['Number of Pages / Screens', 'Exact Target Delivery Date'],
    expectVague: ['scalable'],
    expectStatus: 'Needs Clarification'
  },
  {
    id: 'R11',
    text: 'Looking for a stylish portfolio website with 4 pages and contact form.',
    expectMissing: ['Content & Asset Ownership', 'Exact Target Delivery Date'],
    expectVague: ['stylish'],
    expectStatus: 'Needs Clarification'
  },
  {
    id: 'R12',
    text: 'Need an AI chatbot integrated into our existing portal quickly.',
    expectMissing: ['Exact Target Delivery Date', 'Acceptance Criteria & Sign-off Process'],
    expectVague: ['quickly'],
    expectStatus: 'Needs Clarification'
  },
  {
    id: 'R13',
    text: 'Build an interactive 3D product showcase website, mobile ready.',
    expectMissing: ['Number of Pages / Screens', 'Content & Asset Ownership'],
    expectVague: ['mobile ready'],
    expectStatus: 'Needs Clarification'
  },
  {
    id: 'R14',
    text: 'We will provide copy and images for a 3-page site with Stripe checkout.',
    expectMissing: ['Exact Target Delivery Date', 'Hosting, Domain & Deployment Ownership'],
    expectVague: [],
    expectStatus: 'Needs Clarification'
  },
  {
    id: 'R15',
    text: 'Want a custom CRM dashboard with OAuth login and email notifications.',
    expectMissing: ['Number of Pages / Screens', 'Exact Target Delivery Date'],
    expectVague: [],
    expectStatus: 'Needs Clarification'
  },
  {
    id: 'R16',
    text: 'Create a booking website for our clinic, user-friendly and modern.',
    expectMissing: ['Number of Pages / Screens', 'Exact Target Delivery Date'],
    expectVague: ['user-friendly', 'modern'],
    expectStatus: 'Needs Clarification'
  },
  {
    id: 'R17',
    text: 'Need a fast e-commerce store with PayPal, search, and admin panel.',
    expectMissing: ['Number of Pages / Screens', 'Content & Asset Ownership'],
    expectVague: ['fast'],
    expectStatus: 'Needs Clarification'
  },
  {
    id: 'R18',
    text: 'Build an iOS app and Android app with push notifications and login.',
    expectMissing: ['Number of Pages / Screens', 'Exact Target Delivery Date'],
    expectVague: [],
    expectStatus: 'Needs Clarification'
  },
  {
    id: 'R19',
    text: 'Simple one-page website for a tiny budget ASAP with marketplace, unlimited revisions, and etc.',
    expectMissing: ['Content & Asset Ownership', 'Exact Target Delivery Date'],
    expectVague: ['Simple', 'ASAP'],
    expectStatus: 'High Scope Risk'
  },
  {
    id: 'R20',
    text: 'Build a 4 pages web portal with email and password login, Stripe payment, hosted on Vercel. We will provide copy and images, include 2 revisions, launch by 2027-07-10 with staging UAT sign-off.',
    expectMissing: [],
    expectVague: [],
    expectStatus: 'Ready to Quote'
  }
];

export function runEvaluationBenchmark() {
  let totalQuotes = 0;
  let validQuotes = 0;
  let expectedMissingTotal = 0;
  let detectedMissingTotal = 0;
  let expectedVagueTotal = 0;
  let detectedVagueTotal = 0;
  let falseConfirmedCount = 0;
  let confirmedTotal = 0;
  let readinessAgreementCount = 0;

  const t0 = performance.now();

  for (const item of EVALUATION_SET_20) {
    const res = analyzeWithRules(item.text);

    for (const c of res.confirmed) {
      totalQuotes += 1;
      confirmedTotal += 1;
      if (verifyQuoteAgainstSource(item.text, c.quote)) {
        validQuotes += 1;
      } else {
        falseConfirmedCount += 1;
      }
      // Flag as false-confirmed if a purely vague word was promoted to Confirmed
      if (item.expectVague.some((vw) => c.quote.trim().toLowerCase() === vw.toLowerCase())) {
        falseConfirmedCount += 1;
      }
    }

    for (const u of res.unclear) {
      totalQuotes += 1;
      if (verifyQuoteAgainstSource(item.text, u.quote)) validQuotes += 1;
    }

    const foundMissing = new Set(res.missing.map((m) => m.decision));
    for (const exp of item.expectMissing) {
      expectedMissingTotal += 1;
      if (foundMissing.has(exp) || [...foundMissing].some((f) => f.includes(exp.split(' ')[0]))) {
        detectedMissingTotal += 1;
      }
    }

    const unclearQuotesLower = res.unclear.map((u) => u.quote.toLowerCase());
    for (const ev of item.expectVague) {
      expectedVagueTotal += 1;
      if (unclearQuotesLower.some((uq) => uq.includes(ev.toLowerCase()))) {
        detectedVagueTotal += 1;
      }
    }

    if (res.readiness.status === item.expectStatus) {
      readinessAgreementCount += 1;
    }
  }

  const totalMs = performance.now() - t0;

  return {
    sampleSize: EVALUATION_SET_20.length,
    quoteAccuracyPct: totalQuotes ? Number(((validQuotes / totalQuotes) * 100).toFixed(2)) : 100,
    missingDecisionCoveragePct: expectedMissingTotal
      ? Number(((detectedMissingTotal / expectedMissingTotal) * 100).toFixed(2))
      : 100,
    vagueTermCoveragePct: expectedVagueTotal
      ? Number(((detectedVagueTotal / expectedVagueTotal) * 100).toFixed(2))
      : 100,
    falseConfirmedRatePct: confirmedTotal
      ? Number(((falseConfirmedCount / confirmedTotal) * 100).toFixed(2))
      : 0,
    readinessAgreementPct: Number(((readinessAgreementCount / EVALUATION_SET_20.length) * 100).toFixed(2)),
    totalElapsedMs: Number(totalMs.toFixed(2)),
    avgTimePerRequestMs: Number((totalMs / EVALUATION_SET_20.length).toFixed(3)),
    counts: {
      totalQuotes,
      validQuotes,
      expectedMissingTotal,
      detectedMissingTotal,
      expectedVagueTotal,
      detectedVagueTotal,
      falseConfirmedCount,
      confirmedTotal,
      readinessAgreementCount
    }
  };
}

if (process.argv[1]?.endsWith('run-evaluation.mjs')) {
  const report = runEvaluationBenchmark();
  console.log(JSON.stringify(report, null, 2));
}
