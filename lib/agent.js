export const SAMPLES=[
{id:'pm-tools',label:'AI PM tools',task:'Compare AI product management tools for PRDs, feedback and roadmaps with pricing signals'},
{id:'eval',label:'LLM eval tools',task:'Compare LLM evaluation tools for quality, safety and release gates'},
{id:'agents',label:'Browser agents',task:'Compare browser agent frameworks for safe read-only web research'}];
export const BLOCKED=/\b(login|log in|sign in|password|purchase|buy|checkout|pay|book|submit form|send email|delete)\b/i;
export function plan(task){const t=(task||'').trim();const blocked=BLOCKED.test(t);return{task:t,blocked,reason:blocked?'Blocked: read-only research only. No login, purchase, booking, form submission or sending.':null,steps:['Understand task and define table columns','Search public web sources (read-only)','Open top sources and extract facts','Cross-check claims and attach citations','Build clean comparison table','Speak summary and offer CSV export'],columns:['Name','What it does','Best for','Pricing signal','Evidence','Source']}}
export function mockRows(task){const base=[
['PRDForge AI','Multi-agent PRD generation with reviewer','AI PMs defining products','€3/PRD beta hypothesis','Public beta, external reviews','https://prdforge-ai-gamma.vercel.app'],
['EvalForge AI','LLM evaluation, safety gates, regression','Teams shipping LLM features','€290/report test hypothesis','10/10 planted failures caught','https://evalforge-ai-xi.vercel.app'],
['ToolForge MCP Agent','Tool-calling agent with human approval','Agent workflow prototypes','Free beta','11/11 local tests','https://toolforge-mcp-agent.vercel.app']];
return base.map(r=>({name:r[0],what:r[1],bestFor:r[2],pricing:r[3],evidence:r[4],source:r[5],confidence:'Sample'}))}
export function toCSV(rows){const h=['Name','What it does','Best for','Pricing signal','Evidence','Source','Confidence'];const esc=v=>`"${String(v??'').replaceAll('"','""')}"`;return[h.join(','),...rows.map(r=>[r.name,r.what,r.bestFor,r.pricing,r.evidence,r.source,r.confidence].map(esc).join(','))].join('\n')}
export function summarize(rows,task){if(!rows.length)return'No records found. Try a narrower research task.';return`I found ${rows.length} records for ${task}. Top result: ${rows[0].name}, ${rows[0].what}. Every row has a source citation. Review before acting; I did not log in, buy, book or submit anything.`}
