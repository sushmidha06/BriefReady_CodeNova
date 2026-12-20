/**
 * Evidence Quote Guard
 * Verifies that every quote displayed as evidence is genuinely present in the original client text.
 * Rejects or strips any fabricated/hallucinated quote so guesses are never presented as facts.
 */

function normalizeWhitespace(str) {
  return String(str || '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Finds the exact verbatim substring in sourceText matching candidateQuote (case-insensitive / whitespace-tolerant).
 * Returns the exact verbatim slice from sourceText if found, otherwise null.
 */
export function verifyQuoteAgainstSource(sourceText, candidateQuote) {
  if (!sourceText || !candidateQuote) return null;
  const cleanCandidate = normalizeWhitespace(candidateQuote).replace(/^["']|["']$/g, '');
  if (cleanCandidate.length < 2) return null;

  // 1. Direct exact match
  const directIdx = sourceText.indexOf(cleanCandidate);
  if (directIdx !== -1) {
    return sourceText.slice(directIdx, directIdx + cleanCandidate.length);
  }

  // 2. Case-insensitive exact match
  const lowerSource = sourceText.toLowerCase();
  const lowerCand = cleanCandidate.toLowerCase();
  const ciIdx = lowerSource.indexOf(lowerCand);
  if (ciIdx !== -1) {
    return sourceText.slice(ciIdx, ciIdx + cleanCandidate.length);
  }

  // 3. Whitespace-normalized match while mapping back to original source span
  const tokens = cleanCandidate.split(' ').filter(Boolean);
  if (tokens.length > 0) {
    const escaped = tokens.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const regex = new RegExp(escaped.join('\\s+'), 'i');
    const match = regex.exec(sourceText);
    if (match && match[0]) {
      return match[0];
    }
  }

  return null;
}

/**
 * Sanitizes an entire analysis payload through the Evidence Quote Guard.
 * Any item whose quote fails verification is removed (for confirmed/unclear/conflicts/warnings)
 * and recorded in quoteGuard.rejectedDetails.
 */
export function applyQuoteGuard(sourceText, payload) {
  let totalQuotesChecked = 0;
  let verifiedCount = 0;
  const rejectedDetails = [];

  const check = (label, quote) => {
    totalQuotesChecked += 1;
    const verifiedQuote = verifyQuoteAgainstSource(sourceText, quote);
    if (verifiedQuote) {
      verifiedCount += 1;
      return verifiedQuote;
    }
    rejectedDetails.push(`Rejected unverified quote for "${label}": "${quote}"`);
    return null;
  };

  const confirmed = [];
  for (const item of payload.confirmed || []) {
    const q = check(`Confirmed:${item.point}`, item.quote);
    if (q) {
      confirmed.push({ ...item, quote: q, verified: true });
    }
  }

  const unclear = [];
  for (const item of payload.unclear || []) {
    const q = check(`Unclear:${item.point}`, item.quote);
    if (q) {
      unclear.push({ ...item, quote: q, verified: true });
    }
  }

  const conflicts = [];
  for (const item of payload.conflicts || []) {
    const qA = check(`ConflictA:${item.title}`, item.quoteA);
    const qB = check(`ConflictB:${item.title}`, item.quoteB);
    if (qA && qB) {
      conflicts.push({
        ...item,
        quoteA: qA,
        quoteB: qB,
        verifiedA: true,
        verifiedB: true
      });
    }
  }

  const scopeWarnings = [];
  for (const item of payload.scopeWarnings || []) {
    const q = check(`Warning:${item.signal}`, item.quote);
    if (q) {
      scopeWarnings.push({ ...item, quote: q, verified: true });
    }
  }

  const dependencies = [];
  for (const item of payload.dependencies || []) {
    if (!item.quote) {
      dependencies.push({ ...item, verified: false });
      continue;
    }
    const q = check(`Dependency:${item.dependency}`, item.quote);
    if (q) {
      dependencies.push({ ...item, quote: q, verified: true });
    }
  }

  const deliverables = (payload.brief?.deliverables || []).map((del) => {
    if (!del.quote) return del;
    const q = check(`Deliverable:${del.title}`, del.quote);
    return q ? { ...del, quote: q } : { ...del, quote: undefined };
  });

  return {
    ...payload,
    confirmed,
    unclear,
    conflicts,
    scopeWarnings,
    dependencies,
    brief: {
      ...payload.brief,
      deliverables
    },
    quoteGuard: {
      totalQuotesChecked,
      verifiedCount,
      rejectedCount: rejectedDetails.length,
      relabelledCount: 0,
      rejectedDetails
    }
  };
}
