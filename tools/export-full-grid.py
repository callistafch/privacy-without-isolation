"""Resumable exact Grasshopper export. Requires the Rhino authoring bridge.

python tools/export-full-grid.py --plan
python tools/export-full-grid.py --output D:/pavilion-full-dataset
Stop with Ctrl+C; rerun the same command to resume. Never overwrites source .3dm/.gh files.
"""
import argparse, base64, gzip, io, itertools, json, math, shutil, sqlite3, time, uuid
from pathlib import Path
from PIL import Image

ROOT=Path(__file__).resolve().parents[1]
QUEUE=ROOT/'rhino-bridge/runtime'
AXES={'samplePosition':[0,2,3,6,9,12,19,22,42,48], 'platformHeight':[1,1.5,2,2.5,3], 'platformRadius':[1,1.5,2,2.5,3], 'wallHeight':[.8,1,1.2]}
KEYS=list(AXES)

def write_json(path,value):
    temp=path.with_suffix(path.suffix+'.tmp')
    temp.write_text(json.dumps(value,indent=2),encoding='utf-8')
    for attempt in range(100):
        try:
            temp.replace(path)
            break
        except PermissionError:
            if attempt==99:raise
            time.sleep(.05)

def read_json(path):
    for attempt in range(100):
        try:return json.loads(path.read_text(encoding="utf-8"))
        except (FileNotFoundError,PermissionError,json.JSONDecodeError):
            if attempt==99:raise
            time.sleep(.05)

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--plan',action='store_true')
    parser.add_argument('--output',type=Path)
    parser.add_argument('--limit',type=int,help='Optional bounded batch; rerun to continue the remaining grid.')
    args=parser.parse_args()
    total=math.prod(len(values) for values in AXES.values())
    if args.plan:
        print(json.dumps({'total':total,'axes':AXES,'estimated_media_GB':round(total*.00087,2),'mode':'exact Grasshopper solves; missing outputs recorded as invalid'},indent=2));return
    if not args.output:parser.error('--output is required for the large export')
    output=args.output.resolve()
    output.mkdir(parents=True,exist_ok=True)
    (output/'media').mkdir(exist_ok=True)
    (output/'samples').mkdir(exist_ok=True)
    database=sqlite3.connect(output/'checkpoint.sqlite')
    database.execute('CREATE TABLE IF NOT EXISTS iterations (id TEXT PRIMARY KEY, sample INTEGER, parameters TEXT NOT NULL, status TEXT NOT NULL, job TEXT, result TEXT)')
    database.execute('PRAGMA journal_mode=WAL')
    count=0
    started=time.monotonic()
    def progress():
        statuses=dict(database.execute('SELECT status,count(*) FROM iterations GROUP BY status'))
        write_json(output/'progress.json',{'total':total,'completed':statuses.get('ready',0)+statuses.get('invalid',0),'valid':statuses.get('ready',0),'invalid':statuses.get('invalid',0),'pending':statuses.get('pending',0),'lastUpdated':time.time(),'axes':AXES})
    def sample_manifest(sample):
        rows=[json.loads(row[0]) for row in database.execute('SELECT result FROM iterations WHERE sample=? AND status IN (\'ready\',\'invalid\') ORDER BY id',(sample,))]
        write_json(output/'samples'/('%02d.json'%sample),{'samplePosition':sample,'iterations':rows})
    try:
        for values in itertools.product(*AXES.values()):
            parameters=dict(zip(KEYS,values))
            identity='-'.join(format(parameters[key],'g').replace('.','_') for key in KEYS)
            saved=database.execute('SELECT status,job FROM iterations WHERE id=?',(identity,)).fetchone()
            if saved and saved[0] in ('ready','invalid'):continue
            if args.limit is not None and count>=args.limit:break
            heartbeat=read_json(QUEUE/'heartbeat.json')
            if time.time()-heartbeat.get('time',0)>20:raise RuntimeError('Rhino bridge is offline. Open SITE.3dm and run start_rhino.py, then resume.')
            job=saved[1] if saved else str(uuid.uuid4())
            request=QUEUE/(job+'.request.json')
            response=QUEUE/(job+'.response.json')
            database.execute('INSERT OR REPLACE INTO iterations VALUES (?,?,?,?,?,?)',(identity,parameters['samplePosition'],json.dumps(parameters),'pending',job,None));database.commit()
            if not response.exists() and not request.exists():write_json(request,{'id':job,'parameters':parameters})
            deadline=time.monotonic()+300
            while not response.exists() and time.monotonic()<deadline:time.sleep(.5)
            if not response.exists():raise RuntimeError('Rhino timed out; the pending job is checkpointed. Check Rhino, then resume.')
            result=read_json(response)
            if result.get('error'):
                record={'id':identity,'parameters':parameters,'status':'invalid','error':result['error']}
            else:
                if result.get('parameters')!=parameters:raise RuntimeError('Returned parameter mismatch')
                if not result.get('model'):raise RuntimeError('3D export is disabled; enable the authoring export-models flag before resuming')
                if not all(math.isfinite(result['areas'][key]) and result['areas'][key]>=0 for key in ['playground','restricted','safe']):raise RuntimeError('Invalid numeric area output')
                folder=output/'media'/identity
                folder.mkdir(exist_ok=True)
                for view in ['pavilion','site']:
                    raw=base64.b64decode(result['images'][view].split(',',1)[1])
                    Image.open(io.BytesIO(raw)).convert('RGB').save(folder/(view+'.jpg'),quality=88,optimize=True)
                raw_model=ROOT/'public'/result['model'].lstrip('/')
                (folder/'pavilion.glb.gz').write_bytes(gzip.compress(raw_model.read_bytes(),compresslevel=9,mtime=0))
                record={'id':identity,'parameters':parameters,'status':'ready','areas':result['areas'],'images':{'pavilion':'media/'+identity+'/pavilion.jpg','site':'media/'+identity+'/site.jpg'},'model':'media/'+identity+'/pavilion.glb.gz','calculatedAt':result['calculatedAt'],'source':'APPROACH 1.gh'}
                if raw_model.resolve().is_relative_to((ROOT/'public/datasets/approach1/models').resolve()):raw_model.unlink(missing_ok=True)
            database.execute('UPDATE iterations SET status=?,result=? WHERE id=?',(record['status'],json.dumps(record),identity));database.commit()
            sample_manifest(parameters['samplePosition'])
            progress()
            # Remove only this exporter's completed temporary response; checkpoints and final media remain.
            for temporary in [response,Path(str(request)+'.done')]:
                if temporary.resolve().is_relative_to(QUEUE.resolve()):temporary.unlink(missing_ok=True)
            count+=1
            print(json.dumps({'id':identity,'status':record['status'],'batch_completed':count,'elapsed_seconds':round(time.monotonic()-started)}),flush=True)
        write_json(output/'index.json',{'schemaVersion':2,'totalCombinations':total,'axes':AXES,'samples':['samples/%02d.json'%sample for sample in AXES['samplePosition']],'progress':'progress.json'})
        progress()
    finally:
        progress();database.close()

if __name__=='__main__':main()
