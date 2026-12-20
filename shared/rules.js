/**
 * Maintained Rule Lists for BriefReady
 * - Vague terms & relative time expressions (with Tap-to-Answer quick options)
 * - Mixed-language support (Tamil / Tanglish & Hindi / Hinglish in chat requests)
 * - Concrete deliverables & technical requirements
 * - Missing critical planning decisions + Team Libraries by project type
 * - Requirement conflict pairs, scope creep signals & client dependencies
 */

export const VAGUE_TERM_RULES = [
  {
    id: 'vague-modern',
    pattern: /\b(modern|sleek|cutting-edge|next-gen|awesome|cool|clean|fresh|stylish)\b/gi,
    point: 'Visual & Design Direction',
    reason: 'Subjective design adjective used without a style reference, brand guide, or moodboard.',
    question: 'Do you have a design reference, brand guidelines, or 2-3 example sites you like?',
    impactArea: 'Scope',
    priority: 'medium',
    quickOptions: ['Minimal & clean', 'Bold & expressive', 'Corporate / trust-focused']
  },
  {
    id: 'vague-quickly',
    pattern: /\b(quickly|fast|asap|a\.s\.a\.p\.|urgent|urgently|soon|right away|immediately|rush|in no time)\b/gi,
    point: 'Delivery Timeline',
    reason: 'Relative urgency expressed without an exact calendar date, launch window, or milestone schedule.',
    question: 'What is the exact target launch date or milestone deadline?',
    impactArea: 'Deadline',
    priority: 'high',
    quickOptions: ['Within 2 weeks', 'End of this month', 'Flexible (4–6 weeks)']
  },
  {
    id: 'vague-user-friendly',
    pattern: /\b(user-friendly|intuitive|easy\s+to\s+use|seamless|smooth|effortless)\b/gi,
    point: 'Usability & UX Standards',
    reason: 'Usability expectation is subjective without defined user flows, target personas, or accessibility targets.',
    question: 'Who are the primary users and are there specific accessibility (e.g., WCAG) or UX flows required?',
    impactArea: 'Scope',
    priority: 'medium',
    quickOptions: ['Mobile-first consumer UX', 'WCAG AA accessible', 'Admin / power-user flow']
  },
  {
    id: 'vague-simple',
    pattern: /\b(simple|basic|minimalist|easy|lightweight|straightforward)\b/gi,
    point: 'Simplicity & Scope Boundary',
    reason: 'Calling a product "simple" or "basic" is ambiguous without specifying exact screens, workflows, or exclusions.',
    question: 'What exact pages or single core workflow define "simple" for v1?',
    impactArea: 'Scope',
    priority: 'medium',
    quickOptions: ['1-page landing site', 'Single core workflow only', '3-screen starter MVP']
  },
  {
    id: 'vague-scalable',
    pattern: /\b(scalable|enterprise-grade|high performance|super fast|robust|future-proof)\b/gi,
    point: 'Performance & Scale Targets',
    reason: 'No measurable traffic volume, concurrent user target, or latency SLA is specified.',
    question: 'What expected monthly traffic or concurrent user load should the architecture support?',
    impactArea: 'Quote',
    priority: 'medium',
    quickOptions: ['Under 10k visits/mo', '10k–100k visits/mo', 'High-concurrency SLA']
  },
  {
    id: 'vague-affordable',
    pattern: /\b(affordable|cheap|budget-friendly|reasonable price|low cost|minimal budget)\b/gi,
    point: 'Budget Expectations',
    reason: 'Qualitative budget phrasing does not establish a numeric price range or MVP trade-off boundary.',
    question: 'What target budget range is allocated for this phase so scope can be prioritized accurately?',
    impactArea: 'Quote',
    priority: 'high',
    quickOptions: ['Under $1,500 MVP', '$1,500–$5,000', '$5,000+ full build']
  },
  {
    id: 'vague-similar',
    pattern: /\b(like amazon|like uber|like airbnb|similar to|something like|etc\.?|and more|and stuff|whatever works)\b/gi,
    point: 'Unbounded Feature Scope',
    reason: 'Open-ended comparison or catch-all phrasing ("etc.", "and more") leaves feature boundaries undefined.',
    question: 'Which exact features must be included in v1 versus deferred to later phases?',
    impactArea: 'Scope',
    priority: 'high',
    quickOptions: ['Core MVP features only', 'Phase 1 + Phase 2 split', 'Need feature workshop']
  },
  {
    id: 'vague-mobile',
    pattern: /\b(mobile ready|works everywhere|all devices|cross-platform)\b/gi,
    point: 'Device & Browser Matrix',
    reason: 'Does not clarify responsive web vs. native iOS/Android app or supported viewport/browser tiers.',
    question: 'Do you mean a mobile-responsive website, or dedicated iOS/Android native apps?',
    impactArea: 'Quote',
    priority: 'high',
    quickOptions: ['Responsive web only', 'PWA / mobile web', 'Native iOS & Android']
  }
];

