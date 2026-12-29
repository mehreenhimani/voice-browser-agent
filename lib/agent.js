// Voice Browser Research Agent — core logic (pure, testable, no I/O).

export const SAMPLES = [
  { id: 'pm-tools', label: 'AI PM tools', task: 'Compare AI product management tools for PRDs, feedback and roadmaps with pricing signals' },
  { id: 'eval', label: 'LLM eval tools', task: 'Compare LLM evaluation tools for quality, safety and release gates' },
  { id: 'agents', label: 'Browser agents', task: 'Compare browser agent frameworks for safe read-only web research' },
];

// ---------------------------------------------------------------- guardrails
// The agent is read-only by design. Each category explains *why* it is blocked
// and offers a safe research-only rephrase, so a block is a redirect, not a wall.
export const GUARDRAILS = [
  {
    id: 'credentials',
    label: 'Login & credentials',
    blocked: 'Logging in, entering passwords, or using an account/session',
    why: 'Credentials and authenticated pages are private; the agent only reads public sources.',
    safeAlternative: 'Research the product’s public docs, pricing page or help centre instead.',
    pattern: /\b(log ?in|sign ?in|password|credentials?|my account)\b/i,
  },
  {
    id: 'purchase',
    label: 'Purchase & payment',
    blocked: 'Buying, checkout, paying, or entering payment details',
    why: 'Spending money is irreversible and must stay with the human.',
    safeAlternative: 'Compare public pricing signals, then decide and buy yourself.',
    pattern: /\b(purchase|buy|checkout|pay|payment|order now)\b/i,
  },
  {
    id: 'booking',
    label: 'Booking & reservations',
    blocked: 'Booking, reserving, or holding a slot/ticket/room',
    why: 'Bookings create commitments and often need personal details.',
    safeAlternative: 'Research options, prices and availability signals for you to book.',
    pattern: /\b(book|booking|reserve|reservation)\b/i,
  },
  {
    id: 'submission',
    label: 'Forms & sending',
    blocked: 'Submitting forms, sending email/messages, or posting',
    why: 'Outbound actions speak in your name; the agent drafts evidence, you send.',
    safeAlternative: 'Collect the facts and sources; you review and send the message.',
    pattern: /\b(submit( form)?|send (an? )?(email|message)|email them|post (to|on))\b/i,
  },
  {
    id: 'destructive',
    label: 'Deletion & destructive actions',
    blocked: 'Deleting, cancelling accounts, or removing data',
    why: 'Destructive actions cannot be undone from a research table.',
    safeAlternative: 'Research the cancellation/deletion policy and steps first.',
    pattern: /\b(delete|cancel my|remove my|wipe|erase)\b/i,
  },
];

export const ALLOWED = [
  'Search and read public web pages (read-only)',
  'Extract facts into a comparison table with a citation on every row',
  'Flag pricing as “Not stated” when a source does not publish it',
  'Summarise aloud and export CSV, Markdown or JSON for your review',
];

export const BLOCKED = new RegExp(GUARDRAILS.map((g) => g.pattern.source).join('|'), 'i');

/** Pre-flight check run before any search. Returns the matched guardrail, if any. */
export function checkTask(task) {
  const t = (task || '').trim();
  for (const g of GUARDRAILS) {
    const m = t.match(g.pattern);
    if (m) {
      return {
        blocked: true,
        category: g.id,
        label: g.label,
        matched: m[0],
        reason: `Blocked by guardrail “${g.label}”: ${g.why}`,
        safeAlternative: g.safeAlternative,
      };
    }
  }
  return { blocked: false, category: null, label: null, matched: null, reason: null, safeAlternative: null };
}

