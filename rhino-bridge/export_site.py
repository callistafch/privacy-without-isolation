# Export the visible, static Rhino site once. Does not modify or save the document.
import Rhino, json, os, struct, traceback, time

BASE=os.path.dirname(os.path.abspath(__file__))
WORK=os.path.abspath(os.path.join(BASE,'..','..','..','work','site'))
DEST=os.path.abspath(os.path.join(BASE,'..','public','datasets','approach1','models'))

def export():
 doc=Rhino.RhinoDoc.ActiveDoc
 if doc is None or os.path.basename(doc.Path).lower()!='site.3dm':raise Exception('Open SITE.3dm first')
 with open(os.path.join(WORK,'site-probe.json')) as f:probe=json.load(f)
 with open(os.path.join(WORK,'texture-colors.json')) as f:colors=json.load(f)
 origin=[7.676157061668252,42.94173301133731,0.0]
 points=probe['itemInputs'][0]['values']
 samples=[0,2,3,6,9,12,19,22,42,48]
 positions={str(i):[points[i][0]-origin[0],points[i][2]-origin[2],-(points[i][1]-origin[1])] for i in samples}
 groups={};objects=0;skipped=0
 for obj in doc.Objects:
  if obj.IsDeleted or obj.IsHidden or not doc.Layers[obj.Attributes.LayerIndex].IsVisible:continue
  geo=obj.Geometry;bounds=geo.GetBoundingBox(True)
  # Include the park and adjacent streets/buildings; omit distant city context.
  if bounds.Max.X < -55 or bounds.Min.X > 65 or bounds.Max.Y < -25 or bounds.Min.Y > 115:continue
  if isinstance(geo,Rhino.Geometry.Mesh):meshes=[geo.DuplicateMesh()]
  elif isinstance(geo,Rhino.Geometry.Brep):meshes=Rhino.Geometry.Mesh.CreateFromBrep(geo,Rhino.Geometry.MeshingParameters.FastRenderMesh)
  elif isinstance(geo,Rhino.Geometry.Extrusion):meshes=Rhino.Geometry.Mesh.CreateFromBrep(geo.ToBrep(),Rhino.Geometry.MeshingParameters.FastRenderMesh)
  elif isinstance(geo,Rhino.Geometry.Surface):meshes=Rhino.Geometry.Mesh.CreateFromBrep(geo.ToBrep(),Rhino.Geometry.MeshingParameters.FastRenderMesh)
  else:skipped+=1;continue
  mat=obj.GetMaterial(True);texture=mat.GetBitmapTexture();path=texture.FileName if texture else None
  rgb=colors.get(path,[int(mat.DiffuseColor.R),int(mat.DiffuseColor.G),int(mat.DiffuseColor.B)])
  key=tuple(rgb)
  if key not in groups:groups[key]={'mesh':Rhino.Geometry.Mesh(),'name':mat.Name or 'Site surface'}
  for mesh in meshes or []:
   if mesh is not None and mesh.Vertices.Count and mesh.Faces.Count:groups[key]['mesh'].Append(mesh)
  objects+=1
 binary=bytearray();views=[];accessors=[];materials=[];primitives=[];triangles=0;vertices=0
 def buffer(values,code,target,component,kind,count,limits=False):
  offset=len(binary);binary.extend(struct.pack('<'+code*len(values),*values))
  views.append({'buffer':0,'byteOffset':offset,'byteLength':len(binary)-offset,'target':target})
  entry={'bufferView':len(views)-1,'componentType':component,'count':count,'type':kind}
  if limits:entry.update({'min':[min(values[i::3]) for i in range(3)],'max':[max(values[i::3]) for i in range(3)]})
  accessors.append(entry);return len(accessors)-1
 for rgb,group in groups.items():
  mesh=group['mesh'];mesh.Faces.ConvertQuadsToTriangles();mesh.Normals.ComputeNormals();mesh.Compact()
  if mesh.Vertices.Count==0:continue
  if mesh.Faces.Count>100000:
   mesh.Reduce(100000,True,5,True);mesh.Faces.ConvertQuadsToTriangles();mesh.Normals.ComputeNormals();mesh.Compact()
  p=[];n=[];indices=[]
  for v in mesh.Vertices:p.extend([float(v.X-origin[0]),float(v.Z-origin[2]),float(-(v.Y-origin[1]))])
  for normal in mesh.Normals:n.extend([float(normal.X),float(normal.Z),float(-normal.Y)])
  for face in mesh.Faces:indices.extend([int(face.A),int(face.B),int(face.C)])
  position=buffer(p,'f',34962,5126,'VEC3',len(p)//3,True)
  normal=buffer(n,'f',34962,5126,'VEC3',len(n)//3)
  index=buffer(indices,'I',34963,5125,'SCALAR',len(indices))
  materials.append({'name':group['name'],'doubleSided':True,'pbrMetallicRoughness':{'baseColorFactor':[(c/255.0)**2.2 for c in rgb]+[1.0],'metallicFactor':0,'roughnessFactor':.95}})
  primitives.append({'attributes':{'POSITION':position,'NORMAL':normal},'indices':index,'material':len(materials)-1})
  triangles+=len(indices)//3;vertices+=len(p)//3
 gltf={'asset':{'version':'2.0','generator':'Shared visible SITE.3dm surroundings'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0,'name':'Park and surroundings'}],'meshes':[{'primitives':primitives}],'materials':materials,'buffers':[{'byteLength':len(binary)}],'bufferViews':views,'accessors':accessors}
 encoded=json.dumps(gltf,separators=(',',':')).encode('utf-8');encoded+=b' '*((4-len(encoded)%4)%4)
 raw=bytes(binary);raw+=b'\x00'*((4-len(raw)%4)%4)
 if not os.path.isdir(DEST):os.makedirs(DEST)
 with open(os.path.join(DEST,'site-context.glb'),'wb') as f:
  f.write(struct.pack('<III',0x46546c67,2,12+8+len(encoded)+8+len(raw)))
  f.write(struct.pack('<II',len(encoded),0x4e4f534a));f.write(encoded)
  f.write(struct.pack('<II',len(raw),0x004e4942));f.write(raw)
 metadata={'model':'/datasets/approach1/models/site-context.glb.gz','samplePositions':positions,'siteCamera':{'target':[0,1,0],'distance':110},'source':'SITE.3dm','origin':origin,'objects':objects,'triangles':triangles,'vertices':vertices,'materials':len(materials),'skippedCurves':skipped}
 with open(os.path.join(WORK,'site-context.json'),'w') as f:json.dump(metadata,f,indent=2)
 print('Shared site exported: '+str(objects)+' objects, '+str(triangles)+' triangles')

try:export()
except:
 with open(os.path.join(WORK,'export-error.txt'),'w') as f:f.write(traceback.format_exc())
 raise
