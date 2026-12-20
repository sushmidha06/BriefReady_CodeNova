# BriefReady

**AI-Powered Project Requirement Clarification Platform**

BriefReady converts vague client messages into structured, editable project briefs with verified source evidence—separating confirmed facts from ambiguous wording and missing planning decisions without presenting guesses as facts.

## Key Features
- **3D Interactive WebGL UI** (Three.js): Interactive hero core sculpture, live 3D Readiness & Risk telemetry orb, 3D Requirement-to-Deliverable traceability constellation, and spatial perspective cards.
- **Evidence Quote Guard**: Verifies every displayed quote against the original client text and strips unverified citations.
- **Three-State Classification**: `Confirmed`, `Unclear` (vague terms & relative dates), and `Missing` planning decisions with inline user verification/override.
- **Interactive Clarification Agent & Copilot Chatbot**: Guided 1-at-a-time questioning plus floating AI chat (`POST /api/chat`) that drafts client emails and analyses briefs inline.
- **Conflict Detector, Scope Creep Warnings & Scope Change Tracker**: Dual-quote conflict detection, open-ended revision warnings, and `Added` / `Removed` / `Changed` version diffs (`POST /api/scope-change`).
- **Client Dependencies & Readiness Score**: Transparent rule-based readiness scoring (`POST /api/readiness`) and dependency ownership tracking (`POST /api/dependencies`).
- **No-Account Export**: Copy or download `.md`, `.json`, or print/PDF.

## Quick Start
```bash
npm install
npm test
npm run dev
```

Or build and serve in production mode:
```bash
npm run build
npm start
```
