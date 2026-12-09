import {readFile,stat} from 'node:fs/promises';
import path from 'node:path';
const base=path.resolve('public/datasets/approach1');
const data=JSON.parse(await readFile(path.join(base,'index.json'),'utf8'));
if(data.schemaVersion!==1||!data.iterations?.length)throw Error('No valid iterations');
const seen=new Set();
for(const row of data.iterations){
 if(seen.has(row.id))throw Error('Duplicate iteration');
 seen.add(row.id);
 for(const key of ['samplePosition','platformHeight','platformRadius','wallHeight'])if(!Number.isFinite(row.parameters[key]))throw Error('Invalid parameter');
 for(const key of ['playground','restricted','safe'])if(!Number.isFinite(row.areas[key])||row.areas[key]<0)throw Error('Invalid area');
 for(const key of ['pavilion','site']){
  const file=path.resolve('public','.'+row.images[key]);
  if(!file.startsWith(base+path.sep))throw Error('Invalid image path');
  if((await stat(file)).size<1000)throw Error('Empty viewport');
  const bytes=await readFile(file);
  if(bytes[0]!==255||bytes[1]!==216)throw Error('Invalid JPEG');
 }
}
console.log('Validated '+data.iterations.length+' iterations, each with four parameters, three areas, and two images.');
