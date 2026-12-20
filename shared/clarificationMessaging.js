import { analyzeWithRules } from './analyzer.js';
import { verifyQuoteAgainstSource } from './quoteGuard.js';

const GROUP_META = [
  {
    id: 'timeline_budget',
    title: 'Timeline & Budget',
    match: /timeline|deadline|launch|schedule|date|budget|cost|pricing|price|quote|payment/i
  },
  {
    id: 'scope_features',
    title: 'Scope & Key Features',
    match: /scope|feature|page|screen|deliverable|auth|login|functional|requirement|workflow|unclear|speed|fast|quick/i
  },
  {
    id: 'design_content',
    title: 'Design & Content',
    match: /design|visual|brand|style|modern|ui|ux|aesthetic|copy|content|image|responsive|mobile/i
  },
  {
    id: 'platform_tech',
    title: 'Platform & Technical Setup',
    match: /platform|stack|host|domain|cms|wordpress|shopify|react|vue|api|integration|legal|privacy|seo/i
  }
];

function classifyQuestionGroup(q) {
  const hay = `${q.impactArea || ''} ${q.question || ''} ${q.relatedItemId || ''}`;
  for (const g of GROUP_META) {
    if (g.match.test(hay)) return g;
  }
  return { id: 'other', title: 'Additional Details' };
}

/**
 * Groups open clarification questions cleanly by topic so clients receive
 * one organized message rather than multiple fragmented questions.
 */
export function groupClarificationQuestions(analysis, { maxGroups = 4, onlyHighPriority = false } = {}) {
  const questions = (analysis?.questions || []).filter((q) => !q.answered);
  const filtered = onlyHighPriority
    ? questions.filter((q) => q.priority === 'high')
    : questions;
  const sourceList = filtered.length > 0 ? filtered : questions;

  const map = new Map();
  for (const q of sourceList) {
    const grp = classifyQuestionGroup(q);
    if (!map.has(grp.id)) {
      map.set(grp.id, { id: grp.id, title: grp.title, items: [] });
    }
    map.get(grp.id).items.push(q);
  }

  return Array.from(map.values()).slice(0, maxGroups);
}

/**
 * Generates a polite, professional clarification message tailored to the chosen channel and tone.
 */
export function generateClarificationMessage({
  analysis,
  channel = 'email',
  tone = 'friendly',
  length = 'standard',
  clientName = '',
  freelancerName = '',
  extraNote = ''
} = {}) {
  const projectTitle = analysis?.brief?.projectTitle || 'your project';
  const greetingName = String(clientName || '').trim() || 'there';
  const signOff = String(freelancerName || '').trim();
  const isShort = length === 'short';

  const groups = groupClarificationQuestions(analysis, {
    onlyHighPriority: isShort
  });
  const openQuestions = (analysis?.questions || []).filter((q) => !q.answered);

  const subject = `Quick clarification before kicking off ${projectTitle}`;

  if (openQuestions.length === 0) {
    const doneMsg =
      tone === 'formal'
        ? `Hello ${greetingName},\n\nThank you for sharing the details for ${projectTitle}. All key requirements and planning decisions appear clear, so we are ready to move forward with the next steps.\n\nBest regards${signOff ? `,\n${signOff}` : ''}`
        : `Hi ${greetingName}!\n\nThanks so much for sending over the details for ${projectTitle}. Everything we need is clear, and I am ready to move forward with the project brief and timeline.${signOff ? `\n\nBest,\n${signOff}` : ''}`;
    return {
      subject,
      message: doneMsg.trim(),
      channel,
      tone,
      length,
      groups: [],
      openCount: 0,
      includedQuestionIds: []
    };
  }

  const opening =
    tone === 'formal'
      ? `Hello ${greetingName},\n\nThank you for reaching out regarding ${projectTitle}. Before finalizing the project plan and estimate, could you please clarify the following points?`
      : tone === 'concise'
        ? `Hi ${greetingName}, thanks for sharing your request for ${projectTitle}! To lock in the plan cleanly, could you confirm these quick details?`
        : `Hi ${greetingName},\n\nThanks for reaching out about ${projectTitle}! Everything sounds great—before I finalize the brief, timeline, and estimate, could you help clarify a few quick points?`;

  const sectionBlocks = [];
  const includedIds = [];

  for (const grp of groups) {
    const items = isShort ? grp.items.slice(0, 2) : grp.items.slice(0, 4);
    for (const item of items) includedIds.push(item.id);

    const header =
      channel === 'whatsapp' || channel === 'slack'
        ? `*${grp.title}*`
        : channel === 'discord'
          ? `**${grp.title}**`
          : `${grp.title}:`;

    const bullets = items.map((q) => `- ${q.question}`).join('\n');
    sectionBlocks.push(`${header}\n${bullets}`);
  }

  const closing =
    tone === 'formal'
      ? `Once confirmed, I will update the project brief and share the finalized deliverables and schedule.${signOff ? `\n\nBest regards,\n${signOff}` : ''}`
      : channel === 'whatsapp'
        ? `Feel free to reply right here with quick bullet points—no rush, even rough answers help!`
        : `Feel free to reply directly here with rough answers or preferences—as soon as you confirm, I'll update the project brief and timeline.${signOff ? `\n\nThanks,\n${signOff}` : ''}`;

  const parts = [opening, sectionBlocks.join('\n\n')];
  if (extraNote && extraNote.trim()) {
    parts.push(extraNote.trim());
  }
  parts.push(closing);

  return {
    subject,
    message: parts.filter(Boolean).join('\n\n').trim(),
    channel,
    tone,
    length,
    groups,
    openCount: openQuestions.length,
    includedQuestionIds: includedIds
  };
}