/**
 * Mixed-language chat rules (Tanglish / Hinglish / Tamil / Hindi mixed with English)
 */
export const MIXED_LANGUAGE_VAGUE_RULES = [
  {
    id: 'mix-urgency',
    pattern: /(\b(?:seekiram|udane|vegama|jaldi|turant|abhi|fatafat|naalai|naalaiku|indha\s+vaaram|adutha\s+vaaram|kal(?:\s+tak)?|agle\s+hafte)\b|உடனே|விரைவில்|நாளை|அடுத்த\s+வாரம்|जल्दी|तुरंत|कल|अगले\s+हफ्ते)/gi,
    point: 'Delivery Timeline (Mixed-Language)',
    reason: 'Urgency or relative date phrase in Tamil/Hindi/Tanglish/Hinglish without a specific calendar deadline.',
    question: 'Which exact calendar date do you need this delivered by?',
    impactArea: 'Deadline',
    priority: 'high',
    quickOptions: ['Within 1 week', 'Within 2 weeks', 'End of this month']
  },
  {
    id: 'mix-design',
    pattern: /(\b(?:nalla|azhaga|supera|semma|achha|accha|sundar|badhiya|aasan|sulabama|easya|neata|simple-?a)\b|நல்லா|அழகா|சுலபமாக|अच्छा|सुंदर|आसान)/gi,
    point: 'Visual & Quality Direction (Mixed-Language)',
    reason: 'Subjective Tamil/Hindi quality or simplicity adjective used instead of concrete layout or brand references.',
    question: 'Could you share 2-3 reference websites or brand colours you prefer?',
    impactArea: 'Scope',
    priority: 'medium',
    quickOptions: ['Minimal & clean', 'Vibrant & bold', 'Match existing logo']
  },
  {
    id: 'mix-budget',
    pattern: /(\b(?:kammi|sasta|budget\s*evlo|enna\s*rate|kitna\s*kharcha|kitne\s*paise|kam\s*daam)\b|கம்மி|कितना)/gi,
    point: 'Budget Expectations (Mixed-Language)',
    reason: 'Informal cost/budget question or constraint without a clear numeric range.',
    question: 'What budget range are you targeting for v1?',
    impactArea: 'Quote',
    priority: 'high',
    quickOptions: ['Starter MVP budget', 'Standard agency budget', 'Milestone-based quote']
  }
];

export const MIXED_LANGUAGE_FEATURE_RULES = [
  {
    id: 'mix-feat-web',
    pattern: /(\b(?:website\s*pannanum|site\s*venum|website\s*banana|banwana\s*hai|app\s*chahiye)\b|வெப்சைட்|वेबसाइट)/gi,
    point: 'Core Web / App Deliverable (Mixed-Language)',
    category: 'Deliverable',
    task: 'Architect & implement core web/app experience',
    acceptanceCheck: 'Deployed build verified across desktop and mobile viewports'
  },
  {
    id: 'mix-feat-pay',
    pattern: /(\b(?:panam|payment\s*venum|upi\s*venum|paisa\s*lena|razorpay\s*chahiye)\b|பணம்|पेमेंट)/gi,
    point: 'Payment Integration (Mixed-Language)',
    category: 'Integration',
    task: 'Integrate payment gateway & UPI/card checkout flow',
    acceptanceCheck: 'Verified sandbox payment completes and updates order state'
  },
  {
    id: 'mix-feat-login',
    pattern: /(\b(?:login\s*venum|account\s*venum|login\s*chahiye|sign\s*in\s*hona)\b|லாகின்|लॉगिन)/gi,
    point: 'User Login & Accounts (Mixed-Language)',
    category: 'Feature',
    task: 'Implement user authentication and protected session routes',
    acceptanceCheck: 'Users can register, sign in, and manage their session securely'
  }
];