// ----------------------------------------------------------------- workflows
// Templates turn a vague spoken ask into a repeatable research workflow:
// a starter task, ordered steps (agent + human), and the table columns to fill.
export const WORKFLOWS = [
  {
    id: 'competitor-comparison',
    label: 'Competitor comparison',
    description: 'Side-by-side view of rival products for a positioning or roadmap decision.',
    task: 'Compare competitors for [your product category]: positioning, key features and pricing signals',
    columns: ['Name', 'What it does', 'Best for', 'Pricing signal', 'Evidence', 'Source'],
    steps: [
      { owner: 'You', title: 'Name the category and decision', detail: 'Say what you are deciding (build, buy, position) so columns stay relevant.' },
      { owner: 'Agent', title: 'Search public sources', detail: 'Read-only search of vendor pages, docs and pricing pages.' },
      { owner: 'Agent', title: 'Extract and cite', detail: 'One row per competitor; every claim keeps its source link.' },
      { owner: 'You', title: 'Review gaps', detail: 'Check “Not stated” pricing and low-confidence rows before sharing.' },
      { owner: 'You', title: 'Export the table', detail: 'CSV for analysis, Markdown for a doc, JSON for tooling.' },
    ],
  },
  {
    id: 'pricing-research',
    label: 'Pricing research',
    description: 'Collect published pricing signals without logging in or starting checkout.',
    task: 'Research published pricing for [tool category]: plans, seats and free tiers from public pages',
    columns: ['Name', 'What it does', 'Best for', 'Pricing signal', 'Evidence', 'Source'],
    steps: [
      { owner: 'You', title: 'Define the segment', detail: 'Team size and use case, so plans are comparable.' },
      { owner: 'Agent', title: 'Read public pricing pages', detail: 'No login, no checkout — published signals only.' },
      { owner: 'Agent', title: 'Mark unknowns honestly', detail: '“Not stated” where pricing is sales-led or hidden.' },
      { owner: 'You', title: 'Verify before budgeting', detail: 'Open each citation; prices change and tiers have conditions.' },
      { owner: 'You', title: 'Export for finance review', detail: 'Markdown drops straight into a decision doc.' },
    ],
  },
  {
    id: 'tool-shortlist',
    label: 'Tool shortlist',
    description: 'Narrow a crowded category to a shortlist worth a hands-on trial.',
    task: 'Shortlist tools for [job to be done] for a small product team, with strengths and pricing signals',
    columns: ['Name', 'What it does', 'Best for', 'Pricing signal', 'Evidence', 'Source'],
    steps: [
      { owner: 'You', title: 'State the job and constraints', detail: 'Team size, must-haves, and anything ruled out.' },
      { owner: 'Agent', title: 'Scan the category', detail: 'Public sources only; one cited row per candidate.' },
      { owner: 'Agent', title: 'Summarise aloud', detail: 'Hear the top result and why, hands-free.' },
      { owner: 'You', title: 'Pick 2–3 to trial', detail: 'The agent never signs up or trials on your behalf.' },
      { owner: 'You', title: 'Export the shortlist', detail: 'JSON keeps the data reusable for scoring later.' },
    ],
  },
  {
    id: 'vendor-check',
    label: 'Vendor due-diligence check',
    description: 'Public-signal check on a vendor before a deeper security/procurement review.',
    task: 'Research public trust signals for [vendor]: security page, status, docs and pricing transparency',
    columns: ['Name', 'What it does', 'Best for', 'Pricing signal', 'Evidence', 'Source'],
    steps: [
      { owner: 'You', title: 'Name the vendor and concern', detail: 'Security, reliability, lock-in, or pricing transparency.' },
      { owner: 'Agent', title: 'Gather public evidence', detail: 'Trust/security pages, docs and status pages — no account access.' },
      { owner: 'Agent', title: 'Cite every signal', detail: 'Absence of a public page is reported, not filled in.' },
      { owner: 'You', title: 'Escalate to formal review', detail: 'Public signals inform, but never replace, procurement checks.' },
      { owner: 'You', title: 'Export the evidence pack', detail: 'Attach Markdown/CSV to the review ticket.' },
    ],
  },
];

export function getWorkflow(id) {
  return WORKFLOWS.find((w) => w.id === id) || null;
}

// ---------------------------------------------------------------------- plan
const DEFAULT_STEPS = [
  'Understand task and define table columns',
  'Search public web sources (read-only)',
  'Open top sources and extract facts',
  'Cross-check claims and attach citations',
  'Build clean comparison table',
  'Speak summary and offer CSV, Markdown and JSON export',
];

export function plan(task, workflowId) {
  const t = (task || '').trim();
  const check = checkTask(t);
  const workflow = getWorkflow(workflowId);
  return {
    task: t,
    blocked: check.blocked,
    reason: check.blocked
      ? `${check.reason} Safe alternative: ${check.safeAlternative}`
      : null,
    guardrail: check,
    workflow: workflow ? workflow.id : null,
    steps: workflow ? workflow.steps.map((s) => `${s.owner}: ${s.title}`) : DEFAULT_STEPS,
    columns: workflow ? workflow.columns : ['Name', 'What it does', 'Best for', 'Pricing signal', 'Evidence', 'Source'],
  };
}

