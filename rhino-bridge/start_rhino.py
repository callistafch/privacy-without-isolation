# -*- coding: utf-8 -*-
# Run using Rhino's _-RunPythonScript command. Never saves the source files.
import os,json,time,traceback,clr
import Rhino,scriptcontext as sc
clr.AddReference("Grasshopper")
import Grasshopper
import System
from System import Guid,Decimal
from System.Windows.Forms import Timer
from System.Drawing import Size
from System.Drawing.Imaging import ImageFormat
from System.IO import MemoryStream

BASE=os.path.dirname(os.path.abspath(__file__))
QUEUE=os.path.join(BASE,"runtime")
if not os.path.isdir(QUEUE):os.makedirs(QUEUE)
DEFINITION=r"D:\IBU ARSITEK 2026\SCRIPT\SCRIPT\APPROACH 1.gh"
SLIDERS={"samplePosition":"71b74aa0-9a67-43c1-bcc7-6f17ee345f5a","platformHeight":"79bf0856-fd30-4032-b85d-518e60445338","platformRadius":"4c81db1c-e519-4784-88f9-64a595bbe4cd","wallHeight":"b59ebab5-656a-43a6-8273-d6293fbf97c9"}
OUTPUTS={"playground":"4a47b8bc-fcf7-4934-9d0d-adbf7d8daf3c","restricted":"6b130eb9-1757-46fb-b9fa-b1abd63b9f2d","safe":"9f87b15a-db03-433a-87de-2dd7f06a1942"}
def atomic(path,data):
 tmp=path+".tmp"
 with open(tmp,"w") as f:json.dump(data,f)
 if os.path.exists(path):os.remove(path)
 os.rename(tmp,path)
def find_doc():
 for d in Grasshopper.Instances.DocumentServer:
  if all(d.FindObject(Guid(value),False) is not None for value in SLIDERS.values()):return d
 io=Grasshopper.Kernel.GH_DocumentIO()
 if not io.Open(DEFINITION):raise Exception("Could not open APPROACH 1.gh")
 d=io.Document
 Grasshopper.Instances.DocumentServer.AddDocument(d)
 if Grasshopper.Instances.ActiveCanvas is not None:Grasshopper.Instances.ActiveCanvas.Document=d
 return d
ghdoc=find_doc()
rhdoc=Rhino.RhinoDoc.ActiveDoc
if rhdoc is None or os.path.basename(rhdoc.Path).lower()!="site.3dm":raise Exception("Open SITE.3dm in Rhino before starting the bridge.")
def capture(view,width,height):
 image=view.CaptureToBitmap(Size(width,height))
 if image is None:raise Exception("Rhino viewport capture failed")
 stream=MemoryStream()
 try:
  image.Save(stream,ImageFormat.Png)
  return "data:image/png;base64,"+System.Convert.ToBase64String(stream.ToArray())
 finally:stream.Dispose();image.Dispose()
def get_number(obj):
 if obj is None:raise Exception("Missing result parameter")
 values=[x for x in obj.VolatileData.AllData(True) if x is not None]
 if len(values)!=1:raise Exception("Expected one calculated area from "+obj.NickName+", received "+str(len(values)))
 number=float(values[0].Value)
 if System.Double.IsNaN(number) or System.Double.IsInfinity(number) or number<0:raise Exception("Invalid area result")
 return number
