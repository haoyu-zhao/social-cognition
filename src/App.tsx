import {useEffect,useState} from 'react';
import {Activity,BookOpen,Check,Copy,Database,FlaskConical,Moon,Settings2,Sun} from 'lucide-react';
import type {Bank,Mode,Run} from './core/types';
import {defaultSettings,type APISettings} from './core/api';
import {loadRuns,saveRun} from './core/storage';
import {Home,Dataset,Method} from './components/Pages';
import {Experiment} from './components/Experiment';
import {Results,RunLibrary} from './components/Results';
import {APISettingsPage} from './components/Settings';
export const REPO='https://github.com/haoyu-zhao/undercover-arena';
function useRoute(){const [route,setRoute]=useState(location.hash.slice(1)||'/');useEffect(()=>{const change=()=>{setRoute(location.hash.slice(1)||'/');window.scrollTo(0,0);};window.addEventListener('hashchange',change);return()=>window.removeEventListener('hashchange',change);},[]);return route;}
export default function App(){
 const route=useRoute();const [bank,setBank]=useState<Bank|null>(null),[error,setError]=useState(''),[settings,setSettings]=useState<APISettings>(defaultSettings),[runs,setRuns]=useState<Run[]>(loadRuns),[theme,setTheme]=useState(()=>localStorage.getItem('ua-theme')||'dark'),[copied,setCopied]=useState(false);
 useEffect(()=>{document.documentElement.dataset.theme=theme;localStorage.setItem('ua-theme',theme);},[theme]);
 useEffect(()=>{let mounted=true;Promise.all(['word_pairs','descriptions','manifest'].map(name=>fetch(`${import.meta.env.BASE_URL}data/${name}.json`).then(r=>{if(!r.ok)throw Error('Unable to load the local stimulus bank.');return r.json();}))).then(([pairs,descriptions,manifest])=>{if(mounted)setBank({pairs,descriptions,manifest});}).catch(e=>setError(String(e.message)));return()=>{mounted=false;};},[]);
 const refresh=()=>setRuns(loadRuns());const finish=(run:Run)=>{if(!saveRun(run))setError('Browser storage is full. Export this result before leaving.');setRuns(previous=>[run,...previous.filter(r=>r.id!==run.id)]);location.hash=`/results/${run.id}`;};
 const segments=route.split('/').filter(Boolean);const mode=(['meta','tom1','tom2'].includes(segments[1])?segments[1]:'meta') as Mode;
 let page;
 if(!bank)page=<div className="empty"><FlaskConical size={32}/><h1>{error||'Loading the arena…'}</h1><p>All stimuli and scoring are served with this site.</p></div>;
 else if(segments[0]==='play'||segments[0]==='llm')page=<Experiment key={route} bank={bank} mode={mode} llm={segments[0]==='llm'} settings={settings} onComplete={finish}/>;
 else if(segments[0]==='retry'&&segments[1]){const previous=runs.find(r=>r.id===segments[1]);page=previous?<Experiment key={route} bank={bank} mode={previous.mode} llm settings={settings} onComplete={finish} retryRun={previous}/>:<div className="empty"><h1>Run not found</h1><a href="#/results">Open results</a></div>;}
 else if(segments[0]==='dataset')page=<Dataset bank={bank}/>;
 else if(segments[0]==='method')page=<Method/>;
 else if(segments[0]==='settings')page=<APISettingsPage settings={settings} setSettings={setSettings} bank={bank}/>;
 else if(segments[0]==='results'&&segments[1]){const run=runs.find(r=>r.id===segments[1]);page=run?<Results run={run}/>:<div className="empty"><h1>Run not found on this device</h1><p>Result links identify local runs. Import the exported JSON to replay a run on another device.</p><a className="button" href="#/results">Open results library</a></div>;}
 else if(segments[0]==='results')page=<RunLibrary runs={runs} refresh={refresh} onImport={finish}/>;
 else page=<Home bank={bank}/>;
 return <><a className="skip-link" href="#main" onClick={e=>{e.preventDefault();document.getElementById('main')?.focus();document.getElementById('main')?.scrollIntoView();}}>Skip to content</a><header className="site-header"><a href="#/" className="brand" aria-label="Undercover Arena home"><span className="brand-symbol">u<span/></span><span>undercover<span className="brand-light">arena</span></span></a><nav aria-label="Main navigation">{[['/','Arena',Activity],['/dataset','Dataset',Database],['/results','Results',FlaskConical],['/method','Method',BookOpen]].map(([url,label,Icon])=>{const I=Icon as typeof Activity;return <a key={String(url)} href={`#${url}`} className={route===url||url!=='/'&&route.startsWith(String(url))?'nav-active':''}><I size={16}/><span>{String(label)}</span></a>;})}</nav><div className="header-tools"><a className="icon-button" href="#/settings" aria-label="API settings"><Settings2 size={19}/></a><button className="icon-button" onClick={()=>setTheme(theme==='dark'?'light':'dark')} aria-label={`Switch to ${theme==='dark'?'light':'dark'} appearance`}>{theme==='dark'?<Sun size={19}/>:<Moon size={19}/>}</button><button className="share-button" onClick={async()=>{try{await navigator.clipboard.writeText(location.href.split('#')[0]);setCopied(true);setTimeout(()=>setCopied(false),2000);}catch{setError('Copy the address from your browser to share the arena.');}}}>{copied?<Check size={15}/>:<Copy size={15}/>}<span>{copied?'Copied':'Share'}</span></button></div></header><main id="main" tabIndex={-1}>{error&&bank&&<p role="alert" className="notice">{error}</p>}{page}</main><footer><a className="footer-brand" href="#/">Undercover Arena</a><span>Observable actions. Reproducible experiments.</span><div><a href="#/method">Protocol ua-1.0.0</a><a href={REPO} target="_blank" rel="noreferrer">Source code</a></div></footer></>;
}
