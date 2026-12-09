import json,time,uuid,base64,io,itertools,hashlib,os
from pathlib import Path
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]
QUEUE=ROOT/"rhino-bridge/runtime"
DATA=ROOT/"public/datasets/approach1"
DATA.mkdir(parents=True,exist_ok=True)
AXES={"samplePosition":[0,9,50],"platformHeight":[1,2,3],"platformRadius":[1,2,3],"wallHeight":[.6,.8,1.6]}
KEYS=list(AXES)
manifest={"schemaVersion":1,"source":"APPROACH 1.gh","units":"meters","areaUnits":"m2","axes":AXES,"iterations":[],"failed":[]}
def key(p):return "-".join(str(p[k]).replace(".","_") for k in KEYS)
def save_manifest():
 temp=DATA/"index.tmp"
 temp.write_text(json.dumps(manifest,indent=2))
 temp.replace(DATA/"index.json")
# Reuse only prior exact, valid calculations with both viewport images.
cache={}
for response in sorted(QUEUE.glob("*.response.json"),key=lambda p:p.stat().st_mtime):
 try:
  r=json.loads(response.read_text())
  if "areas" in r and "images" in r:cache[key(r["parameters"])]=r
 except Exception:pass
cases=[dict(zip(KEYS,values)) for values in itertools.product(*AXES.values())]
default={"samplePosition":9,"platformHeight":2,"platformRadius":2,"wallHeight":.8}
cases.sort(key=lambda p:(p!=default,key(p)))
for index,p in enumerate(cases):
 try:
  identity=key(p)
  if identity in cache:r=cache[identity]
  else:
   job=str(uuid.uuid4());request=QUEUE/(job+".request.json");response=QUEUE/(job+".response.json")
   tmp=request.with_suffix(".tmp");tmp.write_text(json.dumps({"id":job,"parameters":p}));tmp.replace(request)
   deadline=time.monotonic()+180
   while not response.exists() and time.monotonic()<deadline:time.sleep(.25)
   if not response.exists():raise RuntimeError("Rhino solve timed out")
   r=json.loads(response.read_text())
  if "error" in r:raise RuntimeError(r["error"])
  if r["parameters"]!=p:raise RuntimeError("Parameter mismatch")
  images={}
  for view in ["pavilion","site"]:
   raw=base64.b64decode(r["images"][view].split(",",1)[1])
   image=Image.open(io.BytesIO(raw)).convert("RGB")
   filename=identity+"-"+view+".jpg"
   image.save(DATA/filename,quality=88,optimize=True)
   images[view]="/datasets/approach1/"+filename
  manifest["iterations"].append({"id":identity,"parameters":p,"areas":r["areas"],"images":images,"calculatedAt":r["calculatedAt"],"source":r["source"]})
 except Exception as error:
  manifest["failed"].append({"parameters":p,"error":str(error)})
 save_manifest()
 print(json.dumps({"completed":index+1,"total":len(cases),"valid":len(manifest["iterations"]),"failed":len(manifest["failed"]),"last":p}),flush=True)
# Restore the author's defaults in memory after exporting.
job=str(uuid.uuid4());tmp=QUEUE/(job+".tmp");tmp.write_text(json.dumps({"id":job,"parameters":default}));tmp.replace(QUEUE/(job+".request.json"))
print("DATASET EXPORT FINISHED",flush=True)

