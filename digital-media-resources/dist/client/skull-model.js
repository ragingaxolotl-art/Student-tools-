import * as T from 'three';

async function loadPart(name) {
  const response = await fetch(new URL(`./assets/skull/${name}.bin`, import.meta.url));
  if (!response.ok) throw new Error(`Could not load ${name}: ${response.status}`);
  const bytes = await response.arrayBuffer(), header = new DataView(bytes);
  const vertices = header.getUint32(0,true), indices = header.getUint32(4,true);
  if (bytes.byteLength !== 8 + vertices*12 + indices*4) throw new Error('Incomplete skull mesh');
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(bytes,8,vertices*3),3));
  geometry.setIndex(new T.BufferAttribute(new Uint32Array(bytes,8+vertices*12,indices),1));
  // Shared coordinates preserve the original fit between the two supplied parts.
  geometry.scale(3,3,3); geometry.translate(0,.55,-.15);
  if(name==='mandible') {
    // The source has an open bite; align it with the lip rig's resting pose.
    geometry.translate(0,-.34,.32); geometry.rotateX(-.12); geometry.translate(0,.34,-.32);
  }
  geometry.computeVertexNormals(); geometry.computeBoundingSphere();
  return geometry;
}

export async function installSkull(rig) {
  const [cranium,mandible] = await Promise.all([loadPart('cranium'),loadPart('mandible')]);
  const material = new T.MeshStandardMaterial({color:'#eee4cf',roughness:.82,side:T.DoubleSide});
  rig.materials.push(material);
  for (const [geometry,parent,name] of [[cranium,rig.skull,'Supplied skull'],[mandible,rig.jaw,'Supplied mandible']]) {
    const mesh = new T.Mesh(geometry,material); mesh.name=name; parent.add(mesh);
  }
  rig.setMode(rig.mode);
}