// ---------------------------------------------------------------------- rows
export function mockRows() {
  const base = [
    ['PRDForge AI', 'Multi-agent PRD generation with reviewer', 'AI PMs defining products', '€3/PRD beta hypothesis', 'Public beta — labelled sample row', 'https://prdforge-ai-gamma.vercel.app'],
    ['EvalForge AI', 'LLM evaluation, safety gates, regression', 'Teams shipping LLM features', '€290/report test hypothesis', 'Public beta — labelled sample row', 'https://evalforge-ai-xi.vercel.app'],
    ['ToolForge MCP Agent', 'Tool-calling agent with human approval', 'Agent workflow prototypes', 'Free beta', 'Public beta — labelled sample row', 'https://toolforge-mcp-agent.vercel.app'],
  ];
  return base.map((r) => ({ name: r[0], what: r[1], bestFor: r[2], pricing: r[3], evidence: r[4], source: r[5], confidence: 'Sample' }));
}

export function summarize(rows, task) {
  if (!rows.length) return 'No records found. Try a narrower research task.';
  return `I found ${rows.length} records for ${task}. Top result: ${rows[0].name}, ${rows[0].what}. Every row has a source citation. Review before acting; I did not log in, buy, book or submit anything.`;
}

// -------------------------------------------------------------------- export
export const EXPORT_FORMATS = [
  { id: 'csv', label: 'CSV', extension: 'csv', mime: 'text/csv', hint: 'Spreadsheet / analysis' },
  { id: 'markdown', label: 'Markdown', extension: 'md', mime: 'text/markdown', hint: 'Paste into a doc or ticket' },
  { id: 'json', label: 'JSON', extension: 'json', mime: 'application/json', hint: 'Reuse in tools or scripts' },
];

const HEADERS = ['Name', 'What it does', 'Best for', 'Pricing signal', 'Evidence', 'Source', 'Confidence'];
const rowValues = (r) => [r.name, r.what, r.bestFor, r.pricing, r.evidence, r.source, r.confidence];

export function toCSV(rows) {
  const esc = (v) => `"${String(v ?? '').replaceAll('"', '""')}"`;
  return [HEADERS.join(','), ...rows.map((r) => rowValues(r).map(esc).join(','))].join('\n');
}

export function toMarkdown(rows, meta = {}) {
  const esc = (v) => String(v ?? '').replaceAll('|', '\\|').replace(/\s*\n\s*/g, ' ');
  const lines = [];
  if (meta.task) lines.push(`# Voice Browser research`, '', `**Task:** ${esc(meta.task)}`);
  if (meta.mode) lines.push(`**Mode:** ${esc(meta.mode)}`);
  if (meta.generatedAt) lines.push(`**Generated:** ${esc(meta.generatedAt)}`);
  if (lines.length) lines.push('');
  lines.push(`| ${HEADERS.join(' | ')} |`, `| ${HEADERS.map(() => '---').join(' | ')} |`);
  for (const r of rows) {
    const cells = rowValues(r).map(esc);
    if (r.source) cells[5] = `[Cite](${r.source})`;
    lines.push(`| ${cells.join(' | ')} |`);
  }
  lines.push('', '_Read-only public research. Verify each citation before acting._');
  return lines.join('\n');
}

export function toJSON(rows, meta = {}) {
  return JSON.stringify(
    {
      task: meta.task || null,
      mode: meta.mode || null,
      generatedAt: meta.generatedAt || null,
      note: 'Read-only public research. Verify each citation before acting.',
      rows: rows.map((r) => ({
        name: r.name, what: r.what, bestFor: r.bestFor, pricing: r.pricing,
        evidence: r.evidence, source: r.source, confidence: r.confidence,
      })),
    },
    null,
    2,
  );
}

export function buildExport(format, rows, meta = {}) {
  const spec = EXPORT_FORMATS.find((f) => f.id === format) || EXPORT_FORMATS[0];
  const content =
    spec.id === 'markdown' ? toMarkdown(rows, meta)
    : spec.id === 'json' ? toJSON(rows, meta)
    : toCSV(rows);
  return { ...spec, filename: `voice-browser-research.${spec.extension}`, content };
}
