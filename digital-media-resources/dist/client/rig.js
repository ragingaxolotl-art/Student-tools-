import * as T from 'three';
import { BASE, constrain } from './poses.js';

const V=(x,y,z)=>new T.Vector3(x,y,z);
const mix=T.MathUtils.lerp;
const smooth=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);
const bell=(x,c,w)=>Math.exp(-Math.pow((x-c)/w,2));

function jawTransform(s){
  const angle=s.jaw*(.36+.07*s.jaw);
  const pivotY=.34,pivotZ=-.32;
  const glide=.055*s.jaw*s.jaw+.15*s.forward;
  return {angle,pivotY,pivotZ,glide};
}

export function jawPoint(p,s){
  const {angle,pivotY,pivotZ,glide}=jawTransform(s);
  const y=p.y-pivotY,z=p.z-pivotZ;
  return V(p.x,pivotY+y*Math.cos(angle)-z*Math.sin(angle),pivotZ+y*Math.sin(angle)+z*Math.cos(angle)+glide);
}

export function lipPoint(a,s){
  const sn=Math.sin(a),co=Math.cos(a),seam=.015;
  let top=mix(.085+s.upper*.18,seam,s.seal);
  let bottom=mix(jawPoint(V(0,-.15,1.03),s).y+s.lower*.34,seam,s.seal);
  bottom=Math.min(top,bottom);
  const center=(top+bottom)/2;
  let y=center+(sn>=0?(top-center):(center-bottom))*sn;
  const x=s.width*(1-.32*s.pucker)*co;
  if(sn>0){
    const cupid=.035*bell(Math.abs(x),.18,.105)-.020*bell(x,0,.085);
    y+=cupid*Math.pow(sn,.65)*(1-s.seal);
  }else{
    y-=.018*bell(x,0,.28)*Math.pow(-sn,.7)*(1-s.seal);
  }
  const depth=(sn>=0?s.upperLipDepth:s.lowerLipDepth)*Math.abs(sn);
  const centerFullness=.035*bell(x,0,.32)*Math.abs(sn);
  return V(x,y,1.285+.21*s.pucker+.16*s.lipDepth+.33*depth-.105*Math.pow(Math.abs(co),1.55)+centerFullness);
}

export function lipSurface(a,v,s,part){
  const p=lipPoint(a,s),normal=V(Math.cos(a),Math.sin(a),0);
  const scale=part==='upper'?s.upperLipThickness:s.lowerLipThickness;
  const natural=part==='upper'?.115:.135;
  const thickness=(natural+.022*s.pucker)*scale;
  p.addScaledVector(normal,thickness*(1+Math.cos(v))/2);
  p.z+=(part==='upper'?.074:.088)*scale*Math.sin(v);
  const lowerWeight=Math.max(0,-Math.sin(a)),tuck=Math.max(0,-s.lowerLipDepth)*lowerWeight,inner=(1-Math.cos(v))/2;
  p.z-=.13*tuck*inner;p.y+=.070*tuck*inner;
  return p;
}

export function tonguePoint(u,v,s){
  const tipZ=Math.min(.78+s.tongueForward*.57,s.seal>.95?lipPoint(Math.PI/2,s).z-.18:2);
  const radius=Math.pow(Math.sin(Math.PI*u),.40);
  const middle=Math.exp(-Math.pow((u-.60)/.22,2));
  const underside=Math.max(0,-Math.sin(v))*radius*s.tongueUnderCurl;
  const z=mix(-.24,tipZ,u)-s.tongueCurl*.1*Math.pow(u,4)-underside*.16*(.35+.65*u);
  const y=-.29+s.tongueUp*.33+s.tongueMiddle*.28*middle+s.tongueBack*.32*Math.exp(-Math.pow((u-.30)/.25,2))+s.tongueCurl*.30*Math.pow(u,4)+underside*.05;
  return jawPoint(V(s.tongueSide*.28*u*u+Math.cos(v)*.38*radius,y+Math.sin(v)*.095*radius,z),s);
}

function grid(n,m,fn,wrap=false){
  const rows=wrap?n:n+1,geom=new T.BufferGeometry(),p=new Float32Array(rows*(m+1)*3),ix=[];
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*(m+1)+j,b=((i+1)%rows)*(m+1)+j;ix.push(a,b,a+1,b,b+1,a+1)}
  geom.setAttribute('position',new T.BufferAttribute(p,3));geom.setIndex(ix);
  geom.userData.update=(...args)=>{for(let i=0;i<rows;i++)for(let j=0;j<=m;j++){const q=fn(i/n,j/m,...args),k=(i*(m+1)+j)*3;p[k]=q.x;p[k+1]=q.y;p[k+2]=q.z}geom.attributes.position.needsUpdate=true;geom.computeVertexNormals();geom.computeBoundingSphere()};
  return geom;
}

