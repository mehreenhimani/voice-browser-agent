# Voice Browser Research Agent

**Speak. Search. Cite. Export.**

Voice-first, read-only browser research agent for product managers, built by Mehreen Himani — Senior AI Product Manager | Data & Digital Products.

## Who it is for
PMs and AI PMs who need fast, cited market/tool research without manual tab-hopping.

## What it does
- Voice input via Web Speech API, with typed fallback
- Agent task planner with visible steps
- Public web search (read-only) and source extraction
- Optional Claude extraction when `ANTHROPIC_API_KEY` is set in Vercel
- Clean comparison table with a citation on every row
- Spoken summary via `speechSynthesis`
- CSV export

## Safety
Public, read-only research only. The agent blocks login, purchase, booking, form submission, email sending and deletion tasks. A human reviews every row before acting. Mock/sample fallback is always labelled.

## Success measures
Records collected per task, citation coverage, time saved vs manual research, voice-task completion rate, CSV exports.

## Tech stack
Next.js 15, React 19, Web Speech API, speechSynthesis, public search RSS, optional Anthropic Claude Haiku extraction, Vercel.

## Run
```bash
npm install
npm test
npm run build
npm run dev
```
Optional env: `ANTHROPIC_API_KEY` (set only in Vercel Environment Variables, never commit it).