export const DATE_PATTERNS = [
  /\b(\d{4}-\d{2}-\d{2})\b/g,
  /\b(\d{1,2}[\/\-]\d{1,2}(?:[\/\-]\d{2,4})?)\b/g,
  /\b((?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s*\d{4})?)\b/gi,
  /\b(in\s+\d+\s+(?:days?|weeks?|months?)|by\s+(?:next\s+)?(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|end of (?:week|month|quarter))|q[1-4]\s*\d{4})\b/gi
];

export const CONFIRMED_FEATURE_RULES = [
  {
    id: 'feat-website',
    pattern: /\b(website|web\s*app|web\s*platform|landing\s*page|site|portal|e-?commerce\s*store|saas\s*platform|dashboard)\b/gi,
    point: 'Core Web Deliverable',
    category: 'Deliverable',
    task: 'Architect & implement responsive web application shell and navigation',
    acceptanceCheck: 'Deployed web build passes core routing and viewport checks on desktop & mobile'
  },
  {
    id: 'feat-mobile-app',
    pattern: /\b(mobile\s*app|ios\s*app|android\s*app|react\s*native|flutter\s*app)\b/gi,
    point: 'Mobile Application',
    category: 'Deliverable',
    task: 'Build mobile application screens, state layer, and store-ready bundle',
    acceptanceCheck: 'App runs cleanly on target iOS/Android simulators and passes smoke tests'
  },
  {
    id: 'feat-login',
    pattern: /\b(login|sign\s*in|sign\s*up|authentication|auth|user\s*accounts?|oauth|sso|2fa|password\s*reset)\b/gi,
    point: 'User Authentication & Login',
    category: 'Feature',
    task: 'Implement authentication flow, session security, and protected route guards',
    acceptanceCheck: 'Users can register, log in, log out, and access only authorized views'
  },
  {
    id: 'feat-payment',
    pattern: /\b(payment|payments|checkout|stripe|paypal|razorpay|billing|subscriptions?|invoicing)\b/gi,
    point: 'Payment & Checkout Integration',
    category: 'Integration',
    task: 'Integrate payment gateway SDK, server-side webhook verification, and receipt flow',
    acceptanceCheck: 'Test transaction succeeds, webhook updates order status, and failure states are handled'
  },
  {
    id: 'feat-admin',
    pattern: /\b(admin\s*panel|admin\s*dashboard|cms|content\s*management|backoffice|analytics\s*dashboard)\b/gi,
    point: 'Admin / Management Dashboard',
    category: 'Feature',
    task: 'Create role-protected admin interface with CRUD controls and data tables',
    acceptanceCheck: 'Admin user can view, create, update, and export records with role enforcement'
  },
  {
    id: 'feat-booking',
    pattern: /\b(booking|appointment|calendar|scheduling|reservation|slot\s*picker)\b/gi,
    point: 'Booking & Scheduling System',
    category: 'Feature',
    task: 'Build availability calendar, slot locking, and confirmation notifications',
    acceptanceCheck: 'Users can reserve open slots without double-booking conflicts'
  },
  {
    id: 'feat-search',
    pattern: /\b(search|filter|filtering|sorting|catalog|product\s*listing)\b/gi,
    point: 'Search & Filtering',
    category: 'Feature',
    task: 'Implement indexed search queries and multi-facet filtering UI',
    acceptanceCheck: 'Search queries and filter combinations return accurate results under 300ms'
  },
  {
    id: 'feat-notifications',
    pattern: /\b(email\s*notifications?|push\s*notifications?|sms|alerts?|automated\s*emails?)\b/gi,
    point: 'Automated Notifications',
    category: 'Integration',
    task: 'Configure transactional notification templates and delivery triggers',
    acceptanceCheck: 'Trigger events dispatch verified test notifications without silent failures'
  },
  {
    id: 'feat-ai',
    pattern: /\b(ai\s*chatbot|chatbot|ai\s*assistant|llm|recommendations?|ai\s*powered|openai)\b/gi,
    point: 'AI / Intelligent Feature',
    category: 'Feature',
    task: 'Build server-side AI wrapper with schema validation and fallback handling',
    acceptanceCheck: 'AI responses respect prompt guardrails and gracefully degrade if API fails'
  },
  {
    id: 'feat-3d',
    pattern: /\b(3d|webgl|three\.js|interactive\s*3d|3d\s*viewer|3d\s*model)\b/gi,
    point: 'Interactive 3D Experience',
    category: 'UI / Visual',
    task: 'Build hardware-accelerated Three.js scene with responsive fallback',
    acceptanceCheck: '3D canvas renders at 60fps on desktop and degrades cleanly on low-power devices'
  },
  {
    id: 'feat-api',
    pattern: /\b(api\s*integration|rest\s*api|webhook|crm\s*sync|erp\s*integration|third-party\s*integration)\b/gi,
    point: 'External API / System Integration',
    category: 'Integration',
    task: 'Implement typed API client, retry strategy, and error telemetry',
    acceptanceCheck: 'Integration sync passes mock and sandbox contract tests'
  },
  {
    id: 'feat-multilang',
    pattern: /\b(multi-?language|localization|i18n|spanish|french|arabic|translations?)\b/gi,
    point: 'Multi-Language / Localization',
    category: 'Feature',
    task: 'Externalize UI copy into locale dictionaries and language switcher',
    acceptanceCheck: 'Switching locales updates all primary UI routes without layout overflow'
  }
];

