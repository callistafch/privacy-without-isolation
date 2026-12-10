import {readFile,stat} from 'node:fs/promises';
import path from 'node:path';
import {gunzipSync} from 'node:zlib';
const base=path.resolve('public/datasets/approach1');
const data=JSON.parse(await readFile(path.join(base,'index.json'),'utf8'));
if(data.schemaVersion!==1||!data.iterations?.length)throw Error('No valid iterations');
const seen=new Set();
const metadataOnly=process.argv.includes('--metadata-only');
for(const row of data.iterations){
 if(seen.has(row.id))throw Error('Duplicate iteration');
 seen.add(row.id);
 for(const key of ['samplePosition','platformHeight','platformRadius','wallHeight'])if(!Number.isFinite(row.parameters[key]))throw Error('Invalid parameter');
 for(const [key,min,max,step] of [['samplePosition',0,48,1],['platformHeight',1,3,.5],['platformRadius',1,3,.5],['wallHeight',.8,1.2,.2]]){
  const value=row.parameters[key];
  if(value<min||value>max||Math.abs((value-min)/step-Math.round((value-min)/step))>1e-6)throw Error('Parameter outside requested range or step: '+key);
 }
 if(![0,2,3,6,9,12,19,22,42,48].includes(row.parameters.samplePosition))throw Error('Unrequested sample position');
 for(const key of ['playground','restricted','safe'])if(!Number.isFinite(row.areas[key])||row.areas[key]<0)throw Error('Invalid area');
 if(!row.model||!row.model.startsWith('/datasets/approach1/models/')||!row.model.endsWith('.glb.gz'))throw Error('Missing rotatable pavilion geometry');
 if(!row.areaModel?.startsWith('/datasets/approach1/areas/')||!row.areaModel.endsWith('.glb.gz'))throw Error('Missing calculated area geometry');
 if(metadataOnly)continue;
 if('pavilion' in row.images)throw Error('Perspective screenshots must not be in the dataset');
 for(const key of ['site']){
  const file=path.resolve('public','.'+row.images[key]);
  if(!file.startsWith(base+path.sep))throw Error('Invalid image path');
  if((await stat(file)).size<1000)throw Error('Empty viewport');
  const bytes=await readFile(file);
  if(bytes[0]!==255||bytes[1]!==216)throw Error('Invalid JPEG');
 }
 if(!row.model)throw Error('Missing rotatable pavilion geometry');
 const modelFile=path.resolve('public','.'+row.model);
 if(!modelFile.startsWith(path.join(base,'models')+path.sep))throw Error('Invalid model path');
 const model=gunzipSync(await readFile(modelFile));
 if(model.toString('ascii',0,4)!=='glTF'||model.readUInt32LE(4)!==2||model.readUInt32LE(8)!==model.length)throw Error('Invalid GLB model');
 const scene=JSON.parse(model.toString('utf8',20,20+model.readUInt32LE(12)));
 if(!scene.meshes?.[0]?.primitives?.length)throw Error('Empty pavilion geometry');
 const region=gunzipSync(await readFile(path.resolve('public','.'+row.areaModel)));
 if(region.toString('ascii',0,4)!=='glTF'||region.readUInt32LE(8)!==region.length)throw Error('Invalid result-area geometry');
 const areas=JSON.parse(region.toString('utf8',20,20+region.readUInt32LE(12)));
 if(areas.asset.extras?.iterationId!==row.id||areas.nodes.length!==3)throw Error('Area geometry is for the wrong iteration');
 for(const key of ['playground','restricted','safe']){
  const audit=areas.asset.extras.geometry[key];
  if(!audit||Math.abs(audit.exactArea-row.areas[key])>Math.max(.00001,row.areas[key]*1e-8)||Math.abs(audit.meshArea-row.areas[key])>Math.max(.005,row.areas[key]*.0005))throw Error('Area geometry differs from saved calculation');
  if(!areas.nodes.some(n=>n.extras?.areaKey===key))throw Error('Missing calculated area layer');
 }
}
console.log('Validated '+data.iterations.length+' iterations'+(metadataOnly?' (metadata)':': exact ranges, areas, images, and actual 3D geometry')+'.');

if(data.complete){
 const samples=[0,2,3,6,9,12,19,22,42,48],sizes=[1,1.5,2,2.5,3],walls=[.8,1,1.2];
 const all=[...data.iterations,...(data.failed??[])];
 const keys=new Set(all.map(row=>JSON.stringify([row.parameters.samplePosition,row.parameters.platformHeight,row.parameters.platformRadius,row.parameters.wallHeight])));
 if(all.length!==750||keys.size!==750||data.totalCombinations!==750)throw Error('Incomplete 750-combination coverage');
 for(const sample of samples)for(const height of sizes)for(const radius of sizes)for(const wall of walls){if(!keys.has(JSON.stringify([sample,height,radius,wall])))throw Error('Missing requested combination');}
 for(const row of data.failed??[])if(!row.error)throw Error('Missing Grasshopper error explanation');
 console.log('Verified all 750 requested combinations are accounted for.');
}

if(!data.surroundings?.model||!data.axes.samplePosition.every(i=>data.surroundings.samplePositions[i]?.length===3&&data.surroundings.samplePositions[i].every(Number.isFinite)))throw Error('Missing site coordinate mapping');
if(!metadataOnly){
 const site=gunzipSync(await readFile(path.resolve('public','.'+data.surroundings.model)));
 if(site.toString('ascii',0,4)!=='glTF'||site.readUInt32LE(8)!==site.length)throw Error('Invalid shared surroundings geometry');
 const scene=JSON.parse(site.toString('utf8',20,20+site.readUInt32LE(12)));
 if(!scene.meshes?.[0]?.primitives?.length)throw Error('Empty surroundings geometry');
 console.log('Verified shared 3D surroundings and all ten sample coordinates; no perspective screenshots.');
}
