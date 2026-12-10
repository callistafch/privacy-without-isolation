# -*- coding: utf-8 -*-
# Resumable area-only export. Run inside Rhino; never saves the source document.
import Rhino,scriptcontext as sc,rhinoscriptsyntax as rs,clr,os,json,time,struct,traceback
clr.AddReference('Grasshopper')
import Grasshopper,System
from System import Guid,Decimal
from System.Windows.Forms import Timer

BASE=os.path.dirname(os.path.abspath(__file__))
PROJECT=os.path.abspath(os.path.join(BASE,'..'))
WORK=os.path.abspath(os.path.join(PROJECT,'..','..','work','areas'))
MODELS=os.path.join(PROJECT,'public','datasets','approach1','areas')
if not os.path.isdir(MODELS):os.makedirs(MODELS)
if not os.path.isdir(WORK):os.makedirs(WORK)
SLIDERS={'samplePosition':'71b74aa0-9a67-43c1-bcc7-6f17ee345f5a','platformHeight':'79bf0856-fd30-4032-b85d-518e60445338','platformRadius':'4c81db1c-e519-4784-88f9-64a595bbe4cd','wallHeight':'b59ebab5-656a-43a6-8273-d6293fbf97c9'}
REGIONS=[('playground','9735ed2a-2eb8-4dff-81c8-aba5e8e75ca9',[195,199,140]),('restricted','321aa007-cb0a-4971-a1fc-e69287ec8485',[198,158,115]),('safe','d641069b-ce2a-4105-946e-257a2a6f2daf',[124,184,149])]
OUTPUTS={'playground':'4a47b8bc-fcf7-4934-9d0d-adbf7d8daf3c','restricted':'6b130eb9-1757-46fb-b9fa-b1abd63b9f2d','safe':'9f87b15a-db03-433a-87de-2dd7f06a1942'}
doc=Grasshopper.Instances.ActiveCanvas.Document
with open(os.path.join(PROJECT,'public','datasets','approach1','index.json')) as f:manifest=json.load(f)
rows=sorted(manifest['iterations'],key=lambda r:0 if r['id']=='9-2-2-0_8' else 1)

def atomic(path,data):
 temp=path+'.tmp'
 with open(temp,'w') as f:json.dump(data,f)
 for attempt in range(100):
  try:
   if System.IO.File.Exists(path):System.IO.File.Replace(temp,path,None)
   else:System.IO.File.Move(temp,path)
   return
  except:
   if attempt==99:raise
   time.sleep(.05)

def number(obj):
 values=[v for v in obj.VolatileData.AllData(True) if v is not None]
 if len(values)!=1:raise Exception('Expected one evaluated numeric output')
 return float(values[0].Value)

