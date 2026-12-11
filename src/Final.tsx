import {createElement,useEffect,useRef,useState} from 'react';
import '@google/model-viewer';
import type {Vec3} from './gltfContext';
import {Button} from './components/ui/button';
type Camera={eye:Vec3;target:Vec3};
type Config={model:string;main:Camera;pov1:Camera;pov2:Camera};
function View({source,camera,pov,label}:{source:string;camera:Camera;pov?:boolean;label:string}){
 const [yaw,setYaw]=useState(0),[ready,setReady]=useState(false),[failed,setFailed]=useState(false),[fov,setFov]=useState(41.1);
 const ref=useRef<HTMLElement|null>(null);
 const drag=useRef<{x:number;yaw:number}|null>(null);
 const delta=camera.eye.map((v,i)=>v-camera.target[i]);
 const distance=pov?1:Math.hypot(...delta);
 const theta=Math.atan2(delta[0],delta[2])+yaw*Math.PI/180;
 const phi=Math.acos(delta[1]/Math.hypot(...delta));
 const target=pov?[camera.eye[0]-Math.sin(phi)*Math.sin(theta),camera.eye[1]-Math.cos(phi),camera.eye[2]-Math.sin(phi)*Math.cos(theta)]:camera.target;
 useEffect(()=>{const element=ref.current;if(!element)return;const loaded=()=>setReady(true),error=()=>setFailed(true);element.addEventListener('load',loaded);element.addEventListener('error',error);element.setAttribute('src',source);const observer=new ResizeObserver(()=>{const box=element.getBoundingClientRect();if(box.width&&box.height)setFov(2*Math.atan(18/32*box.height/box.width)*180/Math.PI);});observer.observe(element);return()=>{observer.disconnect();element.removeEventListener('load',loaded);element.removeEventListener('error',error);};},[source]);
 return <section className={'final-view '+(pov?'final-pov':'final-main')} aria-label={label}>
 {createElement('model-viewer',{ref,alt:label,...(!pov?{'camera-controls':true}:{onPointerDown:(e:React.PointerEvent<HTMLElement>)=>{drag.current={x:e.clientX,yaw};e.currentTarget.setPointerCapture(e.pointerId);},onPointerMove:(e:React.PointerEvent<HTMLElement>)=>{if(drag.current)setYaw(Math.max(-70,Math.min(70,drag.current.yaw-(e.clientX-drag.current.x)*.18)));},onPointerUp:()=>{drag.current=null;},onPointerCancel:()=>{drag.current=null;}}),'camera-target':target.map(v=>v+'m').join(' '),'camera-orbit':`${theta}rad ${phi}rad ${distance}m`,'field-of-view':fov+'deg','min-field-of-view':fov+'deg','max-field-of-view':fov+'deg','min-camera-orbit':'auto 5deg .05m','max-camera-orbit':'auto 90deg 500m','interaction-prompt':'none','touch-action':'pan-y','interpolation-decay':0,loading:'eager',style:{width:'100%',height:'100%',display:'block'}})}
 {!ready&&!failed&&<p className="viewer-loading">Loading final model…</p>}{failed&&<p className="viewer-error" role="alert">The model could not load. Please refresh to retry.</p>}
 {pov?<div className="final-pov-controls"><label>{label}<input type="range" aria-label={label+' look left and right'} min={-70} max={70} step={1} value={yaw} onChange={e=>setYaw(Number(e.target.value))}/></label><Button variant="ghost" onClick={()=>setYaw(0)}>Reset</Button></div>:<div className="final-view-hint">Drag to rotate · Scroll or pinch to zoom <Button variant="ghost" onClick={()=>{const v=ref.current as HTMLElement&{cameraTarget:string;cameraOrbit:string;jumpCameraToGoal:()=>void};if(v){v.cameraTarget=camera.target.map(n=>n+'m').join(' ');v.cameraOrbit=`${theta}rad ${phi}rad ${distance}m`;v.jumpCameraToGoal();}}}>Reset view</Button></div>}
 </section>;
}
export default function Final(){
 const [config,setConfig]=useState<Config|null>(null),[source,setSource]=useState(''),[error,setError]=useState('');
 useEffect(()=>{let cancelled=false,url='';const controller=new AbortController();fetch('/datasets/final/index.json',{signal:controller.signal}).then(r=>{if(!r.ok)throw Error('Final model data could not load.');return r.json();}).then(async(c:Config)=>{const response=await fetch(c.model,{signal:controller.signal});if(!response.ok)throw Error('Final model could not download.');let bytes=await response.arrayBuffer();const magic=new Uint8Array(bytes,0,Math.min(2,bytes.byteLength));if(magic[0]===31&&magic[1]===139)bytes=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();if(bytes.byteLength<28||new DataView(bytes).getUint32(0,true)!==0x46546c67)throw Error('Invalid final model.');if(cancelled)return;url=URL.createObjectURL(new Blob([bytes],{type:'model/gltf-binary'}));setConfig(c);setSource(url);}).catch(()=>{if(!cancelled)setError('The final model could not load. Please refresh to retry.');});return()=>{cancelled=true;controller.abort();if(url)URL.revokeObjectURL(url);};},[]);
 return <article className="final-page"><blockquote>“A comfortable and safe public space is one where a mother never has to choose between her own well-being and her children’s safety, offering her the privacy and peace she needs while allowing her to remain close and connected to her children as they play and explore”</blockquote>
 {config&&source?<View source={source} camera={config.main} label="Final design — interactive 3D preview"/>:<div className="final-placeholder" role="status">{error||'Loading final 3D preview…'}</div>}
 <div className="final-bottom">{config&&source&&<><View source={source} camera={config.pov1} pov label="POV approach 1"/><View source={source} camera={config.pov2} pov label="POV approach 2"/></>}
 <section className="final-feedback"><p>We would love to hear your thoughts on the proposed spaces. Which design would make you feel most comfortable, safe, and connected to your children?</p><p>Share your perspective through the form below and help us create spaces that better understand and respond to the needs of mothers and children.</p><Button asChild><a href="https://docs.google.com/forms/d/e/1FAIpQLSfUWR-SkKxweUjDWcL-mju4KeFFPwIQLYVsUbOk02xUIE9Zpw/viewform?usp=publish-editor" target="_blank" rel="noreferrer">Share Your Thoughts</a></Button></section></div></article>;
}
