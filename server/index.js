import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  AnalyseRequestSchema,
  ScopeChangeRequestSchema,
  ReadinessRequestSchema,
  DependenciesRequestSchema,
  ChatRequestSchema
} from '../shared/schemas.js';
import {
  analyzeClientRequest,
  compareScopeChanges,
  computeReadinessScore,
  extractDependencies
} from '../shared/analyzer.js';
import { generateChatReply } from '../shared/chatbot.js';
import { checkRateLimitAsync, validateSubmissionGuard } from './rateLimit.js';
import { getConfiguredLLMProviders } from '../shared/llm.js';
import emailHandler from '../api/email.js';
import healthHandler from '../api/health.js';
import projectsHandler from '../api/projects.js';
import calendarHandler from '../api/calendar.js';
import meetingsHandler from '../api/meetings.js';
import documentsHandler from '../api/documents.js';
import multimodalHandler from '../api/multimodal.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp() {
  const app = express();
  app.use(express.json({ limit: '6mb' }));

  // Security headers
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Per-IP Rate limiting on /api/*
  app.use('/api', async (req, res, next) => {
    const ip = req.headers['x-forwarded-for']?.toString().split(',')[0]?.trim() || req.ip;
    const rl = await checkRateLimitAsync(ip);
    res.setHeader('X-RateLimit-Remaining', String(rl.remaining));
    if (!rl.allowed) {
      return res.status(429).json({
        error: `Rate limit exceeded. Retry in ${rl.retryAfterSec}s.`
      });
    }
    next();
  });

  app.get('/api/health', (req, res) => {
    const providers = getConfiguredLLMProviders();
    res.json({
      ok: true,
      service: 'BriefReady API',
      storage: 'stateless-no-retention',
      adaptionConfigured: providers.some((p) => p.provider === 'adaption'),
      primaryProvider: providers[0]?.provider || 'rule-engine',
      configuredProviders: providers.map((p) => p.provider),
      timestamp: new Date().toISOString()
    });
  });

  app.post('/api/analyse', async (req, res) => {
    const guard = validateSubmissionGuard(req.body);
    if (!guard.ok) {
      return res.status(guard.status).json({ error: guard.error });
    }

    const parsed = AnalyseRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid request payload.',
        issues: parsed.error.issues
      });
    }

    try {
      const result = await analyzeClientRequest(parsed.data.requestText, {
        projectContext: parsed.data.projectContext || '',
        projectType: parsed.data.projectType || 'general',
        customVagueTerms: parsed.data.customVagueTerms || [],
        suppressedRuleIds: parsed.data.suppressedRuleIds || []
      });
      return res.json(result);
    } catch (err) {
      return res.status(500).json({
        error: 'Analysis failed safely. Please simplify input or try again.'
      });
    }
  });

  app.post('/api/scope-change', (req, res) => {
    const parsed = ScopeChangeRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid scope-change input.'
      });
    }
    const diff = compareScopeChanges(parsed.data.originalRequest, parsed.data.updatedRequest);
    return res.json(diff);
  });

  app.post('/api/compare', (req, res) => {
    const parsed = ScopeChangeRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid compare input.'
      });
    }
    return res.json(compareScopeChanges(parsed.data.originalRequest, parsed.data.updatedRequest));
  });

  app.post('/api/readiness', (req, res) => {
    const parsed = ReadinessRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid readiness payload.'
      });
    }
    const readiness = computeReadinessScore(parsed.data);
    return res.json(readiness);
  });

  app.post('/api/dependencies', (req, res) => {
    const parsed = DependenciesRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid dependencies input.'
      });
    }
    const dependencies = extractDependencies(parsed.data.requestText);
    return res.json({ dependencies });
  });

  app.post('/api/chat', async (req, res) => {
    const parsed = ChatRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid chat payload.'
      });
    }
    try {
      const result = await generateChatReply(parsed.data);
      return res.json(result);
    } catch {
      return res.status(500).json({
        error: 'Chatbot response failed safely. Please try again.'
      });
    }
  });

  // Multi-agent platform endpoints (Email, OAuth, Projects, Calendar, Meetings, Documents/RAG)
  app.all('/api/email', (req, res) => emailHandler(req, res));
  app.all('/api/oauth/:oauthProvider/:oauthAction', (req, res) => {
    req.query = {
      ...req.query,
      oauthProvider: req.params.oauthProvider,
      oauthAction: req.params.oauthAction
    };
    return emailHandler(req, res);
  });
  app.all('/api/projects', (req, res) => projectsHandler(req, res));
  app.all('/api/calendar', (req, res) => calendarHandler(req, res));
  app.all('/api/meetings', (req, res) => meetingsHandler(req, res));
  app.all('/api/documents', (req, res) => documentsHandler(req, res));
  app.all('/api/multimodal', (req, res) => multimodalHandler(req, res));
  app.all('/api/integrations/:integrationAction', (req, res) => {
    req.query = { ...req.query, integrationAction: req.params.integrationAction };
    return emailHandler(req, res);
  });
  app.all('/api/auth/:authAction', (req, res) => {
    req.query = { ...req.query, authAction: req.params.authAction };
    return healthHandler(req, res);
  });

  // Serve built frontend in production
  const distDir = path.resolve(__dirname, '../dist');
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(distDir, 'index.html'), (err) => {
      if (err) res.status(404).send('Run npm run build or use Vite dev server.');
    });
  });

  return app;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT) || 3001;
  const app = createApp();
  app.listen(port, () => {
    console.log(`BriefReady API server listening on http://localhost:${port}`);
  });
}
