import { createElement, useEffect, useRef, useState } from 'react';
import '@google/model-viewer';
import { Button } from './components/ui/button';

type ViewerElement = HTMLElement & { cameraOrbit: string; jumpCameraToGoal: () => void };

export default function PavilionViewer({model, poster, iteration}: {model:string;poster:string;iteration:number}) {
  const viewer = useRef<ViewerElement|null>(null);
  const [failed,setFailed] = useState(false);
  const [source,setSource] = useState<string>();
  useEffect(()=>{
    const controller=new AbortController();
    let objectUrl:string|undefined;
    setFailed(false);setSource(undefined);
    fetch(model,{signal:controller.signal}).then(async response=>{
      if(!response.ok)throw new Error('Model download failed');
      let bytes=await response.arrayBuffer();
      const header=new Uint8Array(bytes,0,Math.min(bytes.byteLength,2));
      if(header[0]===31&&header[1]===139){
        const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
        bytes=await new Response(stream).arrayBuffer();
      }
      if(controller.signal.aborted)return;
      objectUrl=URL.createObjectURL(new Blob([bytes],{type:'model/gltf-binary'}));
      setSource(objectUrl);
    }).catch(()=>{if(!controller.signal.aborted)setFailed(true);});
    return ()=>{controller.abort();if(objectUrl)URL.revokeObjectURL(objectUrl);};
  },[model]);
  useEffect(()=>{
    const element=viewer.current;
    if(!element)return;
    setFailed(false);
    const error=()=>setFailed(true);
    element.addEventListener('error',error);
    return ()=>element.removeEventListener('error',error);
  },[model]);
  return <div className="pavilion-viewer">
    {createElement('model-viewer', {
      ref:viewer, src:source, poster, alt:'Rotatable pavilion geometry for saved iteration '+iteration,
      'camera-controls':true, 'touch-action':'pan-y', 'shadow-intensity':'0.7',
      'camera-orbit':'35deg 70deg auto', 'field-of-view':'35deg',
      'interaction-prompt':'auto', 'ar':false,
      style:{display:'block',width:'100%',height:'100%',background:'#f3f3ef'},
    })}
    <div className="viewer-tools"><span>Drag to rotate · Scroll or pinch to zoom</span><Button variant="ghost" onClick={()=>{if(viewer.current){viewer.current.cameraOrbit='35deg 70deg auto';viewer.current.jumpCameraToGoal();}}}>Reset view</Button></div>
    {failed&&<p className="viewer-error" role="alert">The 3D model could not load. The saved image is shown.</p>}
  </div>;
}
