import json,time,uuid,base64,io,gzip,itertools
from pathlib import Path
from PIL import Image

ROOT=Path(__file__).resolve().parents[1]
QUEUE=ROOT/'rhino-bridge/runtime'
DATA=ROOT/'public/datasets/approach1'
OUT=ROOT/'public/datasets/approach1/revised-index.json'
KEYS=['samplePosition','platformHeight','platformRadius','wallHeight']
DEFAULT=dict(samplePosition=9,platformHeight=2,platformRadius=2,wallHeight=.8)
AXES={'samplePosition':list(range(51)),'platformHeight':[round(1+i*.2,1) for i in range(11)],'platformRadius':[round(1+i*.2,1) for i in range(11)],'wallHeight':[round(.6+i*.1,1) for i in range(7)]}
cases={}
def identity(p):return '-'.join(format(p[k],'g').replace('.','_') for k in KEYS)
for key,values in AXES.items():
    for value in values:
        p={**DEFAULT,key:value}
        cases[identity(p)]=p
ordered=sorted(cases.values(),key=lambda p:(p!=DEFAULT,identity(p)))
manifest={'schemaVersion':1,'source':'APPROACH 1.gh','units':'meters','areaUnits':'m2','axes':AXES,'repositoryUrl':'https://github.com/callistafch/privacy-without-isolation/tree/main/public/datasets/approach1','iterations':[],'failed':[]}
for index,p in enumerate(ordered):
    try:
        job=str(uuid.uuid4());request=QUEUE/(job+'.request.json');response=QUEUE/(job+'.response.json')
        temp=request.with_suffix('.tmp');temp.write_text(json.dumps({'id':job,'parameters':p}));temp.replace(request)
        deadline=time.monotonic()+180
        while not response.exists() and time.monotonic()<deadline:time.sleep(.25)
        if not response.exists():raise RuntimeError('Rhino solve timed out')
        r=json.loads(response.read_text())
        if 'error' in r:raise RuntimeError(r['error'])
        if not r.get('model'):raise RuntimeError('3D geometry was not exported')
        images={};name=identity(p)
        for view in ['pavilion','site']:
            image=Image.open(io.BytesIO(base64.b64decode(r['images'][view].split(',',1)[1]))).convert('RGB')
            filename=name+'-'+view+'.jpg';image.save(DATA/filename,quality=88,optimize=True)
            images[view]='/datasets/approach1/'+filename
        model=ROOT/'public'/r['model'].lstrip('/')
        compressed=model.with_suffix('.glb.gz')
        compressed.write_bytes(gzip.compress(model.read_bytes(),compresslevel=9,mtime=0))
        manifest['iterations'].append({'id':name,'parameters':p,'areas':r['areas'],'images':images,'model':r['model']+'.gz','calculatedAt':r['calculatedAt'],'source':r['source']})
    except Exception as error:manifest['failed'].append({'parameters':p,'error':str(error)})
    temp=OUT.with_suffix('.tmp');temp.write_text(json.dumps(manifest,indent=2));temp.replace(OUT)
    print(json.dumps({'completed':index+1,'total':len(ordered),'valid':len(manifest['iterations']),'failed':len(manifest['failed'])}),flush=True)
job=str(uuid.uuid4());(QUEUE/(job+'.request.json')).write_text(json.dumps({'id':job,'parameters':DEFAULT}))
print('RECOMPUTE FINISHED',flush=True)

