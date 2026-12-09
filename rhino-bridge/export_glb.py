import json, struct, os, hashlib
import Rhino

KEYS = ['samplePosition', 'platformHeight', 'platformRadius', 'wallHeight']

def export_pavilion(document, point, parameters, directory):
    meshes = []
    seen = set()
    for obj in document.Objects:
        if not hasattr(obj, 'Hidden') or obj.Hidden:
            continue
        outputs = list(obj.Params.Output) if hasattr(obj, 'Params') else [obj]
        for output in outputs:
            if not hasattr(output, 'VolatileData'):
                continue
            for goo in output.VolatileData.AllData(True):
                if goo is None or not hasattr(goo, 'Value'):
                    continue
                geometry = goo.Value
                if isinstance(geometry, Rhino.Geometry.Mesh):
                    candidates = [geometry.DuplicateMesh()]
                elif isinstance(geometry, Rhino.Geometry.Brep):
                    candidates = Rhino.Geometry.Mesh.CreateFromBrep(geometry, Rhino.Geometry.MeshingParameters.FastRenderMesh)
                elif isinstance(geometry, Rhino.Geometry.Extrusion):
                    candidates = Rhino.Geometry.Mesh.CreateFromBrep(geometry.ToBrep(), Rhino.Geometry.MeshingParameters.FastRenderMesh)
                elif isinstance(geometry, Rhino.Geometry.Surface):
                    candidates = Rhino.Geometry.Mesh.CreateFromBrep(geometry.ToBrep(), Rhino.Geometry.MeshingParameters.FastRenderMesh)
                else:
                    continue
                for mesh in candidates or []:
                    if mesh is None or mesh.Vertices.Count == 0 or mesh.Faces.Count == 0:
                        continue
                    bounds = mesh.GetBoundingBox(True)
                    if bounds.Diagonal.Length > 40 or bounds.Center.DistanceTo(point) > 25:
                        continue
                    mesh.Faces.ConvertQuadsToTriangles()
                    mesh.Normals.ComputeNormals()
                    positions = []
                    normals = []
                    indices = []
                    for v in mesh.Vertices:
                        positions.extend([float(v.X-point.X), float(v.Z-point.Z), float(-(v.Y-point.Y))])
                    for n in mesh.Normals:
                        normals.extend([float(n.X), float(n.Z), float(-n.Y)])
                    for face in mesh.Faces:
                        indices.extend([face.A,face.B,face.C])
                    packed = struct.pack('<'+'f'*len(positions), *positions)
                    digest = hashlib.sha1(packed+struct.pack('<'+'I'*len(indices), *indices)).hexdigest()
                    if digest in seen:
                        continue
                    seen.add(digest)
                    meshes.append((positions,normals,indices))
    if not meshes:
        raise Exception('No visible pavilion surface geometry found for 3D export')
    binary = bytearray()
    views = []
    accessors = []
    primitives = []
    def buffer(values, code, target, component, kind, count, limits=False):
        offset = len(binary)
        binary.extend(struct.pack('<'+code*len(values), *values))
        views.append({'buffer':0,'byteOffset':offset,'byteLength':len(binary)-offset,'target':target})
        accessor = {'bufferView':len(views)-1,'componentType':component,'count':count,'type':kind}
        if limits:
            accessor['min']=[min(values[i::3]) for i in range(3)]
            accessor['max']=[max(values[i::3]) for i in range(3)]
        accessors.append(accessor)
        return len(accessors)-1
    for positions,normals,indices in meshes:
        position = buffer(positions,'f',34962,5126,'VEC3',len(positions)//3,True)
        normal = buffer(normals,'f',34962,5126,'VEC3',len(normals)//3)
        index = buffer(indices,'I',34963,5125,'SCALAR',len(indices))
        primitives.append({'attributes':{'POSITION':position,'NORMAL':normal},'indices':index,'material':0})
    gltf = {'asset':{'version':'2.0','generator':'Actual APPROACH 1.gh geometry export'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0,'name':'Pavilion'}],'meshes':[{'primitives':primitives}],'materials':[{'name':'Grasshopper pavilion','doubleSided':True,'pbrMetallicRoughness':{'baseColorFactor':[0.66,0.11,0.08,1],'metallicFactor':0,'roughnessFactor':0.7}}],'buffers':[{'byteLength':len(binary)}],'bufferViews':views,'accessors':accessors}
    encoded = json.dumps(gltf,separators=(',',':')).encode('utf-8')
    encoded += b' '*((4-len(encoded)%4)%4)
    raw = bytes(binary)
    raw += b'\x00'*((4-len(raw)%4)%4)
    name = '-'.join(('{:g}'.format(float(parameters[key]))).replace('.','_') for key in KEYS)+'.glb'
    if not os.path.isdir(directory):
        os.makedirs(directory)
    with open(os.path.join(directory,name),'wb') as f:
        f.write(struct.pack('<III',0x46546c67,2,12+8+len(encoded)+8+len(raw)))
        f.write(struct.pack('<II',len(encoded),0x4e4f534a));f.write(encoded)
        f.write(struct.pack('<II',len(raw),0x004e4942));f.write(raw)
    return '/datasets/approach1/models/'+name
