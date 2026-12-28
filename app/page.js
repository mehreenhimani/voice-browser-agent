'use client';
import {useRef,useState} from 'react';
import {SAMPLES,toCSV,plan} from '../lib/agent.js';
export default function Page(){
 const [task,setTask]=useState(SAMPLES[0].task);const [busy,setBusy]=useState(false);const [listening,setListening]=useState(false);
 const [result,setResult]=useState(null);const [error,setError]=useState('');const recRef=useRef(null);
 const p=plan(task);
 function speak(text){try{window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang='en-GB';u.rate=1;window.speechSynthesis.speak(u)}catch{}}
 function listen(){
   const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
   if(!SR){setError('Voice input is not supported in this browser. Type your task instead — typed fallback always works.');return}
   const rec=new SR();recRef.current=rec;rec.lang='en-GB';rec.interimResults=true;
   rec.onresult=e=>{const t=[...e.results].map(r=>r[0].transcript).join(' ');setTask(t)};
   rec.onend=()=>setListening(false);rec.onerror=()=>{setListening(false);setError('Microphone stopped. Type your task instead.')};
   setListening(true);setError('');rec.start();
 }
 async function run(){
   setBusy(true);setError('');setResult(null);
   try{const r=await fetch('/api/research',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({task})});const j=await r.json();if(!r.ok)throw new Error(j.error||'Research failed');setResult(j);if(j.summary)speak(j.summary)}
   catch(e){setError(e.message)}finally{setBusy(false)}
 }
 function download(){if(!result?.rows?.length)return;const blob=new Blob([toCSV(result.rows)],{type:'text/csv'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='voice-browser-research.csv';a.click();URL.revokeObjectURL(a.href)}
 return <main>
  <div className="orb a"/><div className="orb b"/><div className="grid"/>
  <nav><b>◉ VOICE BROWSER</b><span>Read-only research agent</span><a href="https://mehreen-ai-portfolio.vercel.app">Portfolio ↗</a></nav>
  <section className="hero">
   <p className="eyebrow">SPEAK · SEARCH · CITE · EXPORT</p>
   <h1>Talk to the web.<br/><em>Get a cited table.</em></h1>
   <p className="sub">A voice-first browser agent for product managers: speak a research task, watch the agent plan and search public sources, hear the summary, export the evidence.</p>
   <div className="console">
    <div className="samples">{SAMPLES.map(s=><button key={s.id} onClick={()=>setTask(s.task)}>{s.label}</button>)}</div>
    <textarea value={task} onChange={e=>setTask(e.target.value)} rows={3} aria-label="Research task"/>
    <div className="actions">
     <button className={listening?'mic on':'mic'} onClick={listen}>{listening?'● Listening… tap browser stop':'🎙 Speak task'}</button>
     <button className="run" onClick={run} disabled={busy||!task.trim()}>{busy?'Researching…':'Run research →'}</button>
     {result?.summary&&<button onClick={()=>speak(result.summary)}>🔊 Hear summary</button>}
     {result?.rows?.length>0&&<button onClick={download}>⬇ CSV</button>}
    </div>
    {error&&<p className="error">{error}</p>}
    <p className="safe">Safety gate: public, read-only research only. No login, purchase, booking, form submission, email sending or deletion. Human reviews every row.</p>
   </div>
  </section>
  <section className="steps"><h2>Agent plan</h2><ol>{(result?.plan?.steps||p.steps).map((s,i)=><li key={s}><span>{i+1}</span>{s}</li>)}</ol></section>
  {result&&<section className="results">
   <div className="rhead"><h2>{result.rows.length} records</h2><span className="mode">{result.mode==='live-claude'?'Live search + Claude extraction':result.mode==='live-search'?'Live public search':result.mode==='blocked'?'Blocked by safety gate':'Mock sample — labelled'}</span></div>
   {result.note&&<p className="note">{result.note}</p>}
   <p className="summary">{result.summary}</p>
   {result.rows.length>0&&<div className="tablewrap"><table><thead><tr><th>Name</th><th>What it does</th><th>Best for</th><th>Pricing signal</th><th>Evidence</th><th>Source</th></tr></thead>
   <tbody>{result.rows.map((r,i)=><tr key={i}><td><b>{r.name}</b><small>{r.confidence} confidence</small></td><td>{r.what}</td><td>{r.bestFor}</td><td>{r.pricing}</td><td>{r.evidence}</td><td><a href={r.source} target="_blank" rel="noreferrer">Cite ↗</a></td></tr>)}</tbody></table></div>}
  </section>}
  <section className="cards">
   {[['Voice in','Web Speech recognition with typed fallback when the microphone or browser is unavailable.'],['Browser out','Public search, source extraction, citations on every row — no invented pricing.'],['Voice summary','speechSynthesis reads the result aloud; stop anytime from the browser.'],['Human gate','Read-only by design. The agent never logs in, buys, books or submits.']].map(c=><article key={c[0]}><h3>{c[0]}</h3><p>{c[1]}</p></article>)}
  </section>
  <footer>Built by Mehreen Himani · Senior AI Product Manager | Data & Digital Products · Public beta · Mock fallback labelled · <a href="https://github.com/mehreenhimani">GitHub</a></footer>
 </main>
}
