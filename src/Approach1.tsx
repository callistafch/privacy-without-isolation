import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Button } from './components/ui/button';
import type {AreaKey,AreaVisibility,SiteContext,ViewMode} from './gltfContext';
const PavilionViewer=lazy(()=>import('./PavilionViewer'));

type Parameters = {samplePosition:number;platformHeight:number;platformRadius:number;wallHeight:number};
type Iteration = {id:string;parameters:Parameters;areas:{playground:number;restricted:number;safe:number};images:{site:string};model:string;areaModel:string;calculatedAt:number;source:string};
type Dataset = {schemaVersion:number;iterations:Iteration[];surroundings:SiteContext;failed?:{parameters:Parameters;error:string}[];totalCombinations?:number;complete?:boolean;repositoryUrl?:string};
const samplePositions=[0,2,3,6,9,12,19,22,42,48];
const controls:{key:keyof Parameters;label:string;unit:string;min:number;max:number;step:number}[]=[
 {key:'samplePosition',label:'Sample Position',unit:'',min:0,max:48,step:1},
 {key:'platformHeight',label:'Platform’s Height',unit:' m',min:1,max:3,step:.5},
 {key:'platformRadius',label:'Platform’s Radius',unit:' m',min:1,max:3,step:.5},
 {key:'wallHeight',label:'Wall (Buffer)’s Height',unit:' m',min:.8,max:1.2,step:.2}
];
const defaults:Parameters={samplePosition:9,platformHeight:2,platformRadius:2,wallHeight:.8};
const historyKey='privacy-approach1-dataset-history-requested-grid-v2';
function validateDataset(value:Dataset):Dataset {
 if(value.schemaVersion!==1||!Array.isArray(value.iterations)||!value.iterations.length)throw new Error('No saved iterations are available.');
 if(!value.surroundings?.model||!samplePositions.every(i=>value.surroundings.samplePositions?.[i]?.length===3&&value.surroundings.samplePositions[i].every(Number.isFinite)))throw new Error('The shared site surroundings are incomplete.');
 const seen=new Set<string>();
 for(const row of value.iterations){
  if(!row.id||seen.has(row.id)||!controls.every(c=>Number.isFinite(row.parameters?.[c.key]))||!['playground','restricted','safe'].every(key=>Number.isFinite(row.areas?.[key as keyof Iteration['areas']]))||!row.model||!row.areaModel||!row.images?.site)throw new Error('The iteration dataset is incomplete.');
  seen.add(row.id);
 }
 return value;
}
function preload(src:string){
 return new Promise<void>((resolve,reject)=>{const image=new Image();image.onload=()=>resolve();image.onerror=()=>reject(new Error('A saved viewport image could not be loaded.'));image.src=src;});
}
function readHistory():string[]{try{const value=JSON.parse(localStorage.getItem(historyKey)??'[]');return Array.isArray(value)?value.filter((id:unknown):id is string=>typeof id==='string').slice(-100):[]}catch{return []}}
export default function Approach1(){
 const [dataset,setDataset]=useState<Dataset|null>(null);
 const [viewMode,setViewMode]=useState<ViewMode>('site');
 const [visibleAreas,setVisibleAreas]=useState<AreaVisibility>({playground:true,restricted:true,safe:true});
 const toggleArea=(key:AreaKey)=>setVisibleAreas(previous=>({...previous,[key]:!previous[key]}));
 const [selected,setSelected]=useState<Iteration|null>(null);
 const [requested,setRequested]=useState<Parameters>(defaults);
 const [displayed,setDisplayed]=useState<Iteration|null>(null);
 const [history,setHistory]=useState<string[]>(readHistory);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState('');
 const [notice,setNotice]=useState('');
 const [reload,setReload]=useState(0);
 const serial=useRef(0);
 useEffect(()=>{
  const controller=new AbortController();
  setLoading(true);setError('');
  fetch('/datasets/approach1/index.json',{signal:controller.signal})
   .then(response=>{if(!response.ok)throw new Error('The saved dataset could not be loaded.');return response.json();})
   .then(validateDataset)
   .then(data=>{
    if(controller.signal.aborted)return;
    setDataset(data);setRequested(defaults);setNotice('');
    setSelected(data.iterations.find(row=>controls.every(c=>row.parameters[c.key]===defaults[c.key]))??data.iterations[0]);
   })
   .catch(reason=>{if(!controller.signal.aborted){setError((reason as Error).message);setLoading(false);}});
  return ()=>controller.abort();
 },[reload]);
 useEffect(()=>{
  if(!selected)return;
  const current=++serial.current;
  let cancelled=false;
  setLoading(true);setError('');
  preload(selected.images.site).then(()=>{
   if(cancelled||current!==serial.current)return;
   setDisplayed(selected);setLoading(false);
   setHistory(previous=>{const next=[...previous.filter(id=>id!==selected.id),selected.id].slice(-100);try{localStorage.setItem(historyKey,JSON.stringify(next));}catch{/* Viewing remains available without browser storage. */}return next;});
  }).catch(reason=>{if(!cancelled){setError((reason as Error).message);setLoading(false);}});
  return ()=>{cancelled=true;};
 },[selected]);
 const rows=dataset?.iterations??[];
 function choose(key:keyof Parameters,value:number){
  if(!selected)return;
  const wanted={...requested,[key]:Number(value.toFixed(1))};
  setRequested(wanted);
  const distance=(row:Iteration)=>controls.reduce((total,control)=>{
   return total+Math.pow((row.parameters[control.key]-wanted[control.key])/(control.max-control.min),2);
  },0);
  const next=rows.reduce<Iteration|null>((best,row)=>!best||distance(row)<distance(best)?row:best,null);
  if(!next)return;
  const adjusted=controls.filter(control=>next.parameters[control.key]!==wanted[control.key]);
  const invalid=dataset?.failed?.find(row=>controls.every(c=>row.parameters[c.key]===wanted[c.key]));
  setNotice(adjusted.length?(invalid?'Grasshopper returned no complete result for this combination. Nearest valid saved option shown.':'Nearest saved option shown. This requested combination has not been computed.'):'Exact saved option shown.');
  setSelected(next);
 }
 const visited=history.map(id=>rows.find(row=>row.id===id)).filter((row):row is Iteration=>!!row);
 function exportCsv(){
  const header='Iteration,Sample Position,Platform Height (m),Platform Radius (m),Wall Height (m),Playground (m2),Restricted (m2),Safe (m2),Calculated At';
  const lines=visited.map(row=>[row.id,...controls.map(c=>row.parameters[c.key]),row.areas.playground,row.areas.restricted,row.areas.safe,new Date(row.calculatedAt*1000).toISOString()].join(','));
  const url=URL.createObjectURL(new Blob([[header,...lines].join('\n')],{type:'text/csv'}));
  const link=document.createElement('a');link.href=url;link.download='approach-1-iterations.csv';link.click();URL.revokeObjectURL(url);
 }
 const iterationNumber=displayed?rows.findIndex(row=>row.id===displayed.id)+1:0;
 return <article className="approach-one" aria-label="Approach 1 parametric study">
  <div className="approach-workspace">
   <div className="rhino-views" aria-busy={loading}>
    <figure>{displayed&&dataset?<Suspense fallback={<div className="dataset-view-placeholder pavilion">Loading interactive 3D site…</div>}><PavilionViewer key={displayed.id} model={displayed.model} areaModel={displayed.areaModel} areas={displayed.areas} mode={viewMode} onModeChange={setViewMode} visibleAreas={visibleAreas} onAreaToggle={toggleArea} context={dataset.surroundings} position={dataset.surroundings.samplePositions[displayed.parameters.samplePosition]} iteration={iterationNumber}/></Suspense>:<div className="dataset-view-placeholder pavilion">{error?'3D view unavailable':'Loading interactive 3D site…'}</div>}<figcaption>{viewMode==='site'?'Pavilion, surroundings, and calculated areas':'Pavilion only'}{displayed?' · iteration '+iterationNumber:''}{loading&&displayed?' · loading selection…':''}</figcaption></figure>
    <figure>{displayed?<img src={displayed.images.site} alt={'Calculated site top view for saved iteration '+iterationNumber}/>:<div className="dataset-view-placeholder site">{error?'Top view unavailable':'Loading site top view…'}</div>}<figcaption>Site top view{displayed?' · iteration '+iterationNumber:''}</figcaption></figure>
   </div>
   <aside className="parameter-panel">
    <section aria-labelledby="parameters-title">
     <h1 id="parameters-title">Parameter Slider</h1>
     <div className="parameter-sliders">{controls.map(control=>{const value=requested[control.key];return <div className="parameter-control" key={control.key}>
      <label htmlFor={control.key}>{control.label}<output htmlFor={control.key}>{value??'—'}{value!==undefined?control.unit:''}</output></label>
      <input id={control.key} type="range" min={control.key==='samplePosition'?0:control.min} max={control.key==='samplePosition'?samplePositions.length-1:control.max} step={control.key==='samplePosition'?1:control.step} value={control.key==='samplePosition'?samplePositions.indexOf(value):value} disabled={!selected} aria-valuetext={String(value)+control.unit} onChange={event=>choose(control.key,control.key==='samplePosition'?samplePositions[Number(event.target.value)]:Number(event.target.value))}/>
      <div className="dataset-slider-values" aria-hidden="true"><span>{control.min}{control.unit}</span><span>{control.key==='samplePosition'?'10 selected positions':'Step '+control.step}</span><span>{control.max}{control.unit}</span></div>
     </div>;})}</div>
    </section>
    <section className="area-results" aria-labelledby="results-title" aria-busy={loading}>
     <h2 id="results-title">Result{displayed?<span>Iteration {iterationNumber}</span>:null}</h2>
     {displayed&&<div className="displayed-parameters"><strong>{controls.every(c=>displayed.parameters[c.key]===requested[c.key])?'Exact saved parameters':'Nearest saved parameters'}</strong><dl>{controls.map(control=><div key={control.key}><dt>{control.label}</dt><dd>{displayed.parameters[control.key]}{control.unit}</dd></div>)}</dl></div>}
     <dl>{([{key:'playground',label:'Possible Playground Area'},{key:'restricted',label:'Restricted Area for Public'},{key:'safe',label:'Safe Zone'}] as const).map(area=><div className="area-row" key={area.key}><dt>{area.label}</dt><dd className={'area-value '+area.key}>{displayed?displayed.areas[area.key].toLocaleString(undefined,{maximumFractionDigits:3}):'—'}{displayed&&<span>m²</span>}</dd></div>)}</dl>
    </section>
    <div className="dataset-status"><p role="status">{error|| (loading?'Loading selected iteration…':(dataset?.complete?'All '+dataset.totalCombinations+' combinations processed · ':'')+rows.length+' valid saved combinations'+(dataset?.failed?.length?' · '+dataset.failed.length+' combinations without a complete Grasshopper result':'')+' · calculated from APPROACH 1.gh')}</p>{notice&&<p>{notice}</p>}{error&&<Button onClick={()=>{setReload(n=>n+1);if(selected)setSelected({...selected});}}>Retry loading</Button>}<p className="dataset-explanation">Sliders show your requested values. The model, top view, and areas use the saved parameters listed above. Unsaved combinations load the nearest saved option.</p>{dataset?.complete&&<a href="/datasets/approach1/combinations.csv" download>Download all 750 calculation records (CSV)</a>}{dataset?.repositoryUrl&&<a href={dataset.repositoryUrl} target="_blank" rel="noreferrer">View dataset on GitHub</a>}</div>
   </aside>
  </div>
  <section className="iteration-history" aria-labelledby="iterations-title"><div className="iteration-header"><h2 id="iterations-title">Viewed iterations</h2><Button variant="ghost" disabled={!visited.length} onClick={exportCsv}>Export CSV</Button></div>{visited.length?<div className="iteration-table-scroll"><table><thead><tr><th>Iteration</th>{controls.map(c=><th key={c.key}>{c.label}</th>)}<th>Playground (m²)</th><th>Restricted (m²)</th><th>Safe (m²)</th><th>View</th></tr></thead><tbody>{visited.map(row=><tr key={row.id}><td>{rows.findIndex(item=>item.id===row.id)+1}</td>{controls.map(c=><td key={c.key}>{row.parameters[c.key]}{c.unit}</td>)}<td>{row.areas.playground.toFixed(3)}</td><td>{row.areas.restricted.toFixed(3)}</td><td>{row.areas.safe.toFixed(3)}</td><td><Button variant="ghost" onClick={()=>{setSelected(row);setRequested(row.parameters);setNotice('Exact saved option shown.');}}>Load iteration</Button></td></tr>)}</tbody></table></div>:<p>Select a saved combination to begin. Export viewed iterations as CSV to keep a separate copy.</p>}</section>
 </article>;
}


