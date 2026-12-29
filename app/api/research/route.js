import {plan,mockRows,summarize} from '../../../lib/agent.js';
export const runtime='nodejs';
const decode=s=>String(s||'').replace(/<!\[CDATA\[|\]\]>/g,'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
async function search(q){
 const url='https://www.bing.com/search?format=rss&q='+encodeURIComponent(q.replace(/^compare\s+/i,'')+' official pricing features');
 const r=await fetch(url,{headers:{'user-agent':'Mozilla/5.0 VoiceBrowserResearchAgent/0.1'},signal:AbortSignal.timeout(8000)});
 if(!r.ok)throw new Error('search '+r.status);
 const xml=await r.text();const items=[...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0,8);
 return items.map(m=>{const b=m[1];const get=t=>decode((b.match(new RegExp(`<${t}>([\\s\\S]*?)</${t}>`))||[])[1]);return{title:get('title'),link:get('link'),desc:get('description')}}).filter(x=>x.title&&x.link);
}
async function enrich(task,sources){
 const key=process.env.ANTHROPIC_API_KEY;if(!key)return null;
 const prompt=`Extract a comparison table as JSON only: {"rows":[{"name":"","what":"","bestFor":"","pricing":"","evidence":"","source":"","confidence":"High|Medium|Low"}]} Max 6 rows. Use ONLY these public sources, cite exact source URL per row, pricing "Not stated" if absent, never invent.\nTask:${task}\nSources:${JSON.stringify(sources)}`;
 const r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'content-type':'application/json','x-api-key':key,'anthropic-version':'2023-06-01'},body:JSON.stringify({model:process.env.ANTHROPIC_MODEL||'claude-haiku-4-5-20251001',max_tokens:1400,messages:[{role:'user',content:prompt}]}),signal:AbortSignal.timeout(25000)});
 if(!r.ok)throw new Error('anthropic '+r.status);
 const j=await r.json();const text=(j.content||[]).map(x=>x.text||'').join('');const m=text.match(/\{[\s\S]*\}/);const parsed=JSON.parse(m[0]);
 return parsed.rows.filter(r=>r.name&&r.source);
}
export async function POST(req){
 const {task='',workflow}=await req.json().catch(()=>({}));const p=plan(task,workflow);
 if(!p.task)return Response.json({error:'Say or type a research task.'},{status:400});
 if(p.blocked)return Response.json({plan:p,rows:[],summary:p.reason,mode:'blocked',sources:[]});
 let sources=[];try{sources=await search(p.task)}catch(e){}
 if(sources.length){
   try{const rows=await enrich(p.task,sources);if(rows?.length)return Response.json({plan:p,rows,summary:summarize(rows,p.task),mode:'live-claude',sources});}catch(e){}
   const rows=sources.slice(0,6).map(s=>({name:s.title.slice(0,80),what:s.desc.slice(0,180)||'Public source result',bestFor:'Review source',pricing:'Not stated',evidence:s.desc.slice(0,160),source:s.link,confidence:'Medium'}));
   return Response.json({plan:p,rows,summary:summarize(rows,p.task),mode:'live-search',sources});
 }
 const rows=mockRows(p.task);
 return Response.json({plan:p,rows,summary:summarize(rows,p.task),mode:'mock-sample',sources:[],note:'Live search unavailable, showing labelled sample records.'});
}
