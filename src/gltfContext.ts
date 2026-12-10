export type Vec3 = [number, number, number];
export type AreaKey='playground'|'restricted'|'safe';
export type AreaVisibility=Record<AreaKey,boolean>;
export type ViewMode='site'|'pavilion';
export type SiteContext = {model:string;samplePositions:Record<string,Vec3>;siteCamera:{target:Vec3;distance:number};source:string};
type Accessor = {bufferView?:number;sparse?:unknown;min?:number[];max?:number[];[key:string]:unknown};
type BufferView = {buffer:number;byteOffset?:number;byteLength:number;[key:string]:unknown};
type Primitive = {attributes:Record<string,number>;indices?:number;material?:number;[key:string]:unknown};
type Node = {mesh?:number;children?:number[];[key:string]:unknown};
type Document = {asset:{version:string;generator?:string};buffers:{byteLength:number;uri?:string}[];bufferViews:BufferView[];accessors:Accessor[];materials:unknown[];meshes:{primitives:Primitive[]}[];nodes:Node[];scenes:{nodes:number[]}[];scene?:number;images?:unknown[];skins?:unknown[];animations?:unknown[];extensionsRequired?:string[]};
export type Glb = {document:Document;binary:Uint8Array};
export function pavilionFrame(pavilion:Glb,position:Vec3):{target:Vec3;distance:number} {
 const bounds=pavilion.document.meshes.flatMap(mesh=>mesh.primitives.map(p=>pavilion.document.accessors[p.attributes.POSITION]));
 if(!bounds.length||bounds.some(a=>a.min?.length!==3||a.max?.length!==3))throw Error('Pavilion framing bounds are missing');
 const low=[0,1,2].map(i=>Math.min(...bounds.map(a=>a.min![i])));
 const high=[0,1,2].map(i=>Math.max(...bounds.map(a=>a.max![i])));
 const target=position.map((v,i)=>v+(low[i]+high[i])/2) as Vec3;
 const diameter=Math.hypot(...high.map((v,i)=>v-low[i]));
 return {target,distance:Math.max(18,diameter/2/Math.sin(17.5*Math.PI/180)*1.12)};
}
export function decodeGlb(bytes:ArrayBuffer):Glb {
 const view=new DataView(bytes);
 if(bytes.byteLength<28||view.getUint32(0,true)!==0x46546c67||view.getUint32(4,true)!==2||view.getUint32(8,true)!==bytes.byteLength)throw Error('Invalid 3D geometry file');
 const jsonLength=view.getUint32(12,true),binaryOffset=20+jsonLength;
 if(view.getUint32(16,true)!==0x4e4f534a||binaryOffset+8>bytes.byteLength||view.getUint32(binaryOffset+4,true)!==0x004e4942)throw Error('Invalid 3D geometry chunks');
 const document=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,jsonLength))) as Document;
 if(document.buffers.length!==1||document.buffers[0].uri||document.images?.length||document.skins?.length||document.animations?.length||document.extensionsRequired?.length||document.accessors.some(a=>a.sparse))throw Error('Unsupported site geometry format');
 const length=view.getUint32(binaryOffset,true);
 if(binaryOffset+8+length>bytes.byteLength)throw Error('Incomplete 3D geometry');
 return {document,binary:new Uint8Array(bytes,binaryOffset+8,length)};
}
export function combineGlb(site:Glb,pavilion:Glb,position:Vec3,name='Selected pavilion at its sampled site position'):ArrayBuffer {
 const a=site.document,b=pavilion.document,binaryOffset=(site.binary.byteLength+3)&~3;
 const views=[...a.bufferViews,...b.bufferViews.map(v=>({...v,buffer:0,byteOffset:(v.byteOffset??0)+binaryOffset}))];
 const accessors=[...a.accessors,...b.accessors.map(v=>({...v,...(v.bufferView===undefined?{}:{bufferView:v.bufferView+a.bufferViews.length})}))];
 const meshes=[...a.meshes,...b.meshes.map(mesh=>({...mesh,primitives:mesh.primitives.map(p=>({...p,attributes:Object.fromEntries(Object.entries(p.attributes).map(([key,index])=>[key,index+a.accessors.length])),...(p.indices===undefined?{}:{indices:p.indices+a.accessors.length}),...(p.material===undefined?{}:{material:p.material+a.materials.length})}))}))];
 const nodes:Node[]=[...a.nodes,...b.nodes.map(n=>({...n,...(n.mesh===undefined?{}:{mesh:n.mesh+a.meshes.length}),...(n.children?{children:n.children.map(i=>i+a.nodes.length)}:{})}))];
 const selected=nodes.length;
 nodes.push({name,translation:position,children:b.scenes[b.scene??0].nodes.map(i=>i+a.nodes.length)});
 const document:Document={asset:{version:'2.0',generator:'SITE.3dm with selected APPROACH 1.gh pavilion'},scene:0,scenes:[{nodes:[...a.scenes[a.scene??0].nodes,selected]}],nodes,meshes,materials:[...a.materials,...b.materials],accessors,bufferViews:views,buffers:[{byteLength:binaryOffset+pavilion.binary.byteLength}]};
 const json=new TextEncoder().encode(JSON.stringify(document));
 const jsonLength=(json.byteLength+3)&~3,binaryLength=(document.buffers[0].byteLength+3)&~3;
 const result=new ArrayBuffer(28+jsonLength+binaryLength),header=new DataView(result),output=new Uint8Array(result);
 header.setUint32(0,0x46546c67,true);header.setUint32(4,2,true);header.setUint32(8,result.byteLength,true);
 header.setUint32(12,jsonLength,true);header.setUint32(16,0x4e4f534a,true);output.fill(32,20,20+jsonLength);output.set(json,20);
 header.setUint32(20+jsonLength,binaryLength,true);header.setUint32(24+jsonLength,0x004e4942,true);
 output.set(site.binary,28+jsonLength);output.set(pavilion.binary,28+jsonLength+binaryOffset);
 return result;
}
export function encodeGlb(glb:Glb):ArrayBuffer {
 const json=new TextEncoder().encode(JSON.stringify(glb.document));
 const jsonLength=(json.byteLength+3)&~3,binaryLength=(glb.binary.byteLength+3)&~3;
 const result=new ArrayBuffer(28+jsonLength+binaryLength),header=new DataView(result),output=new Uint8Array(result);
 header.setUint32(0,0x46546c67,true);header.setUint32(4,2,true);header.setUint32(8,result.byteLength,true);
 header.setUint32(12,jsonLength,true);header.setUint32(16,0x4e4f534a,true);output.fill(32,20,20+jsonLength);output.set(json,20);
 header.setUint32(20+jsonLength,binaryLength,true);header.setUint32(24+jsonLength,0x004e4942,true);output.set(glb.binary,28+jsonLength);
 return result;
}
export function selectAreaLayers(areas:Glb,visible:AreaVisibility):Glb {
 const materials=areas.document.materials.map(material=>{
  const value=material as {pbrMetallicRoughness:{baseColorFactor:number[];[key:string]:unknown};[key:string]:unknown};
  return {...value,alphaMode:'OPAQUE',pbrMetallicRoughness:{...value.pbrMetallicRoughness,baseColorFactor:[...value.pbrMetallicRoughness.baseColorFactor.slice(0,3),1]}};
 });
 return {...areas,document:{...areas.document,materials,scenes:areas.document.scenes.map(scene=>({...scene,nodes:scene.nodes.filter(i=>{
  const key=(areas.document.nodes[i].extras as {areaKey?:AreaKey}|undefined)?.areaKey;
  return key!==undefined&&visible[key];
 })}))}};
}
export async function fetchGlb(url:string,signal?:AbortSignal):Promise<Glb> {
 const response=await fetch(url,{signal});if(!response.ok)throw Error('3D geometry download failed');
 let bytes=await response.arrayBuffer();const magic=new Uint8Array(bytes,0,Math.min(bytes.byteLength,2));
 if(magic[0]===31&&magic[1]===139)bytes=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 return decodeGlb(bytes);
}
const shared=new Map<string,Promise<Glb>>();
export function loadSite(url:string):Promise<Glb> {
 let promise=shared.get(url);
 if(!promise){promise=fetchGlb(url).catch(error=>{shared.delete(url);throw error;});shared.set(url,promise);}
 return promise;
}
const saved=new Map<string,Promise<Glb>>();
export function loadIterationGlb(url:string):Promise<Glb> {
 let promise=saved.get(url);
 if(promise)saved.delete(url);else promise=fetchGlb(url).catch(error=>{saved.delete(url);throw error;});
 saved.set(url,promise);
 while(saved.size>6)saved.delete(saved.keys().next().value!);
 return promise;
}