/**
 * Optional server-side LLM polish strictly constrained to existing unresolved questions.
 * Always falls back cleanly to deterministic grouped generation if no API key is present.
 */
export async function generateClarificationMessageWithAI(params = {}) {
  const base = generateClarificationMessage(params);
  if (base.openCount === 0) return { ...base, aiPolished: false };

  const openAiKey = typeof process !== 'undefined' ? process.env?.OPENAI_API_KEY : undefined;
  const groqKey = typeof process !== 'undefined' ? process.env?.GROQ_API_KEY : undefined;
  if (!openAiKey && !groqKey) {
    return { ...base, aiPolished: false };
  }

  const endpoint = openAiKey
    ? 'https://api.openai.com/v1/chat/completions'
    : 'https://api.groq.com/openai/v1/chat/completions';
  const apiKey = openAiKey || groqKey;
  const model = openAiKey ? 'gpt-4o-mini' : 'llama-3.3-70b-versatile';

  const allowedQuestions = base.groups
    .flatMap((g) => g.items.map((i) => `[${g.title}] ${i.question}`))
    .join('\n');

  try {
    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model,
        temperature: 0.3,
        messages: [
          {
            role: 'system',
            content:
              'You are a polite freelance project coordinator. Rewrite ONLY the provided clarification questions into one grouped, clear, friendly message for the specified channel. Do NOT invent new requirements or extra questions.'
          },
          {
            role: 'user',
            content: `Channel: ${params.channel || 'email'}\nTone: ${params.tone || 'friendly'}\nLength: ${params.length || 'standard'}\nClient: ${params.clientName || 'Client'}\nProject: ${params.analysis?.brief?.projectTitle || 'Project'}\n\nQuestions to group and ask:\n${allowedQuestions}`
          }
        ]
      })
    });

    if (!resp.ok) return { ...base, aiPolished: false };
    const data = await resp.json();
    const polished = String(data?.choices?.[0]?.message?.content || '').trim();
    if (polished.length < 30) return { ...base, aiPolished: false };
    return { ...base, message: polished, aiPolished: true };
  } catch {
    return { ...base, aiPolished: false };
  }
}

const NON_ANSWER_PATTERNS = [
  /\b(not sure|unsure|tbd|to be decided|to be confirmed|haven'?t decided|don'?t know|no idea|decide later|will check|let you know|get back to you|still checking|maybe later)\b/i
];

function isNonCommittalAnswer(segment) {
  const s = String(segment || '').trim();
  if (s.length < 2) return true;
  return NON_ANSWER_PATTERNS.some((rx) => rx.test(s));
}