export const MISSING_DECISION_CHECKS = [
  {
    id: 'miss-pages',
    decision: 'Number of Pages / Screens',
    category: 'Scope',
    impact: 'high',
    satisfiedBy: /\b(\d+\s*(?:pages?|screens?|views?|sections?)|single[- ]page|one[- ]page|multi[- ]page|home,\s*about|landing\s*page\s*only)\b/i,
    reason: 'Exact page or screen count is not specified; effort scales directly with page count.',
    question: 'How many pages or core screens are needed in this initial release?',
    quickOptions: ['1-page landing site', '3–5 core pages', '6+ multi-screen app']
  },
  {
    id: 'miss-content',
    decision: 'Content & Asset Ownership',
    category: 'Ownership',
    impact: 'high',
    satisfiedBy: /\b(we\s*(?:will|'ll)\s*provide\s*(?:copy|content|text|images|assets|photos)|copywriting\s*included|you\s*write\s*the\s*copy|client\s*supplies\s*content|brand\s*kit\s*ready)\b/i,
    reason: 'Does not specify who writes copy, provides product images, or supplies brand assets.',
    question: 'Who provides the final text copy, photography, and brand assets (client or team)?',
    quickOptions: ['Client supplies copy & assets', 'Team writes copy & sources media', 'Placeholder content for v1']
  },
  {
    id: 'miss-deadline',
    decision: 'Exact Target Delivery Date',
    category: 'Deadline',
    impact: 'high',
    satisfiedBy: /\b(\d{4}-\d{2}-\d{2}|\d{1,2}[\/\-]\d{1,2}(?:[\/\-]\d{2,4})?|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2}|by\s+(?:monday|tuesday|wednesday|thursday|friday)|in\s+\d+\s+(?:weeks?|months?))\b/i,
    reason: 'No concrete launch date or milestone review calendar is confirmed.',
    question: 'What is the target delivery date and preferred milestone review cadence?',
    quickOptions: ['2 weeks from kickoff', '4 weeks with weekly check-ins', '6+ weeks staged rollout']
  },
  {
    id: 'miss-hosting',
    decision: 'Hosting, Domain & Deployment Ownership',
    category: 'Technical',
    impact: 'medium',
    satisfiedBy: /\b(vercel|netlify|aws|azure|gcp|heroku|digitalocean|shopify|webflow|wordpress|our\s*own\s*server|we\s*have\s*hosting|domain\s*registered)\b/i,
    reason: 'Hosting platform, domain ownership, and post-launch maintenance responsibility are unstated.',
    question: 'Where will the project be hosted and who owns the domain/infrastructure accounts?',
    quickOptions: ['Vercel + client-owned domain', 'Client AWS / cloud account', 'Managed hosting setup needed']
  },
  {
    id: 'miss-done',
    decision: 'Acceptance Criteria & Sign-off Process',
    category: 'Scope',
    impact: 'medium',
    satisfiedBy: /\b(acceptance\s*criteria|definition\s*of\s*done|uat|sign-?off\s*by|approved\s*when|success\s*metric)\b/i,
    reason: 'Definition of done, QA expectations, and final client sign-off criteria are missing.',
    question: 'What acceptance criteria or UAT checks define final completion and sign-off?',
    quickOptions: ['Staging UAT + mobile check', 'Core user-flow checklist', 'Written client sign-off']
  },
  {
    id: 'miss-revisions',
    decision: 'Revision Rounds & Change Policy',
    category: 'Quote',
    impact: 'medium',
    satisfiedBy: /\b(\d+\s*revisions?|two\s*rounds|three\s*rounds|revision\s*limit)\b/i,
    reason: 'Number of included design/build revision rounds is not established.',
    question: 'How many rounds of design and functional revisions should be included in the quote?',
    quickOptions: ['2 revision rounds included', '3 revision rounds included', 'Hourly change orders after v1']
  },
  {
    id: 'miss-payment-provider',
    decision: 'Payment Provider & Methods (Conditional)',
    category: 'Technical',
    impact: 'high',
    onlyWhenMatch: /\b(payment|payments|checkout|billing|subscriptions?|panam|upi)\b/i,
    satisfiedBy: /\b(stripe|paypal|razorpay|square|apple\s*pay|google\s*pay|upi|credit\s*card\s*via)\b/i,
    reason: 'Payment is requested, but the payment gateway, currencies, and payout flow are unspecified.',
    question: 'Which payment provider (e.g., Stripe, Razorpay, PayPal) and currencies must be supported?',
    quickOptions: ['Stripe (cards + wallets)', 'Razorpay / UPI (INR)', 'PayPal + Stripe']
  },
  {
    id: 'miss-auth-method',
    decision: 'Authentication Method & Roles (Conditional)',
    category: 'Technical',
    impact: 'medium',
    onlyWhenMatch: /\b(login|sign\s*in|authentication|auth|user\s*accounts?)\b/i,
    satisfiedBy: /\b(google\s*login|oauth|email\s*and\s*password|magic\s*link|sso|saml|roles?:)\b/i,
    reason: 'Login is mentioned, but auth methods (email/password, OAuth, SSO) and user roles are not stated.',
    question: 'Which login methods (email/password, Google OAuth, SSO) and user roles are required?',
    quickOptions: ['Email/password + Google OAuth', 'Magic link login', 'Email/password + Admin role']
  }
];

/**
 * Team Libraries: Shared vague-word & required-decision presets by project type (Future Scope)
 */
export const PROJECT_TYPE_LIBRARIES = {
  general: {
    id: 'general',
    label: 'General Web / Agency',
    extraVagueWords: [],
    extraRequiredDecisions: []
  },
  ecommerce: {
    id: 'ecommerce',
    label: 'E-Commerce Store',
    extraVagueWords: ['storefront', 'full shop', 'catalog'],
    extraRequiredDecisions: [
      {
        id: 'miss-ecom-sku',
        decision: 'Initial Product SKU Count & Variants',
        category: 'Scope',
        impact: 'high',
        satisfiedBy: /\b(\d+\s*(?:products?|skus?|items?)|catalog\s*size)\b/i,
        reason: 'Product catalog size, variants, and inventory import format are unspecified.',
        question: 'How many products/SKUs will launch in v1 and who prepares the CSV/images?',
        quickOptions: ['Under 25 SKUs (client CSV)', '25–150 SKUs', '150+ SKUs / ERP sync']
      },
      {
        id: 'miss-ecom-shipping',
        decision: 'Shipping Zones & Tax Rules',
        category: 'Technical',
        impact: 'high',
        satisfiedBy: /\b(shipping\s*zones?|flat\s*rate\s*shipping|gst|vat|tax\s*rules?)\b/i,
        reason: 'Shipping carriers, regional rates, and tax/GST calculation rules are missing.',
        question: 'Which shipping regions, carriers, and tax/GST rules apply at checkout?',
        quickOptions: ['Domestic flat-rate + GST', 'International carrier rates', 'Digital delivery only']
      }
    ]
  },
  saas: {
    id: 'saas',
    label: 'SaaS / Web App',
    extraVagueWords: ['multi-tenant', 'enterprise ready'],
    extraRequiredDecisions: [
      {
        id: 'miss-saas-roles',
        decision: 'User Roles & Permission Matrix',
        category: 'Scope',
        impact: 'high',
        satisfiedBy: /\b(roles?:|rbac|admin\s*and\s*member|permissions?\s*matrix)\b/i,
        reason: 'SaaS applications require explicit role boundaries (owner, admin, member, viewer).',
        question: 'What distinct user roles and permission levels are needed in v1?',
        quickOptions: ['Admin + Standard Member', 'Owner + Admin + Viewer', 'Full custom RBAC']
      },
      {
        id: 'miss-saas-billing',
        decision: 'Subscription Tiers & Trial Logic',
        category: 'Quote',
        impact: 'medium',
        satisfiedBy: /\b(free\s*trial|pricing\s*tiers?|monthly\s*and\s*annual|freemium)\b/i,
        reason: 'Pricing plan tiers, trial duration, and seat-based vs flat billing are not specified.',
        question: 'Are there subscription tiers, free trials, or seat-based limits required?',
        quickOptions: ['Monthly flat tier', '14-day free trial + Pro plan', 'Per-seat pricing']
      }
    ]
  },
  mobile: {
    id: 'mobile',
    label: 'Mobile App (iOS / Android)',
    extraVagueWords: ['native feel', 'offline support'],
    extraRequiredDecisions: [
      {
        id: 'miss-mob-stores',
        decision: 'App Store & Play Store Developer Accounts',
        category: 'Ownership',
        impact: 'high',
        satisfiedBy: /\b(apple\s*developer|play\s*console|testflight|our\s*store\s*account)\b/i,
        reason: 'Store review compliance and developer account ownership are unstated.',
        question: 'Does the client own the Apple Developer and Google Play Console accounts?',
        quickOptions: ['Client owns both accounts', 'Need setup help', 'Internal / TestFlight only']
      }
    ]
  },
  landing: {
    id: 'landing',
    label: 'Marketing / Landing Page',
    extraVagueWords: ['high converting', 'viral'],
    extraRequiredDecisions: [
      {
        id: 'miss-land-analytics',
        decision: 'Analytics, Pixel & Lead Capture Destination',
        category: 'Technical',
        impact: 'medium',
        satisfiedBy: /\b(ga4|google\s*analytics|meta\s*pixel|hubspot|mailchimp|crm)\b/i,
        reason: 'Where lead forms submit (email, CRM, HubSpot) and tracking pixels are unspecified.',
        question: 'Where should contact form leads be sent, and which analytics pixels are required?',
        quickOptions: ['Email inbox + GA4', 'HubSpot / CRM webhook', 'Mailchimp + Meta Pixel']
      }
    ]
  }
};

export const CONFLICT_PAIRS = [
  {
    id: 'conf-size-vs-complex',
    title: 'Minimal Scope vs. Complex Platform Features',
    description: 'Request calls the build "simple", "small", or "1-page", while simultaneously requesting multi-role, e-commerce, or enterprise features.',
    patternA: /\b(simple\s*(?:website|site|page)|just\s*a\s*(?:basic|quick|small)\s*(?:site|page|app)|one[- ]page|landing\s*page\s*only|minimal\s*mvp)\b/i,
    patternB: /\b(marketplace|multi-?vendor|erp|custom\s*crm|full\s*e-?commerce|social\s*network|real-?time\s*chat|10\+\s*pages|complex\s*workflows?)\b/i,
    severity: 'high'
  },
  {
    id: 'conf-speed-vs-custom',
    title: 'Compressed Timeline vs. Heavy Custom Engineering',
    description: 'Urgent deadline language conflicts with custom integrations, 3D graphics, or multi-platform deliverables.',
    patternA: /\b(asap|this\s*week|by\s*tomorrow|within\s*2\s*days|by\s*friday|quickly|in\s*a\s*few\s*days)\b/i,
    patternB: /\b(custom\s*3d|native\s*ios\s*and\s*android|payment\s*and\s*admin|erp\s*integration|ai\s*training|from\s*scratch\s*backend)\b/i,
    severity: 'high'
  },
  {
    id: 'conf-budget-vs-enterprise',
    title: 'Low Budget Signal vs. Enterprise Expectations',
    description: 'Budget constraint phrases conflict with enterprise-grade reliability, unlimited revisions, or multi-system scope.',
    patternA: /\b(cheap|tiny\s*budget|low\s*cost|free|minimal\s*budget|under\s*\$?\d{2,3}\b)\b/i,
    patternB: /\b(enterprise-?grade|99\.99%|unlimited\s*revisions?|custom\s*ai|full\s*platform|dedicated\s*support)\b/i,
    severity: 'high'
  },
  {
    id: 'conf-fixed-vs-evolving',
    title: 'Fixed Price Expectation vs. Unfinalized Requirements',
    description: 'Client requests a fixed quote while noting requirements are still evolving or TBD.',
    patternA: /\b(fixed\s*price|exact\s*quote|final\s*cost|firm\s*estimate)\b/i,
    patternB: /\b(figure\s*out\s*later|tbd|not\s*sure\s*yet|might\s*change|as\s*we\s*go)\b/i,
    severity: 'medium'
  }
];

export const SCOPE_CREEP_RULES = [
  {
    id: 'creep-unlimited',
    signal: 'Open-Ended Revision Language',
    pattern: /\b(unlimited\s*(?:revisions?|changes?|tweaks?)|until\s*we(?:'re|\s*are)\s*100%\s*happy|keep\s*tweaking|as\s*many\s*changes)\b/gi,
    explanation: 'Uncapped revisions can double delivery hours without a defined revision cap or change-order rate.',
    severity: 'high'
  },
  {
    id: 'creep-catchall',
    signal: 'Catch-All Scope Phrasing',
    pattern: /\b(etc\.?|and\s*so\s*on|and\s*whatever\s*else|plus\s*anything\s*else|and\s*more\s*features?)\b/gi,
    explanation: 'Open-ended tails invite unquoted features to be treated as part of the original agreement.',
    severity: 'medium'
  },
  {
    id: 'creep-evolving',
    signal: 'Mid-Build Requirement Fluidity',
    pattern: /\b(we(?:'ll|\s*will)\s*add\s*more\s*later|decide\s*along\s*the\s*way|figure\s*it\s*out\s*as\s*we\s*go|might\s*pivot)\b/gi,
    explanation: 'Deferring core decisions into active development increases rework and timeline risk.',
    severity: 'high'
  },
  {
    id: 'creep-extras',
    signal: 'Bundled Post-Launch / Unscoped Extras',
    pattern: /\b(ongoing\s*support|free\s*maintenance|seo\s*and\s*marketing|social\s*media\s*setup|logo\s*design\s*too)\b/gi,
    explanation: 'Adjacent disciplines (SEO, branding, ongoing maintenance) should be explicitly priced or excluded.',
    severity: 'medium'
  }
];

export const DEPENDENCY_RULES = [
  {
    id: 'dep-assets',
    dependency: 'Brand Guidelines, Logo & Media Assets',
    owner: 'Client',
    pattern: /\b(logo|brand\s*assets?|brand\s*guide|photos?|images?|videos?|copy|content|text)\b/i,
    deadlineCondition: 'Required before UI design lock & page assembly; does not predict delivery delay.'
  },
  {
    id: 'dep-payment-keys',
    dependency: 'Merchant Account & Payment API Credentials',
    owner: 'Client',
    pattern: /\b(payment|payments|stripe|paypal|razorpay|checkout|billing)\b/i,
    deadlineCondition: 'Client must verify KYC and supply sandbox/live keys prior to checkout UAT.'
  },
  {
    id: 'dep-domain-host',
    dependency: 'Domain DNS & Hosting Account Access',
    owner: 'Client',
    pattern: /\b(domain|dns|hosting|server|vercel|aws|cloud|go\s*live|launch)\b/i,
    deadlineCondition: 'DNS/hosting credentials needed at least 48h prior to production cutover.'
  },
  {
    id: 'dep-thirdparty-api',
    dependency: 'Third-Party API Docs & Sandbox Credentials',
    owner: 'Shared',
    pattern: /\b(api\s*integration|crm|erp|webhook|third-party|sso|oauth)\b/i,
    deadlineCondition: 'Integration timeline depends on sandbox access and vendor endpoint documentation.'
  },
  {
    id: 'dep-legal',
    dependency: 'Privacy Policy, Terms & Compliance Copy',
    owner: 'Client',
    pattern: /\b(privacy\s*policy|terms|gdpr|hipaa|compliance|cookie\s*banner|login|payment)\b/i,
    deadlineCondition: 'Legal text must be approved by client before public launch.'
  },
  {
    id: 'dep-deadline-gate',
    dependency: 'Client Input Gating Launch Deadline',
    owner: 'Client',
    pattern: /\b(depends\s*on\s*(?:our|client|team|us|you)|once\s*(?:we|i|you)\s*(?:send|share|provide|approve)|after\s*(?:we|client)\s*(?:send|share|finalize)|waiting\s*(?:on|for)\s*(?:client|feedback|approval|content|keys))\b/i,
    deadlineCondition: 'Target delivery timeline depends directly on timely receipt of this client input/approval.'
  }
];