function faceDepth(x,y){
  const nx=x/1.12,ny=(y-.48)/1.98;
  return .16+.96*Math.sqrt(Math.max(0,1-nx*nx-ny*ny));
}

export function createRig(){
  const root=new T.Group(),skull=new T.Group(),jaw=new T.Group(),skin=new T.Group(),soft=new T.Group();
  root.add(skull,jaw,skin,soft);skull.name='Fixed cranium and maxilla';jaw.name='Mandible';
  const materials=[];
  const mat=(color,extra={})=>{const m=new T.MeshPhysicalMaterial({color,roughness:.68,side:T.DoubleSide,...extra});materials.push(m);return m};
  const bone=mat('#e7dcc4',{roughness:.82}),enamel=mat('#f1eadb',{roughness:.28,clearcoat:.10}),gumMat=mat('#a95f68',{roughness:.58,sheen:.18,sheenColor:new T.Color('#eab0b1')}),skinMat=mat('#b97d69',{roughness:.78,sheen:.14,sheenColor:new T.Color('#efb9a7'),clearcoat:.01}),lipMat=mat('#98505a',{roughness:.48,sheen:.22,sheenColor:new T.Color('#e5a0aa')}),tongueMat=mat('#bd586d',{roughness:.53,sheen:.2}),cavityMat=mat('#3c2028',{roughness:.94}),cartoonCavityMat=mat('#09080a',{roughness:1}),socketMat=mat('#474140',{roughness:.95}),scleraMat=mat('#ded8cd',{roughness:.46}),irisMat=mat('#526776',{roughness:.35,clearcoat:.12}),pupilMat=mat('#17191b',{roughness:.8}),nostrilMat=mat('#42262a',{roughness:1});
  const deform=[];
  const mesh=(geo,material,parent,name)=>{const m=new T.Mesh(geo,material);m.name=name||'';parent.add(m);return m};
  const ell=(parent,material,pos,scale,name)=>{const m=mesh(new T.SphereGeometry(1,40,28),material,parent,name);m.position.set(...pos);m.scale.set(...scale);return m};
  const tube=(points,r,parent,material,name)=>mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>V(...p))),56,r,12,false),material,parent,name);

  // Restore the original simplified skull, with fixed upper bones and a hinged mandible.
  ell(skull,bone,[0,1.30,-.26],[.86,.98,.82],'Cranial vault');
  const plate=new T.Shape();plate.moveTo(-.82,.34);plate.bezierCurveTo(-.98,.92,-.84,1.82,0,1.92);plate.bezierCurveTo(.84,1.82,.98,.92,.82,.34);plate.lineTo(.49,.14);plate.lineTo(-.49,.14);plate.closePath();
  for(const sign of [-1,1]){const h=new T.Path();h.absellipse(sign*.40,1.03,.27,.245,0,Math.PI*2,true);plate.holes.push(h)}
  const noseHole=new T.Path();noseHole.moveTo(0,.92);noseHole.lineTo(.17,.45);noseHole.quadraticCurveTo(0,.34,-.17,.45);noseHole.closePath();plate.holes.push(noseHole);
  const faceBone=mesh(new T.ExtrudeGeometry(plate,{depth:.18,bevelEnabled:true,bevelThickness:.05,bevelSize:.03,bevelSegments:3,steps:1}),bone,skull,'Facial bones and eye sockets');faceBone.position.z=.35;faceBone.scale.x=.91;
  for(const sign of [-1,1]){ell(skull,socketMat,[sign*.40,1.03,.52],[.27,.245,.105],'Orbital cavity');tube([[sign*.62,.66,.58],[sign*.91,.53,.23],[sign*.82,.47,-.28]],.085,skull,bone,'Zygomatic arch');ell(skull,bone,[sign*.80,.34,-.31],[.13,.105,.13],'Jaw joint')}
  ell(skull,bone,[0,.25,.62],[.47,.20,.23],'Maxilla');

  function teeth(parent,lower=false){
    for(let i=0;i<14;i++){
      const a=-1.47+i*2.94/13,x=.53*Math.sin(a),z=.30+.61*Math.cos(a),d=Math.abs(i-6.5);
      const width=d<1.1?.092:d<2.1?.078:d<3.1?.084:d<4.4?.098:.115;
      const height=d<2.1?.125:d<3.1?.14:.105,depth=d<3.5?.105:.135;
      const tooth=ell(parent,enamel,[x,lower?-.205:.085,z],[width,height,depth],lower?'Lower tooth':'Upper tooth');tooth.rotation.y=a;tooth.scale.y*=d>4.4?.88:1;
    }
    const points=[];for(let i=0;i<=24;i++){const a=-1.46+i*2.92/24;points.push([.55*Math.sin(a),lower?-.31:.18,.28+.61*Math.cos(a)])}tube(points,.07,parent,gumMat,lower?'Lower gingiva':'Upper gingiva');
  }
  teeth(skull);teeth(jaw,true);
  tube([[-.80,.34,-.31],[-.83,-.11,-.27],[-.70,-.52,.05],[-.42,-.61,.48],[0,-.66,.67],[.42,-.61,.48],[.70,-.52,.05],[.83,-.11,-.27],[.80,.34,-.31]],.095,jaw,bone,'Mandibular body and rami');
  tube([[-.54,-.30,.34],[-.37,-.31,.68],[0,-.32,.87],[.37,-.31,.68],[.54,-.30,.34]],.095,jaw,bone,'Lower tooth-bearing arch');
  const jawEnvelope=tube([[-.82,.31,-.30],[-.88,-.10,-.18],[-.72,-.57,.16],[-.44,-.76,.56],[0,-.82,.77],[.44,-.76,.56],[.72,-.57,.16],[.88,-.10,-.18],[.82,.31,-.30]],.19,jaw,skinMat,'Lower facial envelope');
  const chinTissue=ell(jaw,skinMat,[0,-.78,.80],[.48,.28,.37],'Chin soft tissue');
  ell(jaw,cavityMat,[0,-.37,.35],[.51,.09,.55],'Floor of mouth');ell(skull,bone,[0,.20,.43],[.53,.05,.56],'Hard palate');

  const faceGeo=grid(128,76,(u,v,s)=>{
    const a=u*Math.PI*2,co=Math.cos(a),sn=Math.sin(a),p=lipPoint(a,s);
    const upperWeight=smooth(-.12,.12,sn),lipScale=mix(s.lowerLipThickness,s.upperLipThickness,upperWeight),upperBand=smooth(.08,.92,sn),lowerBand=smooth(.08,.92,-sn),lowerTuck=Math.max(0,-s.lowerLipDepth);
    p.addScaledVector(V(co,sn,0),(.10+.018*s.pucker)*lipScale);
    p.z+=upperBand*Math.max(0,-s.upperLipDepth)*(1-s.upperLipThickness)*.14+lowerBand*lowerTuck*(1-lipScale)*.075+lowerBand*(.115*s.lowerSkinDepth-.035*lowerTuck)-.025;p.y+=lowerBand*.045*lowerTuck;
    const lowerNarrow=.17*Math.pow(Math.max(0,-sn),1.7),ox=(1.12-lowerNarrow)*co*(1+.025*sn),oy=.48+1.98*sn;
    let outer=V(ox,oy,faceDepth(ox,oy));const jw=(1-smooth(-.27,.35,outer.y))*.92;outer.lerp(jawPoint(outer,s),jw);
    if(v<=.56){
      const k=smooth(0,1,v/.56),point=p.clone().lerp(outer,k),target=faceDepth(point.x,point.y),blend=smooth(.10,.88,k);point.z=mix(point.z,target,blend);
      const lowerFollow=(1-smooth(-.25,.38,point.y))*.78;return point.lerp(jawPoint(point,s),lowerFollow*(.25+.75*k));
    }
    const k=(v-.56)/.44*Math.PI,ck=Math.cos(k),sk=Math.sin(k),frontZ=faceDepth(ox,oy),back=V(ox*ck,.48+(oy-.48)*ck,frontZ*ck-1.34*sk);return back.lerp(jawPoint(back,s),(1-smooth(-.30,.36,back.y))*.9);
  },true);
  mesh(faceGeo,skinMat,skin,'Deformable facial skin');deform.push(faceGeo);

  ell(skin,skinMat,[0,.48,1.16],[.16,.24,.18],'Cartoon nose');
  for(const sign of [-1,1]){
    ell(skin,skinMat,[sign*.145,.38,1.18],[.12,.085,.13],'Nasal wing');ell(skin,nostrilMat,[sign*.085,.335,1.305],[.048,.025,.018],'Nostril');
    ell(skin,scleraMat,[sign*.40,.91,.86],[.205,.115,.14],'Eyeball');ell(skin,irisMat,[sign*.40,.91,.985],[.067,.067,.018],'Iris');ell(skin,pupilMat,[sign*.40,.91,1.003],[.027,.027,.009],'Pupil');
    ell(skin,skinMat,[sign*1.00,.62,-.05],[.105,.28,.17],'Ear');tube([[sign*1.01,.82,-.01],[sign*1.08,.65,.07],[sign*1.04,.45,.01],[sign*.99,.54,-.06]],.025,skin,skinMat,'Ear rim');
  }
  const neck=mesh(new T.CylinderGeometry(.49,.62,.83,48,6,false),skinMat,skin,'Neck');neck.position.set(0,-1.73,-.34);neck.scale.z=.82;

  const upperLipGeo=grid(72,22,(u,v,s)=>lipSurface(u*Math.PI,v*Math.PI*2,s,'upper')),lowerLipGeo=grid(72,22,(u,v,s)=>lipSurface(Math.PI+u*Math.PI,v*Math.PI*2,s,'lower'));
  const upperLip=mesh(upperLipGeo,lipMat,soft,'Upper lip');upperLip.userData.part='upper';const lowerLip=mesh(lowerLipGeo,lipMat,soft,'Lower lip');lowerLip.userData.part='lower';deform.push(upperLipGeo,lowerLipGeo);
  const mouthBackdrop=ell(soft,cartoonCavityMat,[0,-.06,.10],[.61,.58,.045],'Oral cavity');mouthBackdrop.visible=false;
  const tongueGeo=grid(52,26,(u,v,s)=>tonguePoint(u,v*Math.PI*2,s)),tongue=mesh(tongueGeo,tongueMat,soft,'Tongue');tongue.userData.part='tongueTip';deform.push(tongueGeo);

  const handles=new T.Group();root.add(handles);const handleMap={},colors={upper:'#f5a3b0',lower:'#f5a3b0',left:'#f5a3b0',right:'#f5a3b0',tongueTip:'#4be0c2',tongueBack:'#4be0c2',chin:'#79aaff'};
  for(const [key,color] of Object.entries(colors)){const h=mesh(new T.SphereGeometry(key==='chin'?.085:.063,20,14),new T.MeshBasicMaterial({color,depthTest:false,transparent:true,opacity:1}),handles,key);h.renderOrder=10;h.userData.part=key;handleMap[key]=h}
  let current={...BASE},mode='skin';
  function update(s){
    current=constrain({...s});const {angle,pivotY,pivotZ,glide}=jawTransform(current);jaw.rotation.x=angle;jaw.position.set(0,pivotY-pivotY*Math.cos(angle)+pivotZ*Math.sin(angle),pivotZ-pivotY*Math.sin(angle)-pivotZ*Math.cos(angle)+glide);
    for(const geo of deform)geo.userData.update(current);upperLip.visible=current.upperLipThickness>.001;lowerLip.visible=current.lowerLipThickness>.001;
    handleMap.upper.position.copy(lipPoint(Math.PI/2,current)).z+=.072;handleMap.lower.position.copy(lipPoint(3*Math.PI/2,current)).z+=.072;handleMap.upper.position.y+=.065;handleMap.lower.position.y-=.065;handleMap.right.position.copy(lipPoint(0,current)).z+=.06;handleMap.left.position.copy(lipPoint(Math.PI,current)).z+=.06;
    handleMap.tongueTip.position.copy(tonguePoint(.94,Math.PI/2,current));handleMap.tongueBack.position.copy(tonguePoint(.40,Math.PI/2,current));handleMap.chin.position.copy(jawPoint(V(0,-1.13,.72),current));root.updateMatrixWorld(true);
  }
  const clip=new T.Plane(V(-1,0,0),0);
  function setMode(next){
    mode=next;skin.visible=next!=='skull'&&next!=='cutaway';if(next==='mouth')skin.visible=false;mouthBackdrop.visible=next==='skin'||next==='mouth';
    jawEnvelope.visible=chinTissue.visible=next==='skin'||next==='xray';
    for(const group of [skull,jaw])group.children.forEach(m=>{
      const proxy=['Upper tooth','Lower tooth','Upper gingiva','Lower gingiva'].includes(m.name);
      if(proxy)m.visible=true;
      else if(m.name.startsWith('Supplied '))m.visible=next!=='mouth';
      else if(group===skull)m.visible=next!=='mouth';
      else if(!['Lower facial envelope','Chin soft tissue'].includes(m.name))m.visible=next!=='mouth';
    });
    skinMat.transparent=next==='xray';skinMat.opacity=next==='xray'?.15:1;skinMat.depthWrite=next!=='xray';skinMat.needsUpdate=true;
    skin.children.forEach(m=>{if(['Eyeball','Iris','Pupil'].includes(m.name))m.visible=next==='skin'});for(const m of materials){m.clippingPlanes=next==='cutaway'?[clip]:[];m.needsUpdate=true}
    handleMap.left.visible=true;handleMap.right.visible=next!=='cutaway';handleMap.tongueTip.visible=next!=='skin';handleMap.tongueBack.visible=next!=='skin';
  }
  update(current);setMode(mode);return {root,skull,jaw,skin,soft,handles,handleMap,upperLip,lowerLip,tongue,mouthBackdrop,materials,update,setMode,get state(){return {...current}},get mode(){return mode}};
}
