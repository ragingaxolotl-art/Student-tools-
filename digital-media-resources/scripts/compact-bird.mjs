import fs from 'node:fs';
const raw=fs.readFileSync(process.argv[2]),length=raw.readUInt32LE(12),j=JSON.parse(raw.subarray(20,20+length)),bin=raw.subarray(28+length);
j.animations=j.animations.filter(a=>['fly1_bird','fly2_bird','fly3_bird'].includes(a.name));
const refs=[];
for(const mesh of j.meshes)for(const p of mesh.primitives){for(const k of Object.keys(p.attributes))refs.push([p.attributes,k]);if(p.indices!==undefined)refs.push([p,'indices']);for(const t of p.targets||[])for(const k of Object.keys(t))refs.push([t,k])}
for(const skin of j.skins||[])if(skin.inverseBindMatrices!==undefined)refs.push([skin,'inverseBindMatrices']);
for(const a of j.animations)for(const s of a.samplers)refs.push([s,'input'],[s,'output']);
const used=[...new Set(refs.map(([o,k])=>o[k]))],map=new Map(used.map((v,i)=>[v,i])),views=[],chunks=[];let offset=0;
function append(data,extra={}){const aligned=Buffer.alloc(Math.ceil(data.length/4)*4);data.copy(aligned);const i=views.length;views.push({buffer:0,byteOffset:offset,byteLength:data.length,...extra});chunks.push(aligned);offset+=aligned.length;return i}
const accessors=used.map(i=>{const a={...j.accessors[i]},v=j.bufferViews[a.bufferView],sizes={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4},width={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[a.type],element=sizes[a.componentType]*width,stride=v.byteStride||element,start=(v.byteOffset||0)+(a.byteOffset||0);a.bufferView=append(bin.subarray(start,start+(a.count-1)*stride+element),v.byteStride?{byteStride:stride}:{});delete a.byteOffset;return a});
for(const [o,k] of refs)o[k]=map.get(o[k]);
for(const image of j.images||[]){const v=j.bufferViews[image.bufferView];image.bufferView=append(bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength))}
j.accessors=accessors;j.bufferViews=views;j.buffers=[{byteLength:offset}];
const json=Buffer.from(JSON.stringify(j)),padded=Buffer.alloc(Math.ceil(json.length/4)*4,32);json.copy(padded);const body=Buffer.concat(chunks),header=Buffer.alloc(20);header.writeUInt32LE(0x46546c67);header.writeUInt32LE(2,4);header.writeUInt32LE(28+padded.length+body.length,8);header.writeUInt32LE(padded.length,12);header.writeUInt32LE(0x4e4f534a,16);const bh=Buffer.alloc(8);bh.writeUInt32LE(body.length);bh.writeUInt32LE(0x004e4942,4);fs.writeFileSync(process.argv[3],Buffer.concat([header,padded,bh,body]));console.log(`Alex: ${raw.length} to ${28+padded.length+body.length} bytes; ${j.animations.length} flight clips`);
