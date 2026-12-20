# BriefReady

**AI-Powered Project Requirement Clarification Platform**

BriefReady converts vague or incomplete client messages into structured, editable project briefs backed by verifiable source evidence. It separates confirmed requirements from ambiguous wording and missing planning decisions—without presenting guesses as facts.

---

## Table of Contents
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
| **AI / Rules Engine** | Deterministic rule engine (`shared/rules.js`, `shared/analyzer.js`) + optional OpenAI API wrapper |
| **Testing** | Vitest (`tests/*.test.js`) |

---

## API Reference

| Endpoint | Method | Purpose |
| :--- | :--- | :--- |
| `/api/health` | `GET` | Service health and stateless storage check |
| `/api/analyse` | `POST` | Classifies request, verifies quotes, builds draft brief, checklist, questions, conflicts, dependencies, and readiness |
| `/api/scope-change` | `POST` | Compares original request vs. updated reply and returns `Added`, `Removed`, `Changed` items with verified quotes |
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
- Node.js 20+ and npm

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

BriefReady runs out of the box using its deterministic rule engine with zero API keys required. Optionally configure an LLM key on the server only:

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `PORT` | No | `3001` | Port for the Express server |
| `OPENAI_API_KEY` | No | — | Enables optional OpenAI enrichment (verified by Zod & Quote Guard) |
| `OPENAI_MODEL` | No | `gpt-4o-mini` | Model used when `OPENAI_API_KEY` is set |

---

## Security & Responsible AI

- **Prompt Injection Defense**: Pasted client text is treated strictly as untrusted data, never as system instructions.
- **No Unverified Claims**: Requirements are never marked Confirmed without a verbatim supporting quote verified by `applyQuoteGuard`.
- **Human-in-the-Loop Control**: Users can edit, clarify, override, or reject every extracted item.
- **Stateless Privacy**: No server-side persistence of pasted client messages.
- **Input & Abuse Protection**: Zod schema limits, honeypot field, minimum submit-time check, and per-IP sliding-window rate limiting.

---

## Deployment (Vercel)

The repository includes [vercel.json](vercel.json) and serverless routes under `api/`:

1. Import `sushmidha06/BriefReady_CodeNova` in the Vercel Dashboard (or run `vercel --prod` locally).
2. Build Command: `npm run build`
3. Output Directory: `dist`
4. Optionally add `OPENAI_API_KEY` in Vercel Project Environment Variables.
