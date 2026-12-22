# BriefReady

**AI-Powered Project Requirement Clarification Platform by Team CODENOVA**

**Live Website:** [https://briefready-codenova.vercel.app](https://briefready-codenova.vercel.app)

BriefReady converts vague or incomplete client messages into structured, editable project briefs backed by verifiable source evidence. It separates confirmed requirements from ambiguous wording and missing planning decisions—without presenting guesses as facts.

---

## Team & Contributions

- **Team Name:** CODENOVA

| Member | Key Contributions (per repository history) |
| :--- | :--- |
| **Sushmidha M** | Core BriefReady rule engine & `QuoteGuard` verifier, Vue 3 + Three.js 3D UI & split-container Auth page, Client Clarification Comms Hub (WhatsApp, Gmail Web/OAuth, `mailto:`, Discord), Adaption Tanglish LLM wrapper + dataset exporter, evaluation benchmark, OAuth scope separation, 6-app Integrations focus, auto Google Meet link support, and deployment. |
| **Sarathy V** | Supabase cloud persistence (`api/data.js`, RLS migration & `workspaceStore` sync), serverless API consolidation (`api/tools.js` & `vercel.json` rewrites), security hardening (`tests/security.test.js`, CSRF OAuth state, production encryption key checks, brute-force rate limiting), `JourneyBar`, dashboard/navigation refinements, and `docs/architecture-adaption` diagram (commit `49eafff`). |

> *Note: Please verify and update individual contribution wording as needed for your event's individual submission form.*

---

## Table of Contents
- [Team & Contributions](#team--contributions)
- [Overview](#overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [API Reference](#api-reference)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Security & Responsible AI](#security--responsible-ai)
- [Deployment (Vercel)](#deployment-vercel)

---

## Overview

Freelancers, small agencies, and engineering teams regularly receive incomplete client messages such as:

> *"Build a modern website quickly with login and payment."*

Estimating from incomplete input leads to scope disputes and rework. BriefReady solves this through an evidence-first workflow:

1. **Paste Request** — Keeps the original client message visible alongside the analysis.
2. **Evidence Classification** — Separates statements into **Confirmed** (with exact source quote), **Unclear** (ambiguous wording or relative timelines), and **Missing Decisions** (planning gaps never fabricated as requirements).
3. **Interactive Clarification & Editing** — Resolves gaps via a guided clarification agent, AI copilot chat, editable draft brief, and deliverables checklist.
4. **Readiness & Risk Telemetry** — Calculates a transparent rule-based Ready-to-Quote score.
5. **Export** — Copies or downloads the verified brief as Markdown, JSON, or Print/PDF without requiring an account.

---

## Features

### Core Workflow
- **Side-by-Side Source Highlighter**: Highlights confirmed quotes, unclear expressions, and scope signals directly inside the original client message.
- **Three-State Evidence Labels**:
  - **Confirmed**: Explicitly stated by the client with a verified verbatim quote.
  - **Unclear**: Subjective terms (`"modern"`, `"quickly"`, `"ASAP"`, `"user-friendly"`, etc.) flagged with explanations.
  - **Missing Decisions**: Absent scope, ownership, timeline, hosting, or payment-provider decisions marked explicitly as gaps.
- **Editable Brief & Deliverables Checklist**: Edit project title, summary, assumptions guard, and add/remove/toggle deliverables.
- **Prioritised Clarification Questions**: Ranked by impact on **Scope**, **Quote**, and **Deadline**.
- **No-Account Export**: Copy to clipboard or download `.md`, `.json`, or printable PDF.

### Advanced Capabilities & 3D Interface
- **Evidence Quote Guard** (`shared/quoteGuard.js`): Verifies every displayed quote against the original client text and strips unverified citations.
- **Interactive 3D Experience** (Three.js):
  - **3D Hero Core**: Interactive cobalt-and-lime WebGL sculpture with pointer orbit and pulse interaction.
  - **3D Readiness & Risk Orb**: Live polyhedral telemetry core reflecting `Ready to Quote`, `Needs Clarification`, and `High Scope Risk`.
  - **3D Traceability Constellation**: Drag-to-rotate 3D node graph connecting Confirmed Requirements → Implementation Tasks → Acceptance Checks.
- **BriefReady Copilot Chatbot** (`POST /api/chat`): Floating chat assistant that analyses pasted client messages inline, explains score deductions, and drafts client clarification emails.
- **Requirement Conflict Detector**: Flags contradictory client statements and displays both source quotes side-by-side.
- **Scope Creep Early Warning**: Detects open-ended revision language (`"unlimited revisions"`) and catch-all tails (`"etc."`).
- **Scope Change Tracker** (`POST /api/scope-change`): Compares an updated client reply against the original request and marks items as `Added`, `Removed`, or `Changed` with dual quotes.
- **Client Dependencies & Deadline Check** (`POST /api/dependencies`): Lists stated or implied dependencies, owners (`Client`, `Team`, `Shared`), and deadline gate conditions.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | Vue 3, Vite, Pinia, Tailwind CSS v4, Three.js, Lucide Icons |
| **Backend** | Node.js, Express (`server/index.js`) & Vercel Serverless (`api/*.js`) |
| **Validation** | Zod (`shared/schemas.js`) + Evidence Quote Guard (`shared/quoteGuard.js`) |
| **AI / Rules Engine** | Deterministic rule engine (`shared/rules.js`, `shared/analyzer.js`) + optional free-tier LLM wrapper (Adaption / Groq) |
| **Testing** | Vitest (`tests/*.test.js`) |

---

## API Reference

| Endpoint | Method | Purpose |
| :--- | :--- | :--- |
| `/api/health` | `GET` | Service health and stateless storage check |
| `/api/analyse` | `POST` | Classifies request, verifies quotes, builds draft brief, checklist, questions, conflicts, dependencies, and readiness |
| `/api/scope-change` (alias `/api/compare`) | `POST` | Compares original request vs. updated reply and returns `Added`, `Removed`, `Changed` items with verified quotes |
| `/api/readiness` | `POST` | Computes rule-based Readiness Score (`0–100`), status, and risk deductions |
| `/api/dependencies` | `POST` | Extracts stated or implied client/team dependencies and deadline conditions |
| `/api/chat` | `POST` | Conversational copilot for analysing requests, summarizing gaps, and drafting client emails |

---

## Project Structure

```text
BriefReady/
├── api/                    # Vercel serverless REST functions
│   ├── analyse.js
│   ├── chat.js
│   ├── dependencies.js
│   ├── readiness.js
│   └── scope-change.js
├── server/                 # Local/production Express server & rate limiter
│   ├── index.js
│   └── rateLimit.js
├── shared/                 # Shared schemas, rules, Quote Guard, analyzer & chatbot
│   ├── analyzer.js
│   ├── chatbot.js
│   ├── quoteGuard.js
│   ├── rules.js
│   └── schemas.js
├── src/                    # Vue 3 + Vite + Three.js frontend
│   ├── components/         # 3D scenes, workspace panels, modals & chatbot
│   ├── stores/briefStore.js
│   ├── App.vue
│   └── main.js
├── tests/                  # Vitest unit & API integration tests
│   ├── analyzer.test.js
│   ├── endpoints.test.js
│   └── quoteGuard.test.js
├── package.json
├── vercel.json
└── vite.config.js
```

---

## Getting Started

### Prerequisites
- Node.js 22.9+ and npm (`npm run dev` / `npm start` load `.env` automatically via `--env-file-if-exists`)

### Installation
```bash
npm install
```

### Run Development Servers (API + Vite)
```bash
npm run dev
```
- Frontend dev server: `http://localhost:5173`
- Backend API server: `http://localhost:3001`

### Run Production Build & Server
```bash
npm run build
npm start
```
Serves the built app and API together at `http://localhost:3001`.

### Run Tests
```bash
npm test
```

---

## Environment Variables

BriefReady runs out of the box using its deterministic rule engine with zero API keys required. Optionally configure server-side credentials for live LLM enrichment, distributed KV rate limiting, or OAuth:

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `PORT` | No | `3001` | Port for the Express server |
| `ADAPTION_API_KEY` | No | — | Primary **Adaption** key (`pt_live_…`) |
| `ADAPTION_MODEL` | No | `gemma-4-31b-it` | Adaption hosted model (list yours via `GET /api/v1/models`) |
| `GROQ_MODEL` | No | `openai/gpt-oss-20b` | Groq fallback model |
| `ADAPTION_ENDPOINT` | No | `https://api.prod.adaptionlabs.ai/api/v1/chat/completions` | Adaption OpenAI-compatible chat completions URL |
| `GROQ_API_KEY` | No | — | Optional free-tier Groq fallback (`shared/llm.js`) and Whisper speech-to-text |
| `UPSTASH_REDIS_REST_URL` / `TOKEN` | No | — | Optional Upstash Redis / Vercel KV REST credentials for hashed-IP rate limiting |

---

## AI Use, Privacy Limits & Known Limits (Disclosures)

### AI Use Disclosure
- **Adaption Tanglish Architecture & Hybrid Pipeline**: BriefReady pairs an offline **Adaption (Adaptive Data → Together AI LoRA)** Tanglish dataset/training pipeline (`scripts/export-tanglish-dataset.mjs`) with an online `shared/llm.js` wrapper (Adaption primary, free-tier Groq fallback fallback) feeding `LLMExtractionSchema` Zod validation BEFORE merging and our deterministic rule baseline (`shared/rules.js`, `shared/analyzer.js`).
- **Evidence Quote Guard**: Every quote returned by rules or an LLM is verified verbatim against the source request (`shared/quoteGuard.js`). Unverified quotes or malformed LLM outputs are rejected before display/merging.
- **Multimodal Extraction**: Screenshot/scanned-PDF OCR uses browser-side `tesseract.js` (server-side vision is not used); voice transcription uses free-tier Groq Whisper and fails transparently (`503`) when no speech key is set.
- **AI Assistance**: Built with Vue 3, Three.js, Pinia, Tailwind CSS, Zod, `diff`, `tesseract.js`, `unpdf`, `mammoth`, and Vitest, with AI coding assistance used during development.

### Privacy & Security Limits
- **Stateless Requests**: Pasted client messages are not persisted on the server database; auto-saved drafts and workspace items are stored locally in the user's browser (`localStorage`).
- **Third-Party LLM Transfer**: When `ADAPTION_API_KEY` or `GROQ_API_KEY` is configured on the server, submitted request text is sent to that LLM provider for extraction—users are advised to redact sensitive PII.
- **Rate Limiting & OAuth**: `server/rateLimit.js` stores SHA-256 hashed IPs only (`br:rl:<hash>`); OAuth integration tokens stay server-side in AES-256-GCM encrypted HTTP-only cookies.
- **Human-in-the-Loop Control**: Every label, deliverable, clarification message, email, Slack/Discord message, or calendar write requires explicit user confirmation.

### Known Limits
- **Rule vs. Live LLM Boundaries**: Without a live server LLM key configured, extraction relies on pattern rules (`shared/rules.js`) and may miss deeply implicit domain context outside built-in English and Tanglish/Hinglish rules.
- **Live Cloud Secrets & Human Evaluation**: Automated tests verify Adaption/Groq and Upstash KV paths with mocked responses unless real keys are added in Vercel Project Environment Variables; external human participant surveys/interviews must be collected separately and are not simulated in code.

---

## Automated Evaluation Benchmark (`scripts/run-evaluation.mjs`)

Measured directly across the 20-request annotated benchmark (`node scripts/run-evaluation.mjs`) and full test suite (`npm test`: **11/11 files, 50/50 tests passing**):

| Metric | Target | Measured Benchmark Result |
| :--- | :--- | :--- |
| Quote Accuracy (verbatim source match) | `100%` | `100%` (`82 / 82` verified quotes) |
| Missing-Decision Coverage | `>= 80%` | `100%` (`39 / 39` expected gaps detected) |
| Vague-Term Coverage | `>= 80%` | `100%` (`22 / 22` vague terms flagged) |
| False-Confirmed Rate | `< 5%` | `0%` (`0 / 59` confirmed items unverified or vague) |
| Readiness Status Agreement | `>= 80%` | `95%` (`19 / 20` matching readiness status) |
| Time to Question List | `~ 1 min` | `14.8 ms` total (`0.74 ms` avg per request) |

*Note: Human participant studies (freelancer survey responses, interviews, and manual triage baseline sessions) are external empirical activities and are not fabricated by automated scripts.*

---

## Key Improvements & Roadmap

### Key Improvements Delivered
1. **Evidence Quote Guard & Hybrid Validation**: Every quote is checked verbatim against the original client message (`shared/quoteGuard.js`); optional LLM outputs pass strict Zod validation (`LLMExtractionSchema`) before merging.
2. **Frictionless, Zero-Cost Client Follow-Up**: Supports both OAuth integrations (Gmail, Google Calendar, Google Drive, Google Meet, GitHub, Discord) and **\$0 zero-OAuth workflows** (`Open in Gmail`, `Email App / mailto:`, `Open in WhatsApp`, Google Calendar prefill, and `New Meet` links).
3. **Security, Reliability & Auto Google Meet**: Separated basic Google Sign-In scopes (`openid email profile`) from Workspace scopes, trimmed the `br_oauth` cookie under 4 KB, added `conferenceData` auto Google Meet link generation in Calendar, CSRF-protected OAuth state, hashed-IP rate limiting, and Supabase RLS persistence.

### Accessibility & Realistic Roadmap
- **Accessibility**: Semantic form labels, `role="alert"` validation messages, `aria-label` toggles on password visibility and carousel controls, keyboard-accessible buttons, and high-contrast Midnight/Cobalt/Lime palette.
- **Planned Next Steps**:
  - Public Google OAuth verification (dropping restricted `gmail.readonly` in favor of sensitive-only scopes for zero-warning public Workspace connects).
  - Full WCAG contrast/screen-reader audit and keyboard-shortcut workflow navigation.
  - Real-world freelancer pilot study comparing manual triage time vs. BriefReady.
  - Optional server-side transactional email sending (e.g., Resend free tier) for teams without Google OAuth.

---

## Deployment (Vercel)

The repository includes [vercel.json](vercel.json) and 10 serverless functions under `api/` (the small analysis tools are merged into `api/tools.js` and exposed at `/api/scope-change`, `/api/compare`, `/api/readiness` and `/api/dependencies` through `vercel.json` rewrites):

1. Import `sushmidha06/BriefReady_CodeNova` in the Vercel Dashboard (or run `vercel --prod --yes` locally).
2. Build Command: `npm run build`
3. Output Directory: `dist`
4. **Required:** set `TOKEN_ENCRYPTION_KEY` (long random string, e.g. `openssl rand -hex 32`); the server refuses to encrypt cookies in production without it. Optionally add `ADAPTION_API_KEY` and/or `GROQ_API_KEY` (free tier) and `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` in Vercel Project Environment Variables.

## Cloud sync (Supabase)

Signed-in users' workspace (projects, tasks, briefs, clients, etc.) is saved to Supabase table `workspace_records` through `/api/data` (server-side only). Guests stay local-only; pasted request text is analysed statelessly. Users can wipe their cloud data with the `wipe` action (`deleteCloudData()` in the store).

| Variable | Purpose |
| --- | --- |
| `SUPABASE_URL` | Project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server-only** key. Never expose in the frontend or a `VITE_` var |

The table has RLS enabled with no policies, and anon/authenticated roles are revoked, so only the server can access it. Schema: `supabase/migrations/`. Set both variables in Vercel too.
