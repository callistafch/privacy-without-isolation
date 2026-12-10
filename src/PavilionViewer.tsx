import {createElement,useEffect,useRef,useState} from 'react';
import '@google/model-viewer';
import {Button} from './components/ui/button';
import {combineGlb,fetchGlb,loadSite,pavilionFrame,type SiteContext,type Vec3} from './gltfContext';
type ViewerElement=HTMLElement&{cameraOrbit:string;cameraTarget:string;jumpCameraToGoal:()=>void};
type Props={model:string;context:SiteContext;position:Vec3;iteration:number};
const targetText=(p:Vec3)=>p.map(value=>value+'m').join(' ');
export default function PavilionViewer({model,context,position,iteration}:Props){
 const viewer=useRef<ViewerElement|null>(null);
 const [source,setSource]=useState<string>();
 const [phase,setPhase]=useState<'loading'|'ready'|'failed'>('loading');
 const [retry,setRetry]=useState(0);
 const px=position[0],py=position[1],pz=position[2];
 const bearing=Math.atan2(-px,-pz)*180/Math.PI;
 const [frame,setFrame]=useState({target:targetText([px,py+2,pz]),orbit:bearing+'deg 65deg 20m'});
 useEffect(()=>{
  const controller=new AbortController();let url:string|undefined;
  setPhase('loading');setSource(undefined);
  Promise.all([loadSite(context.model),fetchGlb(model,controller.signal)]).then(([site,pavilion])=>{
   if(controller.signal.aborted)return;
   const camera=pavilionFrame(pavilion,[px,py,pz]);
   setFrame({target:targetText(camera.target),orbit:bearing+'deg 65deg '+camera.distance+'m'});
   const bytes=combineGlb(site,pavilion,[px,py,pz]);
   url=URL.createObjectURL(new Blob([bytes],{type:'model/gltf-binary'}));setSource(url);
  }).catch(()=>{if(!controller.signal.aborted)setPhase('failed');});
  return ()=>{controller.abort();if(url)URL.revokeObjectURL(url);};
 },[model,context.model,px,py,pz,bearing,retry]);
 useEffect(()=>{
  const element=viewer.current;if(!element)return;
  const loaded=()=>setPhase('ready'),failed=()=>setPhase('failed');
  element.addEventListener('load',loaded);element.addEventListener('error',failed);
  if(source)element.setAttribute('src',source);else element.removeAttribute('src');
  return ()=>{element.removeEventListener('load',loaded);element.removeEventListener('error',failed);};
 },[source]);
 function frameSite(){if(viewer.current){viewer.current.cameraTarget=targetText(context.siteCamera.target);viewer.current.cameraOrbit='35deg 35deg '+context.siteCamera.distance+'m';viewer.current.jumpCameraToGoal();}}
 function framePavilion(){if(viewer.current){viewer.current.cameraTarget=frame.target;viewer.current.cameraOrbit=frame.orbit;viewer.current.jumpCameraToGoal();}}
 return <div className="pavilion-viewer" aria-busy={phase==='loading'}>
  {createElement('model-viewer',{ref:viewer,alt:'Rotatable pavilion and site surroundings for saved iteration '+iteration,
   'camera-controls':true,'touch-action':'pan-y','camera-orbit':frame.orbit,'camera-target':frame.target,'field-of-view':'35deg',
   'min-camera-orbit':'auto 10deg 3m','max-camera-orbit':'auto 85deg 600m','shadow-intensity':'0',
   'interaction-prompt':'none',loading:'eager',reveal:'auto',
   style:{display:'block',width:'100%',height:'100%',background:'#f3f3ef'}})}
  {phase==='loading'&&<p className="viewer-loading" role="status">Loading interactive 3D site…</p>}
  {phase==='failed'&&<div className="viewer-error" role="alert">The 3D scene could not load. <Button variant="ghost" onClick={()=>setRetry(n=>n+1)}>Retry 3D view</Button></div>}
  <div className="viewer-tools"><span>Drag to rotate · Scroll or pinch to zoom</span><div><Button variant="ghost" onClick={frameSite}>View site</Button><Button variant="ghost" onClick={framePavilion}>Reset view</Button></div></div>
 </div>;
}
