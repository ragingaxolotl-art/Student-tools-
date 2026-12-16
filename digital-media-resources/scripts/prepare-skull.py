"""Create compact, untextured teaching meshes from the supplied segmented GLB."""
import json, struct, pathlib, sys
import numpy as np

source = pathlib.Path(sys.argv[1])
out = pathlib.Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
raw = source.read_bytes()
length = struct.unpack_from('<I', raw, 12)[0]
doc = json.loads(raw[20:20+length])
binary = memoryview(raw)[28+length:]
def accessor(index):
    a = doc['accessors'][index]; v = doc['bufferViews'][a['bufferView']]
    dtype = {5126:'<f4',5125:'<u4',5123:'<u2'}[a['componentType']]
    width = {'SCALAR':1,'VEC3':3,'VEC2':2}[a['type']]
    return np.frombuffer(binary, dtype=dtype, count=a['count']*width,
        offset=v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,width)
for node in doc['nodes']:
    if 'mesh' not in node: continue
    primitive = doc['meshes'][node['mesh']]['primitives'][0]
    p = accessor(primitive['attributes']['POSITION']).astype(np.float64)
    matrix = np.array(node.get('matrix',np.eye(4).T.flatten())).reshape(4,4).T
    p = (np.c_[p,np.ones(len(p))] @ matrix.T)[:,:3]
    # Vertex clustering removes tiny surface details while retaining the jaw split.
    cells = np.floor(p/.007).astype(np.int32)
    _,inverse = np.unique(cells,axis=0,return_inverse=True)
    count = np.bincount(inverse)
    points = np.stack([np.bincount(inverse,weights=p[:,k])/count for k in range(3)],axis=1)
    triangles = inverse[accessor(primitive['indices']).reshape(-1,3)]
    triangles = triangles[(triangles[:,0]!=triangles[:,1]) & (triangles[:,1]!=triangles[:,2]) & (triangles[:,0]!=triangles[:,2])]
    _, unique = np.unique(np.sort(triangles,axis=1),axis=0,return_index=True)
    triangles = triangles[np.sort(unique)].astype('<u4')
    name = 'cranium' if node['mesh']==0 else 'mandible'
    payload=struct.pack('<II',len(points),triangles.size)+points.astype('<f4').tobytes()+triangles.tobytes()
    (out/(name+'.bin')).write_bytes(payload)
    print(f'{name}: {len(points):,} vertices, {len(triangles):,} triangles, {len(payload):,} bytes')
