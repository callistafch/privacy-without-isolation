"""Local-only bridge: the web UI submits validated parameters; Rhino solves on its UI thread."""
import json, time, uuid, threading, math
import os
try:
 from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
except ImportError:
 from BaseHTTPServer import HTTPServer, BaseHTTPRequestHandler
 from SocketServer import ThreadingMixIn
 class ThreadingHTTPServer(ThreadingMixIn,HTTPServer):
  daemon_threads=True
BASE=os.path.dirname(os.path.abspath(__file__))
QUEUE=os.path.join(BASE,"runtime")
if not os.path.isdir(QUEUE):os.makedirs(QUEUE)
def read_json(path):
 with open(path,"r") as f:return json.load(f)
clock=getattr(time,"monotonic",time.time)
LOCK = threading.Lock()
ORIGINS = {"https://privacy-without-isolation-study.vercel.app", "https://privacy-without-isolation-study-callista-fritzie.vercel.app", "http://localhost:5173", "http://127.0.0.1:5173"}
RANGES = {"samplePosition":(0,50,1), "platformHeight":(1,3,.2), "platformRadius":(1,3,.2), "wallHeight":(.6,1.2,.1)}
class Handler(BaseHTTPRequestHandler):
 def allowed(self):
  origin=self.headers.get("Origin")
  return origin is None or origin in ORIGINS
 def send_headers(self,status=200):
  self.send_response(status)
  origin=self.headers.get("Origin")
  if origin in ORIGINS:self.send_header("Access-Control-Allow-Origin",origin)
  self.send_header("Vary","Origin")
  self.send_header("Access-Control-Allow-Methods","GET, POST, OPTIONS")
  self.send_header("Access-Control-Allow-Headers","Content-Type")
  self.send_header("Access-Control-Allow-Private-Network","true")
  self.send_header("Content-Type","application/json")
  self.send_header("Cache-Control","no-store")
  self.end_headers()
 def reply(self,data,status=200):
  self.send_headers(status);self.wfile.write(json.dumps(data).encode())
 def do_OPTIONS(self):
  self.send_headers(204 if self.allowed() else 403)
 def do_GET(self):
  if not self.allowed():return self.reply({"error":"Origin not allowed"},403)
  if self.path!="/health":return self.reply({"error":"Not found"},404)
  try:
   heartbeat=read_json(os.path.join(QUEUE,"heartbeat.json"))
   ready=time.time()-heartbeat.get("time",0)<12
   return self.reply({"ready":ready,"message":heartbeat.get("message"),"definition":heartbeat.get("definition")})
  except Exception:return self.reply({"ready":False,"message":"Run start_rhino.py in Rhino with SITE.3dm open."})
 def do_POST(self):
  if not self.allowed():return self.reply({"error":"Origin not allowed"},403)
  if self.path!="/solve":return self.reply({"error":"Not found"},404)
  if self.headers.get("Content-Type","").split(";")[0]!="application/json":return self.reply({"error":"JSON required"},415)
  try:
   length=int(self.headers.get("Content-Length","0"))
   if length>4096:raise ValueError("Request too large")
   params=json.loads(self.rfile.read(length))
   if set(params)!=set(RANGES):raise ValueError("Exactly four parameters required")
   for key,(low,high,step) in RANGES.items():
    value=params[key]
    if isinstance(value,bool) or not isinstance(value,(int,float)) or (math.isnan(value) or math.isinf(value)) or not low<=value<=high:raise ValueError("Invalid "+key)
    if abs((value-low)/step-round((value-low)/step))>1e-6:raise ValueError("Invalid step for "+key)
  except Exception as e:return self.reply({"error":str(e)},400)
  try:
   heartbeat=read_json(os.path.join(QUEUE,"heartbeat.json"))
   if time.time()-heartbeat.get("time",0)>12:raise ValueError()
  except Exception:return self.reply({"error":"Rhino bridge is not ready. Run start_rhino.py in Rhino."},503)
  if not LOCK.acquire(False):return self.reply({"error":"Rhino is calculating another iteration. Try again shortly."},409)
  try:
   job=str(uuid.uuid4());request=os.path.join(QUEUE,job+".request.json");response=os.path.join(QUEUE,job+".response.json")
   tmp=request+".tmp"
   with open(tmp,"w") as f:json.dump({"id":job,"parameters":params},f)
   os.rename(tmp,request)
   deadline=clock()+180
   while clock()<deadline:
    if os.path.exists(response):
     data=read_json(response)
     return self.reply(data,500 if "error" in data else 200)
    time.sleep(.2)
   return self.reply({"error":"Rhino did not finish within 180 seconds. Check the Grasshopper document and bridge."},504)
  finally:LOCK.release()
 def log_message(self,*args):pass
def create_server():
 return ThreadingHTTPServer(("127.0.0.1",8765),Handler)
if __name__=="__main__":
 print("Rhino bridge listening on http://127.0.0.1:8765")
 ThreadingHTTPServer(("127.0.0.1",8765),Handler).serve_forever()

