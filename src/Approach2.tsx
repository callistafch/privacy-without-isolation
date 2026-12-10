import {lazy,Suspense,useEffect,useState} from 'react';
import {Button} from './components/ui/button';
import type {SiteContext,Vec3,ViewMode} from './gltfContext';
const PavilionViewer=lazy(()=>import('./PavilionViewer'));
type Parameters={capacity:number;radius:number;screenDegree:number};
type Iteration={id:string;parameters:Parameters;feasiblePlaygroundArea:number;areaWasNull:boolean;model:string;position:Vec3;areaModel?:string|null};
type Dataset={iterations:Iteration[];surroundings:SiteContext;totalCombinations:number;complete:boolean;repositoryUrl:string};
const controls:{key:keyof Parameters;label:string;min:number;max:number;step:number;unit:string}[]=[
 {key:'capacity',label:'Pavilion Capacity',min:1,max:3,step:1,unit:''},
 {key:'radius',label:'Modul’s Radius',min:1.8,max:2.4,step:.2,unit:' m'},
 {key:'screenDegree',label:'Screen Extended Degree',min:5,max:25,step:5,unit:'°'}
];
const defaults:Parameters={capacity:3,radius:1.8,screenDegree:15};
export default function Approach2(){
 const [dataset,setDataset]=useState<Dataset|null>(null);
 const [parameters,setParameters]=useState(defaults);
 const [mode,setMode]=useState<ViewMode>('site');
 const [showPlayground,setShowPlayground]=useState(true);
 const [error,setError]=useState('');
 const [reload,setReload]=useState(0);
 useEffect(()=>{
  const controller=new AbortController();setError('');
  fetch('/datasets/approach2/index.json',{signal:controller.signal}).then(r=>{if(!r.ok)throw Error('The Approach 2 dataset could not load.');return r.json();}).then((data:Dataset)=>{
   if(!Array.isArray(data.iterations)||!data.iterations.length||!data.surroundings?.model)throw Error('The Approach 2 dataset is incomplete.');
   for(const row of data.iterations)if(!Number.isFinite(row.feasiblePlaygroundArea)||row.feasiblePlaygroundArea<0||!row.model||row.position?.length!==3||!row.position.every(Number.isFinite)||!controls.every(c=>Number.isFinite(row.parameters?.[c.key])))throw Error('An iteration contains invalid data.');
   if(!controller.signal.aborted)setDataset(data);
  }).catch(reason=>{if(!controller.signal.aborted)setError((reason as Error).message);});
  return()=>controller.abort();
 },[reload]);
 const rows=dataset?.iterations??[];
 const selected=rows.find(row=>controls.every(c=>row.parameters[c.key]===parameters[c.key]));
 const number=selected?rows.indexOf(selected)+1:0;
 return <article className="approach-one approach-two" aria-label="Approach 2 parametric study"><div className="approach-workspace">
  <div className="rhino-views"><figure>{dataset&&selected?<Suspense fallback={<div className="dataset-view-placeholder">Loading interactive 3D preview…</div>}><PavilionViewer model={selected.model} areaModel={selected.areaModel??undefined} visibleAreas={{playground:showPlayground,restricted:false,safe:false}} context={dataset.surroundings} position={selected.position} iteration={number} mode={mode} onModeChange={setMode}/></Suspense>:<div className="dataset-view-placeholder">{error?'3D preview unavailable':dataset?'This combination has no saved result.':'Loading interactive 3D preview…'}</div>}<figcaption>{mode==='site'?'Pavilion with surroundings':'Pavilion only'}{selected?' · iteration '+number:''}</figcaption></figure>{mode==='site'&&selected&&<div className="playground-preview-control"><label><input type="checkbox" checked={showPlayground} onChange={event=>setShowPlayground(event.target.checked)}/><span className="playground-orange-swatch" aria-hidden="true"/>Feasible playground area <strong>{selected.feasiblePlaygroundArea.toLocaleString(undefined,{maximumFractionDigits:3})} m²</strong></label>{selected.feasiblePlaygroundArea===0&&<p>No feasible playground area for this iteration.</p>}</div>}</div>
  <aside className="parameter-panel"><section aria-labelledby="approach2-parameters"><h1 id="approach2-parameters">Parameter Slider</h1><div className="parameter-sliders">{controls.map(control=><div className="parameter-control" key={control.key}><label htmlFor={'a2-'+control.key}>{control.label}<output htmlFor={'a2-'+control.key}>{parameters[control.key]}{control.unit}</output></label><input id={'a2-'+control.key} type="range" min={control.min} max={control.max} step={control.step} value={parameters[control.key]} disabled={!dataset} aria-valuetext={parameters[control.key]+control.unit} onChange={event=>setParameters(previous=>({...previous,[control.key]:Number(Number(event.target.value).toFixed(1))}))}/><div className="dataset-slider-values" aria-hidden="true"><span>{control.min}{control.unit}</span><span>Step {control.step}</span><span>{control.max}{control.unit}</span></div></div>)}</div></section>
   <section className="area-results" aria-labelledby="approach2-result"><h2 id="approach2-result">Result{selected&&<span>Iteration {number}</span>}</h2><dl><div className="area-row"><dt>Feasible Playground Area</dt><dd className="area-value feasible">{selected?selected.feasiblePlaygroundArea.toLocaleString(undefined,{maximumFractionDigits:3}):'—'}{selected&&<span>m²</span>}</dd></div></dl>{selected?.areaWasNull&&<p className="null-area-note">Grasshopper returned null for this area, recorded as 0 m².</p>}</section>
   <div className="dataset-status"><p role="status">{error||(dataset?rows.length+' saved combinations · calculated from APPROACH 2.gh':'Loading calculated iterations…')}</p>{error&&<Button onClick={()=>setReload(n=>n+1)}>Retry loading</Button>}<p className="dataset-explanation">Each selection displays its saved Grasshopper geometry and calculated area. Rotate or zoom the model to explore the design.</p>{dataset?.complete&&<a href="/datasets/approach2/combinations.csv" download>Download all 60 calculation records (CSV)</a>}{dataset?.repositoryUrl&&<a href={dataset.repositoryUrl} target="_blank" rel="noreferrer">View dataset on GitHub</a>}</div>
  </aside></div></article>;
}
