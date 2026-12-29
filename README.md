# Voice Browser Research Agent

**Speak. Search. Cite. Export.**

Voice-first, read-only browser research agent for product managers, built by Mehreen Himani — Senior AI Product Manager | Data & Digital Products.

## Who it is for
PMs and AI PMs who need fast, cited market/tool research without manual tab-hopping.

## What it does
- Voice input via Web Speech API, with typed fallback
- **Workflow templates** — competitor comparison, pricing research, tool shortlist, vendor due-diligence check. Each template fills a starter task and shows ordered steps labelled **You** (human gates) vs **Agent**, with tick-off checkboxes
- Agent task planner with visible steps
- Public web search (read-only) and source extraction
- Optional Claude extraction when `ANTHROPIC_API_KEY` is set in Vercel
- Clean comparison table with a citation on every row
- Spoken summary via `speechSynthesis`
- **Export options** — CSV (spreadsheet), Markdown (paste into a doc/ticket, or copy to clipboard), JSON (reuse in tools); every format keeps citations and a verify-before-acting note

## Guardrails (how safety works)
1. **Pre-flight check** — the task is scanned *before* any search, live as you type/speak. Action requests are blocked by category, each with a reason and a safe research-only alternative:
   - Login & credentials · Purchase & payment · Booking & reservations · Forms & sending · Deletion & destructive actions
2. **Read-only search** — public pages only; no account, session or checkout is ever used.
3. **Citations, no invention** — every row carries its source; unknown pricing is labelled “Not stated”.
4. **Labelled fallback** — mock/sample rows are always marked as sample.
5. **Human review** — you verify every row and take any real-world action yourself.

The UI shows the same explanation: a live guardrail status in the console plus an Allowed vs Blocked card section.

## Success measures
Records collected per task, citation coverage, time saved vs manual research, voice-task completion rate, exports by format.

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
