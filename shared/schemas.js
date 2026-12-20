import { z } from 'zod';

export const ConfirmedItemSchema = z.object({
  id: z.string(),
  point: z.string(),
  category: z.string().default('Requirement'),
  quote: z.string().min(1),
  verified: z.boolean().default(true),
  userStatus: z.enum(['accepted', 'edited', 'rejected']).default('accepted')
});

export const UnclearItemSchema = z.object({
  id: z.string(),
  point: z.string(),
  quote: z.string().min(1),
  reason: z.string(),
  ruleTag: z.string().optional(),
  quickOptions: z.array(z.string()).default([]),
  verified: z.boolean().default(true),
  resolvedValue: z.string().optional(),
  userStatus: z.enum(['pending', 'clarified', 'rejected']).default('pending')
});

export const MissingDecisionSchema = z.object({
  id: z.string(),
  decision: z.string(),
  category: z.enum(['Scope', 'Quote', 'Deadline', 'Ownership', 'Technical']).default('Scope'),
  reason: z.string(),
  impact: z.enum(['high', 'medium', 'low']).default('high'),
  resolvedValue: z.string().optional(),
  userStatus: z.enum(['missing', 'answered', 'not_applicable']).default('missing')
});

export const DeliverableItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  sourcePointId: z.string().optional(),
  quote: z.string().optional(),
  done: z.boolean().default(false),
  task: z.string().optional(),
  acceptanceCheck: z.string().optional()
});

export const ClarificationQuestionSchema = z.object({
  id: z.string(),
  question: z.string(),
  priority: z.enum(['high', 'medium', 'low']),
  impactArea: z.enum(['Scope', 'Quote', 'Deadline']).default('Scope'),
  relatedItemId: z.string().optional(),
  quickOptions: z.array(z.string()).default([]),
  answer: z.string().default(''),
  answered: z.boolean().default(false)
});

export const ConflictItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  quoteA: z.string(),
  quoteB: z.string(),
  severity: z.enum(['high', 'medium']).default('high'),
  verifiedA: z.boolean().default(true),
  verifiedB: z.boolean().default(true),
  resolved: z.boolean().default(false)
});

export const ScopeWarningSchema = z.object({
  id: z.string(),
  signal: z.string(),
  quote: z.string(),
  explanation: z.string(),
  severity: z.enum(['high', 'medium', 'low']).default('medium'),
  verified: z.boolean().default(true)
});

export const DependencyItemSchema = z.object({
  id: z.string(),
  dependency: z.string(),
  owner: z.enum(['Client', 'Team', 'Shared']),
  deadlineCondition: z.string(),
  quote: z.string().optional(),
  verified: z.boolean().default(true)
});

export const ReadinessSchema = z.object({
  score: z.number().min(0).max(100),
  status: z.enum(['Ready to Quote', 'Needs Clarification', 'High Scope Risk']),
  unresolvedCount: z.number(),
  risks: z.array(
    z.object({
      label: z.string(),
      deduction: z.number(),
      reason: z.string()
    })
  ),
  unresolvedDecisions: z.array(z.string())
});

export const StructuredBriefFieldSchema = z.object({
  key: z.string(),
  label: z.string(),
  value: z.string(),
  confirmed: z.boolean()
});

export const BriefDraftSchema = z.object({
  projectTitle: z.string(),
  summary: z.string(),
  structuredFields: z.array(StructuredBriefFieldSchema).default([]),
  deliverables: z.array(DeliverableItemSchema),
  assumptionsGuard: z.array(z.string())
});

export const QuoteGuardAuditSchema = z.object({
  totalQuotesChecked: z.number(),
  verifiedCount: z.number(),
  rejectedCount: z.number(),
  relabelledCount: z.number().default(0),
  rejectedDetails: z.array(z.string())
});

export const LLMExtractionSchema = z.object({
  confirmed: z.array(ConfirmedItemSchema).default([]),
  unclear: z.array(UnclearItemSchema).default([]),
  missing: z.array(MissingDecisionSchema).default([]),
  dependencies: z.array(DependencyItemSchema).default([]),
  questions: z.array(ClarificationQuestionSchema).default([])
});

export const AnalysisResultSchema = z.object({
  confirmed: z.array(ConfirmedItemSchema),
  unclear: z.array(UnclearItemSchema),
  missing: z.array(MissingDecisionSchema),
  brief: BriefDraftSchema,
  questions: z.array(ClarificationQuestionSchema),
  conflicts: z.array(ConflictItemSchema),
  scopeWarnings: z.array(ScopeWarningSchema),
  dependencies: z.array(DependencyItemSchema),
  readiness: ReadinessSchema,
  quoteGuard: QuoteGuardAuditSchema,
  engine: z.object({
    mode: z.enum(['rule-engine', 'llm-verified']),
    provider: z.string().default('rules'),
    fallbackNotice: z.string().default(''),
    projectType: z.string().default('general'),
    mixedLanguageDetected: z.boolean().default(false),
    aiDisclosed: z.boolean().default(true),
    promptInjectionGuarded: z.boolean().default(true),
    analyzedAt: z.string()
  })
});

export const AnalyseRequestSchema = z.object({
  requestText: z
    .string()
    .trim()
    .min(8, 'Please enter at least 8 characters of the client request.')
    .max(12000, 'Request text cannot exceed 12,000 characters.'),
  projectContext: z.string().max(500).optional(),
  projectType: z.enum(['general', 'ecommerce', 'saas', 'mobile', 'landing']).optional(),
  customVagueTerms: z.array(z.string().min(2).max(60)).max(30).optional(),
  suppressedRuleIds: z.array(z.string()).max(40).optional(),
  honeypot: z.string().optional(),
  formRenderedAt: z.number().optional()
});

export const ScopeChangeRequestSchema = z.object({
  originalRequest: z.string().min(4).max(12000),
  updatedRequest: z.string().min(4).max(12000),
  currentDeliverables: z.array(z.string()).optional()
});

export const ScopeChangeItemSchema = z.object({
  id: z.string(),
  changeType: z.enum(['Added', 'Removed', 'Changed']),
  topic: z.string(),
  previousQuote: z.string().optional(),
  updatedQuote: z.string().optional(),
  impact: z.string()
});

export const ScopeChangeResponseSchema = z.object({
  items: z.array(ScopeChangeItemSchema),
  textDiff: z
    .array(
      z.object({
        value: z.string(),
        added: z.boolean().default(false),
        removed: z.boolean().default(false)
      })
    )
    .default([]),
  summary: z.string(),
  changeRequestNote: z.string().default(''),
  quoteGuard: QuoteGuardAuditSchema
});

export const ReadinessRequestSchema = z.object({
  confirmedCount: z.number().min(0),
  unclearItems: z.array(
    z.object({
      point: z.string(),
      userStatus: z.string()
    })
  ),
  missingItems: z.array(
    z.object({
      decision: z.string(),
      impact: z.enum(['high', 'medium', 'low']).default('high'),
      userStatus: z.string()
    })
  ),
  conflictsCount: z.number().min(0).default(0),
  warningsCount: z.number().min(0).default(0)
});

export const DependenciesRequestSchema = z.object({
  requestText: z.string().min(8).max(12000)
});

export const ChatMessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().min(1).max(6000)
});

export const ChatRequestSchema = z.object({
  message: z.string().trim().min(1, 'Message cannot be empty.').max(6000),
  history: z.array(ChatMessageSchema).max(20).optional(),
  currentRequestText: z.string().max(12000).optional(),
  currentAnalysis: AnalysisResultSchema.nullable().optional(),
  workspaceContext: z.any().optional()
});