def solve(row,tolerance=.001):
 begin=time.time();p=row['parameters']
 for key,identity in SLIDERS.items():
  slider=doc.FindObject(Guid(identity),False)
  if key in ['platformHeight','platformRadius']:
   if slider.Slider.Type!=Grasshopper.GUI.Base.GH_SliderAccuracy.Float:slider.Slider.Type=Grasshopper.GUI.Base.GH_SliderAccuracy.Float
   if slider.Slider.DecimalPlaces!=1:slider.Slider.DecimalPlaces=1
  raw=p[key]*5 if key in ['platformHeight','platformRadius'] else p[key]
  if abs(number(slider)-p[key])>1e-7:
   slider.SetSliderValue(Decimal.Parse(str(raw),System.Globalization.CultureInfo.InvariantCulture));slider.ExpireSolution(False)
 doc.Enabled=True;doc.NewSolution(False)
 for key,identity in SLIDERS.items():
  if abs(number(doc.FindObject(Guid(identity),False))-p[key])>1e-6:raise Exception('Parameter precision mismatch: '+key)
 for key,identity in OUTPUTS.items():
  actual=number(doc.FindObject(Guid(identity),False))
  if abs(actual-row['areas'][key])>max(.00001,row['areas'][key]*1e-8):raise Exception('Saved area mismatch: '+key)
 point=manifest['surroundings']['samplePositions'][str(p['samplePosition'])]
 origin=manifest['surroundings']['origin']
 world=[point[0]+origin[0],origin[1]-point[2],point[1]+origin[2]]
 binary=bytearray();views=[];accessors=[];materials=[];meshes=[];nodes=[];audit={}
 def buffer(values,code,target,component,kind,count,limits=False):
  offset=len(binary);binary.extend(struct.pack('<'+code*len(values),*values));views.append({'buffer':0,'byteOffset':offset,'byteLength':len(binary)-offset,'target':target})
  entry={'bufferView':len(views)-1,'componentType':component,'count':count,'type':kind}
  if limits:entry.update({'min':[min(values[i::3]) for i in range(3)],'max':[max(values[i::3]) for i in range(3)]})
  accessors.append(entry);return len(accessors)-1
 for layer,(key,identity,rgb) in enumerate(REGIONS):
  component=doc.FindObject(Guid(identity),False);mesh=Rhino.Geometry.Mesh();exact=0.0;count=0
  parameters=Rhino.Geometry.MeshingParameters.FastRenderMesh
  parameters.Tolerance=tolerance;parameters.MinimumEdgeLength=.00001;parameters.MaximumEdgeLength=2;parameters.RefineGrid=False;parameters.SimplePlanes=True
  for goo in component.Params.Input[0].VolatileData.AllData(True):
   if goo is None:continue
   geometry=goo.Value if hasattr(goo,'Value') else goo.ScriptVariable()
   mass=Rhino.Geometry.AreaMassProperties.Compute(geometry)
   if mass is None:raise Exception('Cannot measure area geometry: '+key)
   exact+=float(mass.Area);mass.Dispose();count+=1
   if isinstance(geometry,Rhino.Geometry.Curve):breps=Rhino.Geometry.Brep.CreatePlanarBreps([geometry],.000001)
   elif isinstance(geometry,Rhino.Geometry.Brep):breps=[geometry]
   elif isinstance(geometry,Rhino.Geometry.Mesh):mesh.Append(geometry);continue
   else:raise Exception('Unsupported area geometry: '+str(geometry.GetType()))
   if not breps:raise Exception('No planar region could be created: '+key)
   for brep in breps:
    pieces=Rhino.Geometry.Mesh.CreateFromBrep(brep,parameters)
    for piece in pieces or []:mesh.Append(piece)
  expected=row['areas'][key]
  if abs(exact-expected)>max(.00001,expected*1e-8):raise Exception('Area geometry differs from result: '+key)
  mesh.Faces.ConvertQuadsToTriangles();mesh.Compact()
  if not mesh.Vertices.Count or not mesh.Faces.Count:raise Exception('Area mesh is empty: '+key)
  mass=Rhino.Geometry.AreaMassProperties.Compute(mesh);triangulated=float(mass.Area);mass.Dispose()
  if abs(triangulated-expected)>max(.005,expected*.0005):raise Exception('Area triangulation tolerance exceeded: '+key+' '+str(triangulated)+' vs '+str(expected))
  positions=[];normals=[];indices=[]
  for v in mesh.Vertices:
   positions.extend([float(v.X-world[0]),float(v.Z-world[2]+.035+layer*.01),float(-(v.Y-world[1]))]);normals.extend([0.0,1.0,0.0])
  for face in mesh.Faces:indices.extend([int(face.A),int(face.B),int(face.C)])
  position=buffer(positions,'f',34962,5126,'VEC3',len(positions)//3,True);normal=buffer(normals,'f',34962,5126,'VEC3',len(normals)//3);index=buffer(indices,'I',34963,5125,'SCALAR',len(indices))
  color=[(v/255.0)**2.2 for v in rgb]
  materials.append({'name':key,'doubleSided':True,'alphaMode':'BLEND','emissiveFactor':[v*.2 for v in color],'pbrMetallicRoughness':{'baseColorFactor':color+[.78],'roughnessFactor':1,'metallicFactor':0}})
  meshes.append({'name':key,'primitives':[{'attributes':{'POSITION':position,'NORMAL':normal},'indices':index,'material':layer}]});nodes.append({'name':key,'mesh':layer,'extras':{'areaKey':key}})
  audit[key]={'exactArea':exact,'meshArea':triangulated,'curves':count,'vertices':int(mesh.Vertices.Count),'triangles':int(mesh.Faces.Count)}
 gltf={'asset':{'version':'2.0','generator':'Actual APPROACH 1.gh result area geometry'},'scene':0,'scenes':[{'nodes':[0,1,2]}],'nodes':nodes,'meshes':meshes,'materials':materials,'buffers':[{'byteLength':len(binary)}],'bufferViews':views,'accessors':accessors}
 encoded=json.dumps(gltf,separators=(',',':')).encode('utf-8');encoded+=b' '*((4-len(encoded)%4)%4);raw=bytes(binary);raw+=b'\x00'*((4-len(raw)%4)%4)
 path=os.path.join(MODELS,row['id']+'.glb')
 with open(path+'.tmp','wb') as f:
  f.write(struct.pack('<III',0x46546c67,2,28+len(encoded)+len(raw)));f.write(struct.pack('<II',len(encoded),0x4e4f534a));f.write(encoded);f.write(struct.pack('<II',len(raw),0x004e4942));f.write(raw)
 if os.path.exists(path):os.remove(path)
 os.rename(path+'.tmp',path)
 return {'id':row['id'],'status':'ready','areas':row['areas'],'geometry':audit,'seconds':time.time()-begin,'model':'/datasets/approach1/areas/'+row['id']+'.glb','parameters':p}

previous=sc.sticky.get('privacy_area_export')
if previous:previous.Stop()
bridge=sc.sticky.get('privacy_website_bridge');bridge_was_running=bool(bridge and bridge.Enabled)
if bridge:bridge.Stop()
preview=doc.PreviewMode;doc.PreviewMode=Grasshopper.Kernel.GH_PreviewMode.Disabled
redraw=rs.EnableRedraw(False)
state={'busy':False,'completed':0,'valid':0,'failed':0,'cursor':0,'started':time.time(),'batch':0}
for row in rows:
 path=os.path.join(WORK,row['id']+'.json')
 if os.path.exists(path):
  with open(path) as f:record=json.load(f)
  if record.get('status')=='ready' and (os.path.exists(os.path.join(MODELS,row['id']+'.glb')) or os.path.exists(os.path.join(MODELS,row['id']+'.glb.gz'))):state['completed']+=1;state['valid']+=1
limit_path=os.path.join(WORK,'limit.txt')
limit=int(open(limit_path).read()) if os.path.exists(limit_path) else 0
def progress():
 atomic(os.path.join(WORK,'progress.json'),{'total':len(rows),'completed':state['completed'],'valid':state['valid'],'failed':state['failed'],'lastUpdated':time.time(),'elapsed':time.time()-state['started'],'running':timer.Enabled})
def stop():
 timer.Stop();doc.PreviewMode=preview;rs.EnableRedraw(redraw)
 if bridge_was_running:bridge.Start()
 Rhino.RhinoDoc.ActiveDoc.Views.Redraw();progress()
def tick(sender,args):
 if state['busy']:return
 state['busy']=True
 try:
  if os.path.exists(os.path.join(WORK,'stop.flag')) or (limit and state['batch']>=limit):stop();return
  while state['cursor']<len(rows):
   row=rows[state['cursor']];state['cursor']+=1;path=os.path.join(WORK,row['id']+'.json')
   if os.path.exists(path):
    with open(path) as f:saved=json.load(f)
    if saved.get('status')=='ready' and (os.path.exists(os.path.join(MODELS,row['id']+'.glb')) or os.path.exists(os.path.join(MODELS,row['id']+'.glb.gz'))):continue
   try:
    try:record=solve(row)
    except Exception as first:
     if 'triangulation tolerance' not in str(first):raise
     record=solve(row,.0001)
    state['valid']+=1
   except Exception as error:record={'id':row['id'],'status':'failed','error':str(error),'details':traceback.format_exc()};state['failed']+=1
   atomic(path,record);state['completed']+=1;state['batch']+=1;progress();break
  if state['cursor']>=len(rows):stop()
 finally:state['busy']=False
timer=Timer();timer.Interval=250;timer.Tick+=tick;sc.sticky['privacy_area_export']=timer;timer.Start();progress()
print('Area-only export started. Saved models and calculations are reused; no screenshots are captured.')
