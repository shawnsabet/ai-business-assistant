import React, {useEffect,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {Activity,ArrowRight,BarChart3,Bot,Check,ChevronRight,Clipboard,Clock,Download,FileText,History,LayoutDashboard,Mail,Menu,Network,Plus,Shield,Sparkles,Trash2,X} from 'lucide-react'
import './style.css'

type Task = 'assistant'|'summary'|'email'|'report'|'workflow'
type Mode = 'demo'|'live'
type Job = {id:number;created_at:string;task:Task;mode:Mode;prompt:string;output:string;model:string;input_tokens:number|null;output_tokens:number|null;duration_ms:number}
type Usage = {requests:number;demo_requests:number;live_requests:number;input_tokens:number;output_tokens:number;live_attempts_today:number;live_daily_limit:number}
const tasks = [
 {id:'assistant',name:'Business assistant',desc:'Make a plan or explore a decision.',icon:Bot,example:'Create a plan for digitizing customer onboarding for a small services company.'},
 {id:'summary',name:'Summarize',desc:'Extract key points from text.',icon:FileText,example:'Our team completed the website migration on Monday. The registration flow still needs QA. Marketing will provide final copy Friday. The launch date depends on payment testing.'},
 {id:'email',name:'Draft an email',desc:'Write professional correspondence.',icon:Mail,example:'Follow up with a prospective client after a discovery call about CRM automation and ask for their preferred next meeting date.'},
 {id:'report',name:'Build a report',desc:'Structure observations and recommendations.',icon:BarChart3,example:'Customer onboarding currently takes three days. Staff enter the same contact information into two systems. The team wants to reduce duplication and track missing documents.'},
 {id:'workflow',name:'Design a workflow',desc:'Map a process and its automation opportunities.',icon:Network,example:'Automate requests for design work from online intake through team assignment, approval, production and customer notification.'}
] as const
const taskName=(id:Task)=>tasks.find(t=>t.id===id)!.name
const initialUsage:Usage={requests:0,demo_requests:0,live_requests:0,input_tokens:0,output_tokens:0,live_attempts_today:0,live_daily_limit:20}
async function api<T>(path:string, options?:RequestInit):Promise<T>{
 const r=await fetch('/api/'+path,{...options,headers:{'Content-Type':'application/json',...options?.headers}})
 if(!r.ok){const e=await r.json().catch(()=>({}));throw new Error(typeof e.detail==='string'?e.detail:'Request failed. Check your input and try again.')}
 return r.json()
}
function App(){
 const [task,setTask]=useState<Task>('assistant');const [mode,setMode]=useState<Mode>('demo');const [prompt,setPrompt]=useState('')
 const [live,setLive]=useState(false);const [online,setOnline]=useState(false);const [usage,setUsage]=useState(initialUsage);const [history,setHistory]=useState<Job[]>([])
 const [result,setResult]=useState<Job|null>(null);const [page,setPage]=useState<'workspace'|'history'|'usage'>('workspace')
 const [busy,setBusy]=useState(false);const [error,setError]=useState('');const [copied,setCopied]=useState(false);const [mobile,setMobile]=useState(false)
 const [confirm,setConfirm]=useState<number|'all'|null>(null)
 const current=tasks.find(t=>t.id===task)!
 const refresh=async()=>{const [h,u]=await Promise.all([api<Job[]>('history'),api<Usage>('usage')]);setHistory(h);setUsage(u)}
 useEffect(()=>{api<{live_enabled:boolean}>('health').then(h=>{setLive(h.live_enabled);setOnline(true);return refresh()}).catch(()=>setError('Backend unavailable. Start the local API and reload.'))},[])
 const selectTask=(id:Task)=>{setTask(id);setPrompt('');setResult(null);setError('');setPage('workspace');setMobile(false)}
 const generate=async(e:React.FormEvent)=>{e.preventDefault();if(busy||prompt.trim().length<3)return;setBusy(true);setError('');setResult(null)
  try{const j=await api<Job>('generate',{method:'POST',body:JSON.stringify({task,mode,prompt})});setResult(j);await refresh()}
  catch(e){setError((e as Error).message)}finally{setBusy(false)}}
 const openJob=(j:Job)=>{setTask(j.task);setPrompt(j.prompt);setResult(j);setMode(j.mode==='live'&&!live?'demo':j.mode);setPage('workspace');setError('')}
 const remove=async()=>{if(confirm===null)return;try{await api(confirm==='all'?'history':'history/'+confirm,{method:'DELETE'});if(confirm==='all'||result?.id===confirm)setResult(null);await refresh()}catch(e){setError((e as Error).message)}finally{setConfirm(null)}}
 const copy=async()=>{if(!result)return;try{await navigator.clipboard.writeText(result.output);setCopied(true);setTimeout(()=>setCopied(false),1500)}catch{setError('Clipboard unavailable. Select and copy the response text instead.')}}
 const download=()=>{if(!result)return;const url=URL.createObjectURL(new Blob([result.output],{type:'text/plain'}));const a=document.createElement('a');a.href=url;a.download=task+'-'+result.id+'.txt';a.click();URL.revokeObjectURL(url)}
 return <div className="shell antialiased">
  <aside className={'sidebar '+(mobile?'show':'')}>
   <div className="brand"><div className="logo"><Sparkles size={23}/></div><div><strong>Business AI</strong><small>ASSISTANT</small></div><button className="mobile-close" onClick={()=>setMobile(false)} aria-label="Close menu"><X/></button></div>
   <button className="new" disabled={busy} onClick={()=>selectTask('assistant')}><Plus size={17}/> New workspace</button>
   <p className="nav-label">Workspace</p>
   <button className={'nav '+(page==='workspace'?'active':'')} onClick={()=>{setPage('workspace');setMobile(false)}}><LayoutDashboard size={18}/> Assistant</button>
   <button className={'nav '+(page==='history'?'active':'')} onClick={()=>{setPage('history');setMobile(false)}}><History size={18}/> History <span className="nav-count">{history.length}</span></button>
   <button className={'nav '+(page==='usage'?'active':'')} onClick={()=>{setPage('usage');setMobile(false)}}><Activity size={18}/> Usage</button>
   <p className="nav-label tools-label">Tools</p>
   {tasks.slice(1).map(t=><button key={t.id} disabled={busy} className="nav" onClick={()=>selectTask(t.id)}><t.icon size={18}/>{t.name}</button>)}
   <div className="sidebar-bottom"><Shield size={17}/><div><strong>Local workspace</strong><p>History stays on this device unless sent to Live AI.</p></div></div>
   <div className="byline">Shawn Sabet <span>·</span> Portfolio project</div>
  </aside>
  <main><header><div className="crumb"><button className="menu" onClick={()=>setMobile(true)} aria-label="Open menu"><Menu/></button> Workspace <ChevronRight size={16}/> <strong>{page==='workspace'?'Assistant':page==='history'?'History':'Usage'}</strong></div><div className="status"><i className={online?'dot':'dot offline'}/>{online?'API connected':'Disconnected'}</div></header>
   <div className="content w-full">
   {error&&<div className="error" role="alert">{error}<button onClick={()=>setError('')} aria-label="Dismiss error"><X size={17}/></button></div>}
   {page==='workspace'&&<>
   <div className="intro"><div><div className="eyebrow"><Sparkles size={15}/> Productivity workspace</div><h1>Work smarter, <span>one task at a time.</span></h1><p>Turn business information into organized, useful work.</p></div><div className="mode-select"><button className={mode==='demo'?'selected':''} onClick={()=>setMode('demo')} disabled={busy}>Demo</button><button className={mode==='live'?'selected':''} onClick={()=>setMode('live')} disabled={!live||busy} title={!live?'Set ENABLE_LIVE_AI and OPENAI_API_KEY on the server':''}>Live AI</button></div></div>
   <div className="taskgrid">{tasks.map(t=><button key={t.id} disabled={busy} className={'task '+(task===t.id?'chosen':'')} onClick={()=>selectTask(t.id)}><span className="task-icon"><t.icon size={22}/></span><strong>{t.name}</strong><small>{t.desc}</small>{task===t.id&&<span className="selected-dot"><Check size={12}/></span>}</button>)}</div>
   <div className="workgrid">
    <form className="panel" onSubmit={generate}><div className="panelhead"><div><h2>{current.name}</h2><p>Describe what you need or paste relevant text.</p></div><span className="tag">{mode==='demo'?'Rule-based':'OpenAI'}</span></div>
     <label htmlFor="prompt">Your input</label><textarea id="prompt" value={prompt} onChange={e=>setPrompt(e.target.value)} maxLength={12000} disabled={busy} placeholder={current.example}/>
     <div className="formmeta"><button type="button" className="link" disabled={busy} onClick={()=>setPrompt(current.example)}>Use sample input</button><span>{prompt.length.toLocaleString()} / 12,000</span></div>
     <div className="notice"><Shield size={16}/><span>{mode==='demo'?'Demo mode uses local, deterministic templates, not a language model.':'Live mode sends this input to OpenAI and may incur charges. Do not submit confidential information.'}</span></div>
     <button className="primary" type="submit" disabled={busy||!online||prompt.trim().length<3}>{busy?'Processing…':'Generate response'} <ArrowRight size={17}/></button>
    </form>
    <section className="panel output"><div className="panelhead"><div><h2>Response</h2><p>{result?taskName(result.task)+' · '+result.model:'Your result will appear here.'}</p></div>{result&&<div className="actions"><button onClick={copy} aria-label="Copy response" title="Copy"><Clipboard size={17}/></button><button onClick={download} aria-label="Download response" title="Download"><Download size={17}/></button></div>}</div>
     {result?<><div className="answer">{result.output}</div><div className="resultfoot">{result.mode==='demo'?'Rule-based demo output':'Live AI output · review for accuracy'}<span>{result.duration_ms} ms</span></div>{copied&&<p role="status" className="copied">Copied to clipboard</p>}</>:<div className="empty"><div className="empty-icon"><Sparkles size={29}/></div><h3>{busy?'Preparing your response…':'Ready when you are'}</h3><p>{busy?'This may take a moment.':'Choose a tool, enter your information and generate a response.'}</p></div>}
    </section>
   </div>
   <div className="bottomline"><span><Clock size={14}/> {usage.requests} saved requests</span><span>Demo requests never use API tokens.</span></div>
   </>}
   {page==='history'&&<><div className="section-title"><div><h1>History</h1><p>Revisit the most recent 100 saved tasks.</p></div><button className="danger" disabled={busy||!history.length} onClick={()=>setConfirm('all')}><Trash2 size={16}/> Clear history</button></div><div className="panel history-panel">{history.length===0?<div className="empty"><History size={30}/><h3>No saved requests</h3><button className="primary" onClick={()=>setPage('workspace')}>Go to assistant</button></div>:history.map(j=><div className="history-row" key={j.id}><button className="history-open" onClick={()=>openJob(j)} disabled={busy}><strong>{taskName(j.task)}</strong><span>{j.prompt}</span><small>{new Date(j.created_at).toLocaleString()} · {j.mode}</small></button><button className="icon-button" disabled={busy} aria-label={'Delete '+taskName(j.task)} onClick={()=>setConfirm(j.id)}><Trash2 size={17}/></button></div>)}</div></>}
   {page==='usage'&&<><div className="section-title"><div><h1>Usage overview</h1><p>Actual recorded provider token counts; demo tasks have no token usage.</p></div></div><div className="metrics">{[['Saved requests',usage.requests],['Demo requests',usage.demo_requests],['Live requests',usage.live_requests],['Input tokens',usage.input_tokens],['Output tokens',usage.output_tokens],['Live attempts today',usage.live_attempts_today+' / '+usage.live_daily_limit]].map(([n,v])=><div className="panel metric" key={n}><p>{n}</p><strong>{typeof v==='number'?v.toLocaleString():v}</strong></div>)}</div><div className="panel"><h2>Provider and limits</h2><p>Live mode: {live?'configured':'disabled'}. Requests are capped at 20 live attempts per UTC day, and 1,000 output tokens per attempt. Token counts are not cost estimates. Clearing history removes saved usage totals but does not reset the daily attempt limit.</p></div></>}
   </div>
  </main>
  {confirm!==null&&<div className="overlay" role="presentation"><div className="dialog" role="dialog" aria-modal="true" aria-labelledby="delete-heading"><h2 id="delete-heading">{confirm==='all'?'Clear saved history?':'Delete this request?'}</h2><p>This removes the saved input and response from local history and cannot be undone.</p><div><button className="secondary" onClick={()=>setConfirm(null)}>Cancel</button><button className="danger" onClick={remove}>Delete</button></div></div></div>}
 </div>
}
createRoot(document.getElementById('root')!).render(<App/>)
