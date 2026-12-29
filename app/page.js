'use client';
import { useRef, useState } from 'react';
import {
  SAMPLES, WORKFLOWS, GUARDRAILS, ALLOWED, EXPORT_FORMATS,
  plan, checkTask, buildExport, toMarkdown,
} from '../lib/agent.js';

export default function Page() {
  const [task, setTask] = useState(SAMPLES[0].task);
  const [workflowId, setWorkflowId] = useState(WORKFLOWS[0].id);
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [doneSteps, setDoneSteps] = useState({});
  const recRef = useRef(null);

  const workflow = WORKFLOWS.find((w) => w.id === workflowId);
  const check = checkTask(task); // live pre-flight, before any search runs
  const p = plan(task, workflowId);

  function speak(text) {
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-GB'; u.rate = 1;
      window.speechSynthesis.speak(u);
    } catch {}
  }

  function listen() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { setError('Voice input is not supported in this browser. Type your task instead — typed fallback always works.'); return; }
    const rec = new SR(); recRef.current = rec;
    rec.lang = 'en-GB'; rec.interimResults = true;
    rec.onresult = (e) => setTask([...e.results].map((r) => r[0].transcript).join(' '));
    rec.onend = () => setListening(false);
    rec.onerror = () => { setListening(false); setError('Microphone stopped. Type your task instead.'); };
    setListening(true); setError(''); rec.start();
  }

  function pickWorkflow(w) {
    setWorkflowId(w.id);
    setTask(w.task);
    setDoneSteps({});
  }

  async function run() {
    setBusy(true); setError(''); setResult(null); setCopied(false);
    try {
      const r = await fetch('/api/research', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ task, workflow: workflowId }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || 'Research failed');
      setResult(j);
      if (j.summary) speak(j.summary);
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  }

  function exportMeta() {
    return { task, mode: result?.mode, generatedAt: new Date().toISOString() };
  }

  function download(format) {
    if (!result?.rows?.length) return;
    const file = buildExport(format, result.rows, exportMeta());
    const blob = new Blob([file.content], { type: file.mime });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = file.filename;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function copyMarkdown() {
    if (!result?.rows?.length) return;
    try {
      await navigator.clipboard.writeText(toMarkdown(result.rows, exportMeta()));
      setCopied(true);
    } catch { setError('Copy failed in this browser — download the Markdown file instead.'); }
  }

  const modeLabel = result && (
    result.mode === 'live-claude' ? 'Live search + Claude extraction'
    : result.mode === 'live-search' ? 'Live public search'
    : result.mode === 'blocked' ? 'Blocked by safety gate'
    : 'Mock sample — labelled'
  );

  return (
    <main>
      <div className="orb a" /><div className="orb b" /><div className="grid" />
      <nav><b>◉ VOICE BROWSER</b><span>Read-only research agent</span><a href="https://mehreen-ai-portfolio.vercel.app">Portfolio ↗</a></nav>

      <section className="hero">
        <p className="eyebrow">SPEAK · SEARCH · CITE · EXPORT</p>
        <h1>Talk to the web.<br /><em>Get a cited table.</em></h1>
        <p className="sub">A voice-first browser agent for product managers: speak a research task, watch the agent plan and search public sources, hear the summary, export the evidence.</p>

        <div className="console">
          <p className="console-label">1 · Pick a workflow template (or just speak your own task)</p>
          <div className="workflows" role="group" aria-label="Workflow templates">
            {WORKFLOWS.map((w) => (
              <button key={w.id} className={w.id === workflowId ? 'wf on' : 'wf'} onClick={() => pickWorkflow(w)} aria-pressed={w.id === workflowId}>
                <b>{w.label}</b><small>{w.description}</small>
              </button>
            ))}
          </div>

          <p className="console-label">2 · Speak or type the task — replace any [bracketed] part</p>
          <div className="samples">{SAMPLES.map((s) => <button key={s.id} onClick={() => setTask(s.task)}>{s.label}</button>)}</div>
          <textarea value={task} onChange={(e) => setTask(e.target.value)} rows={3} aria-label="Research task" />

          <div className={check.blocked ? 'preflight blocked' : 'preflight ok'} role="status">
            {check.blocked ? (
              <>
                <b>⛔ Guardrail: {check.label}</b> — “{check.matched}” is blocked before any search runs. {check.reason}
                <span className="alt">Safe alternative: {check.safeAlternative}</span>
              </>
            ) : (
              <><b>✓ Guardrail check passed</b> — public, read-only research. No login, purchase, booking, form submission, sending or deletion.</>
            )}
          </div>

          <div className="actions">
            <button className={listening ? 'mic on' : 'mic'} onClick={listen}>{listening ? '● Listening… tap browser stop' : '🎙 Speak task'}</button>
            <button className="run" onClick={run} disabled={busy || !task.trim() || check.blocked}>{busy ? 'Researching…' : 'Run research →'}</button>
            {result?.summary && <button onClick={() => speak(result.summary)}>🔊 Hear summary</button>}
          </div>
          {error && <p className="error">{error}</p>}

          {result?.rows?.length > 0 && (
            <div className="exports">
              <span>3 · Export the evidence:</span>
              {EXPORT_FORMATS.map((f) => (
                <button key={f.id} onClick={() => download(f.id)} title={f.hint}>⬇ {f.label}</button>
              ))}
              <button onClick={copyMarkdown}>{copied ? '✓ Markdown copied' : '⧉ Copy Markdown'}</button>
              <small>CSV for spreadsheets · Markdown for docs/tickets · JSON for tools. Every format keeps the citations.</small>
            </div>
          )}
        </div>
      </section>

      <section className="steps">
        <h2>{workflow ? `${workflow.label} — workflow steps` : 'Agent plan'}</h2>
        <p className="note">Tick steps off as you and the agent complete them. “You” steps are the human gates — the agent never does them for you.</p>
        <ol>
          {(workflow ? workflow.steps : p.steps.map((s) => ({ owner: 'Agent', title: s, detail: '' }))).map((s, i) => {
            const key = `${workflowId}-${i}`;
            return (
              <li key={key} className={doneSteps[key] ? 'done' : ''}>
                <span>{i + 1}</span>
                <b>{s.owner}: {s.title}</b>
                {s.detail && <p>{s.detail}</p>}
                <label><input type="checkbox" checked={!!doneSteps[key]} onChange={(e) => setDoneSteps({ ...doneSteps, [key]: e.target.checked })} /> Done</label>
              </li>
            );
          })}
        </ol>
      </section>

      {result && (
        <section className="results">
          <div className="rhead"><h2>{result.rows.length} records</h2><span className="mode">{modeLabel}</span></div>
          {result.note && <p className="note">{result.note}</p>}
          <p className="summary">{result.summary}</p>
          {result.rows.length > 0 && (
            <div className="tablewrap"><table>
              <thead><tr><th>Name</th><th>What it does</th><th>Best for</th><th>Pricing signal</th><th>Evidence</th><th>Source</th></tr></thead>
              <tbody>{result.rows.map((r, i) => (
                <tr key={i}><td><b>{r.name}</b><small>{r.confidence} confidence</small></td><td>{r.what}</td><td>{r.bestFor}</td><td>{r.pricing}</td><td>{r.evidence}</td><td><a href={r.source} target="_blank" rel="noreferrer">Cite ↗</a></td></tr>
              ))}</tbody>
            </table></div>
          )}
        </section>
      )}

      <section className="guardrails">
        <h2>Guardrails — what the agent will and will not do</h2>
        <p className="note">
          How it works: (1) a pre-flight check scans your task <em>before</em> any search and blocks action verbs below;
          (2) search reads public pages only; (3) every row carries its citation, and unknown pricing is labelled
          “Not stated”, never invented; (4) mock/sample fallback is always labelled; (5) you review every row before acting.
        </p>
        <div className="gcols">
          <article className="gcard ok">
            <h3>✓ Allowed — read-only research</h3>
            <ul>{ALLOWED.map((a) => <li key={a}>{a}</li>)}</ul>
          </article>
          {GUARDRAILS.map((g) => (
            <article key={g.id} className="gcard blocked">
              <h3>⛔ {g.label}</h3>
              <p><b>Blocked:</b> {g.blocked}.</p>
              <p><b>Why:</b> {g.why}</p>
              <p><b>Instead:</b> {g.safeAlternative}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="cards">
        {[['Voice in', 'Web Speech recognition with typed fallback when the microphone or browser is unavailable.'],
          ['Browser out', 'Public search, source extraction, citations on every row — no invented pricing.'],
          ['Voice summary', 'speechSynthesis reads the result aloud; stop anytime from the browser.'],
          ['Human gate', 'Read-only by design. The agent never logs in, buys, books or submits.']]
          .map((c) => <article key={c[0]}><h3>{c[0]}</h3><p>{c[1]}</p></article>)}
      </section>

      <footer>Built by Mehreen Himani · Senior AI Product Manager | Data &amp; Digital Products · Public beta · Mock fallback labelled · <a href="https://github.com/mehreenhimani">GitHub</a></footer>
    </main>
  );
}
