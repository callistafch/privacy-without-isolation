import fs from 'node:fs';
import zlib from 'node:zlib';
import assert from 'node:assert/strict';
const root=new URL('../public/datasets/approach2/',import.meta.url);
const d=JSON.parse(fs.readFileSync(new URL('index.json',root),'utf8'));
assert.equal(d.totalCombinations,60);assert.equal(d.complete,true);assert.equal(d.iterations.length,60);assert.equal(d.failed.length,0);
assert.equal(d.playgroundPreviewsComplete,true);
const seen=new Set();
for(const row of d.iterations){
 const p=row.parameters;
 assert([1,2,3].includes(p.capacity));assert([1.8,2,2.2,2.4].includes(p.radius));assert([5,10,15,20,25].includes(p.screenDegree));
 const key=[p.capacity,p.radius,p.screenDegree].join('|');assert(!seen.has(key));seen.add(key);
 assert(Number.isFinite(row.feasiblePlaygroundArea)&&row.feasiblePlaygroundArea>=0);
 assert.equal(row.feasiblePlaygroundArea,row.rawAreaValues.reduce((a,b)=>a+b,0));
 if(row.areaWasNull)assert.equal(row.feasiblePlaygroundArea,0);
 assert.equal(row.areaGeometry.empty,row.feasiblePlaygroundArea===0);
 assert(Math.abs(row.areaGeometry.exactArea-row.feasiblePlaygroundArea)<1e-6);
 if(row.feasiblePlaygroundArea===0)assert.equal(row.areaModel,null);
 else assert(row.areaModel?.startsWith('/datasets/approach2/areas/'));
 assert.equal(row.position.length,3);assert(row.position.every(Number.isFinite));
 assert(row.model.startsWith('/datasets/approach2/models/')&&row.model.endsWith('.glb.gz'));
 if(!process.argv.includes('--metadata-only')){
  const b=zlib.gunzipSync(fs.readFileSync(new URL('../public'+row.model,import.meta.url)));
  assert.equal(b.readUInt32LE(0),0x46546c67);assert.equal(b.readUInt32LE(8),b.length);
  const n=b.readUInt32LE(12),g=JSON.parse(b.subarray(20,20+n));assert(g.meshes.length>0);
  for(const a of g.accessors)assert(a.count>0);
  for(const v of g.bufferViews)assert(v.byteOffset+v.byteLength<=g.buffers[0].byteLength);
  if(row.areaModel){
   const area=zlib.gunzipSync(fs.readFileSync(new URL('../public'+row.areaModel,import.meta.url)));
   assert.equal(area.readUInt32LE(0),0x46546c67);assert.equal(area.readUInt32LE(8),area.length);
   const size=area.readUInt32LE(12),geo=JSON.parse(area.subarray(20,20+size)),raw=area.subarray(28+size);
   assert.equal(geo.nodes[0].extras.areaKey,'playground');
   const primitive=geo.meshes[0].primitives[0],positions=geo.accessors[primitive.attributes.POSITION],indices=geo.accessors[primitive.indices];
   const positionOffset=geo.bufferViews[positions.bufferView].byteOffset,indexOffset=geo.bufferViews[indices.bufferView].byteOffset;
   const point=i=>[0,1,2].map(axis=>raw.readFloatLE(positionOffset+i*12+axis*4));let measured=0;
   for(let i=0;i<indices.count;i+=3){
    const [a,b,c]=[0,1,2].map(j=>point(raw.readUInt32LE(indexOffset+(i+j)*4)));
    const u=b.map((v,j)=>v-a[j]),v=c.map((value,j)=>value-a[j]);
    measured+=Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])/2;
   }
   assert(Math.abs(measured-row.feasiblePlaygroundArea)<Math.max(.005,row.feasiblePlaygroundArea*.0005));
  }
 }
}
console.log('Approach 2: all 60 exact combinations, areas, placements'+(process.argv.includes('--metadata-only')?'':' and 3D models')+' verified.');
