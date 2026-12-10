import {createElement,useEffect,useRef,useState} from 'react';
import '@google/model-viewer';
import {Button} from './components/ui/button';
import {combineGlb,decodeGlb,encodeGlb,loadIterationGlb,loadSite,pavilionFrame,selectAreaLayers,type AreaKey,type AreaVisibility,type SiteContext,type Vec3,type ViewMode} from './gltfContext';
type ViewerElement=HTMLElement&{cameraOrbit:string;cameraTarget:string;jumpCameraToGoal:()=>void;getCameraOrbit:()=>{theta:number;phi:number;radius:number};getCameraTarget:()=>{x:number;y:number;z:number}};
type CameraFrame={target:string;orbit:string};
type Props={model:string;areaModel?:string;areas?:Record<AreaKey,number>;context:SiteContext;position:Vec3;iteration:number;mode:ViewMode;onModeChange:(mode:ViewMode)=>void;visibleAreas?:AreaVisibility;onAreaToggle?:(key:AreaKey)=>void};
const noAreas:AreaVisibility={playground:false,restricted:false,safe:false};
const layers:{key:AreaKey;label:string;color:string}[]=[{key:'playground',label:'Possible playground area',color:'#c3c78c'},{key:'restricted',label:'Restricted area',color:'#c69e73'},{key:'safe',label:'Safe zone',color:'#7cb895'}];
const targetText=(p:Vec3)=>p.map(value=>value+'m').join(' ');
export default function PavilionViewer({model,areaModel,areas,context,position,iteration,mode,onModeChange,visibleAreas=noAreas,onAreaToggle}:Props){
 const viewer=useRef<ViewerElement|null>(null);
 const selectedScene=useRef('');
 const cameraAfterLoad=useRef<CameraFrame|null>(null);
 const [source,setSource]=useState<string>();
 const [phase,setPhase]=useState<'loading'|'ready'|'failed'>('loading');
 const [retry,setRetry]=useState(0);
 const px=position[0],py=position[1],pz=position[2];
 const bearing=mode==='site'?Math.atan2(-px,-pz)*180/Math.PI:35;
 const [frame,setFrame]=useState({target:targetText([px,py+2,pz]),orbit:bearing+'deg 65deg 20m'});
 const playground=visibleAreas.playground,restricted=visibleAreas.restricted,safe=visibleAreas.safe;
 useEffect(()=>{
  let cancelled=false,url:string|undefined;
  const sceneKey=model+'|'+mode;
  let retainedCamera:CameraFrame|null=null;
  if(selectedScene.current===sceneKey&&viewer.current){
   try{
    const orbit=viewer.current.getCameraOrbit(),target=viewer.current.getCameraTarget();
    if([orbit.theta,orbit.phi,orbit.radius,target.x,target.y,target.z].every(Number.isFinite)&&orbit.radius>0)retainedCamera={target:targetText([target.x,target.y,target.z]),orbit:orbit.theta+'rad '+orbit.phi+'rad '+orbit.radius+'m'};
   }catch{/* Use the default frame while an earlier scene is loading. */}
  }
  selectedScene.current=sceneKey;
  setPhase('loading');setSource(undefined);
  Promise.all([loadIterationGlb(model),mode==='site'?loadSite(context.model):Promise.resolve(null),areaModel&&mode==='site'&&(playground||restricted||safe)?loadIterationGlb(areaModel):Promise.resolve(null)]).then(([pavilion,site,regions])=>{
   if(cancelled)return;
   const placement:Vec3=mode==='site'?[px,py,pz]:[0,0,0];
   const camera=pavilionFrame(pavilion,placement);
   const defaultFrame={target:targetText(camera.target),orbit:bearing+'deg 65deg '+camera.distance+'m'};
   setFrame(defaultFrame);cameraAfterLoad.current=retainedCamera??defaultFrame;
   if(site&&regions)site=decodeGlb(combineGlb(site,selectAreaLayers(regions,{playground,restricted,safe}),placement,'Calculated areas at their saved site position'));
   const bytes=site?combineGlb(site,pavilion,placement):encodeGlb(pavilion);
   url=URL.createObjectURL(new Blob([bytes],{type:'model/gltf-binary'}));setSource(url);
  }).catch(error=>{if(!cancelled){console.error('3D preview failed',error);setPhase('failed');}});
  return ()=>{cancelled=true;if(url)URL.revokeObjectURL(url);};
 },[model,areaModel,context.model,px,py,pz,bearing,retry,mode,playground,restricted,safe]);
 useEffect(()=>{
  const element=viewer.current;if(!element)return;
  const loaded=()=>{const camera=cameraAfterLoad.current;if(camera){element.cameraTarget=camera.target;element.cameraOrbit=camera.orbit;element.jumpCameraToGoal();}setPhase('ready');},failed=()=>setPhase('failed');
  element.addEventListener('load',loaded);element.addEventListener('error',failed);
  if(source)element.setAttribute('src',source);else element.removeAttribute('src');
  return ()=>{element.removeEventListener('load',loaded);element.removeEventListener('error',failed);};
 },[source]);
 function frameSite(){if(viewer.current){viewer.current.cameraTarget=targetText(context.siteCamera.target);viewer.current.cameraOrbit='35deg 35deg '+context.siteCamera.distance+'m';viewer.current.jumpCameraToGoal();}}
 function framePavilion(){if(viewer.current){viewer.current.cameraTarget=frame.target;viewer.current.cameraOrbit=frame.orbit;viewer.current.jumpCameraToGoal();}}
 return <section className="viewer-shell" aria-label="Interactive pavilion preview">
  <div className="viewer-mode-switch" role="group" aria-label="3D viewing option"><Button variant={mode==='site'?'default':'ghost'} aria-pressed={mode==='site'} onClick={()=>onModeChange('site')}>With surroundings</Button><Button variant={mode==='pavilion'?'default':'ghost'} aria-pressed={mode==='pavilion'} onClick={()=>onModeChange('pavilion')}>Pavilion only</Button></div>
  <div className="pavilion-viewer" aria-busy={phase==='loading'}>
   {createElement('model-viewer',{ref:viewer,alt:'Rotatable '+(mode==='site'?'pavilion with surroundings':'pavilion only')+' for saved iteration '+iteration,
    'camera-controls':true,'touch-action':'pan-y','camera-orbit':frame.orbit,'camera-target':frame.target,'field-of-view':'35deg',
    'min-camera-orbit':'auto 10deg 3m','max-camera-orbit':'auto 85deg 600m','shadow-intensity':'0',
    'interaction-prompt':'none',loading:'eager',reveal:'auto',
    style:{display:'block',width:'100%',height:'100%',background:'#f3f3ef'}})}
   {phase==='loading'&&<p className="viewer-loading" role="status">{mode==='site'?'Loading 3D site…':'Loading pavilion…'}</p>}
   {phase==='failed'&&<div className="viewer-error" role="alert">The 3D scene could not load. <Button variant="ghost" onClick={()=>setRetry(n=>n+1)}>Retry 3D view</Button></div>}
   <div className="viewer-tools"><span>Drag to rotate · Scroll or pinch to zoom</span><div>{mode==='site'&&<Button variant="ghost" onClick={frameSite}>View site</Button>}<Button variant="ghost" onClick={framePavilion}>Reset view</Button></div></div>
  </div>
  {mode==='site'&&areas&&areaModel&&onAreaToggle&&<fieldset className="area-legend"><legend>Calculated areas · toggle layers</legend>{layers.map(layer=><label key={layer.key}><input type="checkbox" checked={visibleAreas[layer.key]} onChange={()=>onAreaToggle(layer.key)}/><span className="area-swatch" style={{background:layer.color}} aria-hidden="true"/><span>{layer.label}<strong>{areas[layer.key].toLocaleString(undefined,{maximumFractionDigits:3})} m²</strong></span></label>)}</fieldset>}
 </section>;
}