def solve(job):
 p=job["parameters"]
 for key,guid in SLIDERS.items():
  slider=ghdoc.FindObject(Guid(guid),False)
  if key in ["platformHeight","platformRadius"]:
   slider.Slider.Type=Grasshopper.GUI.Base.GH_SliderAccuracy.Float
   slider.Slider.DecimalPlaces=1
  raw=p[key]*5 if key in ["platformHeight","platformRadius"] else p[key]
  slider.SetSliderValue(Decimal.Parse(str(raw),System.Globalization.CultureInfo.InvariantCulture))
  slider.ExpireSolution(False)
 ghdoc.Enabled=True
 ghdoc.NewSolution(False)
 for key,guid in SLIDERS.items():
  actual=get_number(ghdoc.FindObject(Guid(guid),False))
  if abs(actual-p[key])>0.000001:
   raise Exception("Slider precision mismatch for "+key+": requested "+str(p[key])+", evaluated "+str(actual))
 errors=[]
 for obj in ghdoc.Objects:
  try:
   for message in obj.RuntimeMessages(Grasshopper.Kernel.GH_RuntimeMessageLevel.Error):errors.append(obj.NickName+": "+str(message))
  except:pass
 if errors:raise Exception("Grasshopper errors: "+"; ".join(errors[:8]))
 areas={key:get_number(ghdoc.FindObject(Guid(guid),False)) for key,guid in OUTPUTS.items()}
 views=list(rhdoc.Views)
 perspective=next((v for v in views if v.ActiveViewport.Name.lower()=="perspective"),rhdoc.Views.ActiveView)
 top=next((v for v in views if v.ActiveViewport.Name.lower()=="top"),None)
 if top is None:raise Exception("Keep a Top viewport available in Rhino.")
 # Follow the actual sampled pavilion location, a point output of the List Item component.
 item=ghdoc.FindObject(Guid("0359c58c-c2ac-4278-adca-5121d31d8d34"),False)
 if item is None:raise Exception("Pavilion sample position component missing")
 points=list(item.Params.Output[0].VolatileData.AllData(True))
 if not points or not hasattr(points[0].Value,"X"):raise Exception("No pavilion location was calculated")
 point=points[0].Value
 model=None
 if os.path.exists(os.path.join(BASE,"runtime","export-models.flag")):
  import sys
  if BASE not in sys.path:sys.path.insert(0,BASE)
  from export_glb import export_pavilion
  model=export_pavilion(ghdoc,point,p,os.path.join(BASE,"..","public","datasets","approach1","models"))
 radius=p["platformRadius"]
 target=Rhino.Geometry.Point3d(point.X,point.Y,point.Z+p["platformHeight"]+1.8)
 inward=top.ActiveViewport.CameraTarget-target
 inward.Z=0
 if not inward.Unitize():inward=Rhino.Geometry.Vector3d(1,1,0);inward.Unitize()
 camera=target+inward*max(11,radius*4.5)+Rhino.Geometry.Vector3d(0,0,2)
 perspective.ActiveViewport.SetCameraLocations(target,camera)
 perspective.ActiveViewport.ChangeToPerspectiveProjection(True,35)
 rhdoc.Views.Redraw()
 pavilion=capture(perspective,1280,700)
 # Site framing comes from the model's Top view, preserving its authored orientation.
 rhdoc.Views.Redraw()
 site=capture(top,1280,400)
 return {"id":job["id"],"parameters":p,"areas":areas,"images":{"pavilion":pavilion,"site":site},"calculatedAt":time.time(),"source":"APPROACH 1.gh","model":model}
busy=False
def tick(sender,args):
 global busy
 if busy:return
 busy=True
 try:
  atomic(os.path.join(QUEUE,"heartbeat.json"),{"time":time.time(),"definition":ghdoc.FilePath,"message":"Rhino is ready"})
  requests=sorted([n for n in os.listdir(QUEUE) if n.endswith(".request.json")])
  for name in requests[:1]:
   path=os.path.join(QUEUE,name)
   with open(path) as f:job=json.load(f)
   response=os.path.join(QUEUE,job["id"]+".response.json")
   if not os.path.exists(response):
    try:result=solve(job)
    except Exception as e:result={"error":str(e),"details":traceback.format_exc()}
    atomic(response,result)
   os.rename(path,path+".done")
 finally:busy=False
previous=sc.sticky.get("privacy_website_bridge")
if previous:previous.Stop()
timer=Timer();timer.Interval=1000;timer.Tick+=tick
sc.sticky["privacy_website_bridge"]=timer
timer.Start()
tick(None,None)
# Start HTTP in the Rhino process so the user's browser can reach its loopback interface.
if not sc.sticky.get("privacy_website_http"):
 import sys,threading
 if BASE not in sys.path:sys.path.insert(0,BASE)
 import server
 http=server.create_server()
 worker=threading.Thread(target=http.serve_forever)
 worker.daemon=True
 worker.start()
 sc.sticky["privacy_website_http"]=http
print("Website Rhino bridge started. Keep Rhino and Grasshopper open. Stop with scriptcontext.sticky['privacy_website_bridge'].Stop().")