const SPECIFIC_EXTRACTORS = [
  {
    id: 'revisions',
    questionMatch: /\brevisions?|rounds?\s+of\b|q-miss-revisions/i,
    pattern: /\b(\d+\s+(?:rounds?|revisions?)|unlimited\s+revisions?)\b/i
  },
  {
    id: 'acceptance',
    questionMatch: /\bacceptance\s+criteria|uat|sign[- ]?off\b|q-miss-done/i,
    pattern: /\b(uat|staging\s+review|sign[- ]?off|acceptance\s+criteria|lighthouse|mobile\s+test(?:ing)?)\b/i
  },
  {
    id: 'budget',
    questionMatch: /\bbudget|pricing|cost|price|spend\b|q-miss-budget/i,
    pattern: /(?:[$£€₹]\s?\d[\d,]*(?:\s?(?:k|K|USD|EUR|INR))?|\b\d[\d,]*(?:\s?(?:USD|EUR|INR|dollars|euros|rupees))\b|\bbudget(?:\s+is|\s+around|\s+up\s+to)?\s+[^.!?\n]{3,40})/i
  },
  {
    id: 'deadline',
    questionMatch: /\btimeline|deadline|launch|target\s+(?:delivery\s+)?date|milestone|q-miss-deadline|q-unclear-vague-quickly/i,
    pattern: /(?:\b(?:by|before|on|target(?:ing)?)\s+(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?|Monday|Tuesday|Wednesday|Thursday|Friday|next\s+week|end\s+of\s+(?:this\s+)?(?:week|month))[^.!?\n]{0,25}|\b\d{4}-\d{2}-\d{2}\b|\b\d{1,2}\s+(?:days?|weeks?|months?)\b|\b(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s+\d{4})?\b)/i
  },
  {
    id: 'pages',
    questionMatch: /\bhow\s+many\s+pages|core\s+screens|page\s+count\b|q-miss-pages/i,
    pattern: /\b(\d+\s+(?:pages?|screens?|modules?|steps?)|(?:home|landing|about|pricing|contact|dashboard)\s+and\s+(?:home|landing|about|pricing|contact|dashboard)\s+pages?)\b/i
  },
  {
    id: 'auth',
    questionMatch: /\blogin\s+methods?|oauth|sso|user\s+roles?|authentication\b|q-miss-auth-method/i,
    pattern: /\b(email\/password|email\s+and\s+password|google\s+oauth|oauth|sso|magic\s+link|2fa|two[- ]factor|admin\s+(?:and\s+customer\s+)?roles?)\b/i
  },
  {
    id: 'design',
    questionMatch: /\bdesign\s+reference|brand\s+guidelines|example\s+sites?|visual|aesthetic|style|q-unclear-vague-modern/i,
    pattern: /\b(dark\s*mode|light\s*mode|minimal(?:ist)?|clean\s+design|brand\s+(?:colors?|guidelines?|kit)|figma|palette|https?:\/\/\S+)\b/i
  },
  {
    id: 'content',
    questionMatch: /\bfinal\s+text\s+copy|photography|brand\s+assets|copywriting|q-miss-content/i,
    pattern: /\b((?:we|i|client)(?:'ll|\s+will)?\s+(?:provide|supply|send)\s+(?:all\s+|the\s+)?(?:copy|content|text|images?|photos?|assets?)|need\s+copywriting|you\s+write\s+the\s+copy|copy\s+is\s+ready)\b/i
  },
  {
    id: 'hosting',
    questionMatch: /\bhosted|hosting|domain|infrastructure|platform|tech\s+stack\b|q-miss-hosting/i,
    pattern: /\b(Vercel|AWS|Netlify|Cloudflare|Render|Heroku|DigitalOcean|Hostinger|Namecheap|GoDaddy|we\s+own\s+the\s+domain|Next\.js\s+on\s+Vercel)\b/i
  }
];

const STOPWORDS = new Set([
  'what', 'when', 'where', 'which', 'would', 'could', 'should', 'please',
  'confirm', 'share', 'specify', 'exact', 'target', 'need', 'have', 'this',
  'that', 'with', 'from', 'your', 'about', 'for', 'the', 'and', 'are', 'you'
]);

function questionKeywords(qText) {
  return String(qText || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !STOPWORDS.has(w));
}

/**
 * Extracts grounded client answers from a reply message without ever guessing
 * or resolving unanswered questions.
 */
export function extractReplyUpdates({ replyText = '', analysis = null } = {}) {
  const cleanReply = String(replyText || '').trim();
  if (!cleanReply || !analysis) {
    return {
      matchedAnswers: [],
      newDeliverables: [],
      detectedDeadline: '',
      stillUnansweredQuestions: (analysis?.questions || []).filter((q) => !q.answered),
      summary: 'Provide both a client reply and an active BriefReady analysis.'
    };
  }

  const segments = cleanReply
    .split(/(?:\r?\n+|(?<=[.!?])\s+)/)
    .map((s) => s.replace(/^[-*•\d.)\s]+/, '').trim())
    .filter((s) => s.length >= 3);

  const openQuestions = (analysis.questions || []).filter((q) => !q.answered);
  const matchedAnswers = [];
  let detectedDeadline = '';

  for (const q of openQuestions) {
    const qContext = `${q.id || ''} ${q.question || ''} ${q.relatedItemId || ''}`;
    let bestMatch = null;

    // 1. Specific question-intent signal extractor match
    for (const seg of segments) {
      if (isNonCommittalAnswer(seg)) continue;

      for (const ext of SPECIFIC_EXTRACTORS) {
        if (!ext.questionMatch.test(qContext)) continue;
        const m = seg.match(ext.pattern);
        if (m) {
          const verified = verifyQuoteAgainstSource(cleanReply, seg) || verifyQuoteAgainstSource(cleanReply, m[0]);
          if (verified) {
            bestMatch = {
              questionId: q.id,
              relatedItemId: q.relatedItemId || null,
              impactArea: q.impactArea || 'Scope',
              question: q.question,
              extractedAnswer: seg.length <= 160 ? seg : m[0],
              replyQuote: verified,
              confidence: 'high'
            };
            if (ext.id === 'deadline' && !detectedDeadline) {
              detectedDeadline = m[0];
            }
            break;
          }
        }
      }
      if (bestMatch) break;
    }

    // 2. Fallback: strong keyword overlap between question & concrete reply clause
    if (!bestMatch) {
      const kws = questionKeywords(q.question);
      for (const seg of segments) {
        if (isNonCommittalAnswer(seg) || seg.length < 8) continue;
        const segLower = seg.toLowerCase();
        const overlap = kws.filter((w) => segLower.includes(w));
        if (overlap.length >= 2) {
          const verified = verifyQuoteAgainstSource(cleanReply, seg);
          if (verified) {
            bestMatch = {
              questionId: q.id,
              relatedItemId: q.relatedItemId || null,
              impactArea: q.impactArea || 'Scope',
              question: q.question,
              extractedAnswer: seg,
              replyQuote: verified,
              confidence: 'medium'
            };
            break;
          }
        }
      }
    }

    if (bestMatch) {
      matchedAnswers.push(bestMatch);
    }
  }

  // Extract any new concrete deliverables mentioned in the client reply
  const existingTitles = new Set(
    (analysis.brief?.deliverables || []).map((d) => String(d.title || '').toLowerCase())
  );
  const existingConfirmedPoints = new Set(
    (analysis.confirmed || []).map((c) => String(c.point || '').toLowerCase())
  );

  const replyAnalysis = analyzeWithRules(cleanReply);
  const newDeliverables = [];
  for (const conf of replyAnalysis.confirmed || []) {
    const ptLower = String(conf.point || '').toLowerCase();
    if (!existingConfirmedPoints.has(ptLower) && !existingTitles.has(ptLower)) {
      const verified = verifyQuoteAgainstSource(cleanReply, conf.quote);
      if (verified) {
        newDeliverables.push({
          id: `del-reply-${Date.now()}-${newDeliverables.length}`,
          title: conf.point,
          task: `Implement ${conf.point} (confirmed in client reply: "${verified}")`,
          quote: verified,
          done: false,
          acceptanceCheck: `Verified in client reply: "${verified}"`
        });
      }
    }
  }

  const resolvedIds = new Set(matchedAnswers.map((m) => m.questionId));
  const stillUnansweredQuestions = openQuestions.filter((q) => !resolvedIds.has(q.id));

  return {
    matchedAnswers,
    newDeliverables,
    detectedDeadline,
    stillUnansweredQuestions,
    summary:
      matchedAnswers.length > 0 || newDeliverables.length > 0
        ? `Extracted ${matchedAnswers.length} answer(s) and ${newDeliverables.length} new deliverable(s); ${stillUnansweredQuestions.length} question(s) remain open.`
        : `No clear answers could be confirmed from the reply. ${stillUnansweredQuestions.length} question(s) remain open.`
  };
}
