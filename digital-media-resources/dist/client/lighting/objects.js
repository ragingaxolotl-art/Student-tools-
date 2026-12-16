import {FISH} from './fish-data.js';
import {DOLL} from './doll-data.js';
import {HAND} from './hand-data.js';
export const OBJECTS=[['sphere','Sphere'],['egg','Egg'],['cylinder','Cylinder'],['cone','Cone'],['fish','Fish'],['pose','Doll pose'],['hand','Hand']];
const INF=Infinity,EPS=.0001;
function boundsHit(b,o,d,limit=INF){let lo=0,hi=limit;for(let k=0;k<3;k++){if(Math.abs(d[k])<1e-10){if(o[k]<b[k]||o[k]>b[k+3])return false}else{let a=(b[k]-o[k])/d[k],z=(b[k+3]-o[k])/d[k];if(a>z)[a,z]=[z,a];lo=Math.max(lo,a);hi=Math.min(hi,z);if(lo>hi)return false}}return hi>EPS}
function bvh(triangles){const b=[INF,INF,INF,-INF,-INF,-INF];for(const t of triangles)for(let k=0;k<3;k++){b[k]=Math.min(b[k],t.min[k]);b[k+3]=Math.max(b[k+3],t.max[k])}if(triangles.length<=8)return {b,triangles};let axis=0;for(let k=1;k<3;k++)if(b[k+3]-b[k]>b[axis+3]-b[axis])axis=k;triangles.sort((a,z)=>a.center[axis]-z.center[axis]);const mid=triangles.length>>1;return {b,left:bvh(triangles.slice(0,mid)),right:bvh(triangles.slice(mid))}}
function mesh(fish){const triangles=[];for(let i=0;i<fish.indices.length;i+=3){const ids=fish.indices.slice(i,i+3),p=ids.map(id=>fish.positions.slice(id*3,id*3+3)),n=ids.map(id=>fish.normals.slice(id*3,id*3+3));triangles.push({p,n,e1:p[1].map((v,k)=>v-p[0][k]),e2:p[2].map((v,k)=>v-p[0][k]),min:[0,1,2].map(k=>Math.min(...p.map(v=>v[k]))),max:[0,1,2].map(k=>Math.max(...p.map(v=>v[k]))),center:[0,1,2].map(k=>(p[0][k]+p[1][k]+p[2][k])/3)})}return bvh(triangles)}
const meshes=FISH.map(mesh);
const dollMesh=mesh(DOLL);
const handMesh=mesh(HAND);
function triangleHit(t,o,d,limit,normals){
  const a=t.e1,b=t.e2,h=[d[1]*b[2]-d[2]*b[1],d[2]*b[0]-d[0]*b[2],d[0]*b[1]-d[1]*b[0]],det=a[0]*h[0]+a[1]*h[1]+a[2]*h[2];if(Math.abs(det)<1e-9)return null;
  const inv=1/det,s=[o[0]-t.p[0][0],o[1]-t.p[0][1],o[2]-t.p[0][2]],u=(s[0]*h[0]+s[1]*h[1]+s[2]*h[2])*inv;if(u<0||u>1)return null;
  const q=[s[1]*a[2]-s[2]*a[1],s[2]*a[0]-s[0]*a[2],s[0]*a[1]-s[1]*a[0]],v=(d[0]*q[0]+d[1]*q[1]+d[2]*q[2])*inv;if(v<0||u+v>1)return null;
  const distance=(b[0]*q[0]+b[1]*q[1]+b[2]*q[2])*inv;if(distance<EPS||distance>=limit)return null;if(!normals)return {t:distance};
  const n=[0,1,2].map(k=>t.n[0][k]*(1-u-v)+t.n[1][k]*u+t.n[2][k]*v),length=Math.hypot(...n)||1;
  const g=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],gl=Math.hypot(...g)||1,sign=g[0]*n[0]+g[1]*n[1]+g[2]*n[2]<0?-1:1;
  return {t:distance,nx:n[0]/length,ny:n[1]/length,nz:n[2]/length,gx:g[0]/gl*sign,gy:g[1]/gl*sign,gz:g[2]/gl*sign};
}
function meshHit(root,o,d,limit,normals){if(!boundsHit(root.b,o,d,limit))return null;let best=null,closest=limit;const stack=[root];while(stack.length){const node=stack.pop();if(!boundsHit(node.b,o,d,closest))continue;if(node.triangles){for(const tri of node.triangles){const hit=triangleHit(tri,o,d,closest,normals);if(hit){best=hit;closest=hit.t;if(!normals)return hit}}}else stack.push(node.left,node.right)}return best}
// Smooth egg: narrow shoulders above a fuller lower half, resting at y=0.
function makeEgg(){
 const positions=[],normals=[],indices=[],rings=32,sides=48;
 for(let i=0;i<=rings;i++){const theta=Math.PI*i/rings,st=Math.sin(theta),ct=Math.cos(theta),r=.82*st*(1-.2*ct),dr=.82*(ct*(1-.2*ct)+.2*st*st);
  for(let j=0;j<sides;j++){const phi=2*Math.PI*j/sides,c=Math.cos(phi),s=Math.sin(phi),length=Math.hypot(st,dr);positions.push(r*c,1+ct,r*s);normals.push(st*c/length,dr/length,st*s/length)}}
 for(let i=0;i<rings;i++)for(let j=0;j<sides;j++){const a=i*sides+j,b=i*sides+(j+1)%sides,c=a+sides,d=b+sides;if(i>0)indices.push(a,c,b);if(i<rings-1)indices.push(b,c,d)}
 return {positions,normals,indices};
}
const eggMesh=mesh(makeEgg());
export function objectQuery(state){
  const shape=state.object||'sphere',index=Math.max(0,Math.min(FISH.length-1,state.fish||0));
  function hit(ox,oy,oz,dx,dy,dz,limit=INF,normals=true){
    if(shape==='pose')return meshHit(dollMesh,[ox,oy,oz],[dx,dy,dz],limit,normals);
    if(shape==='hand')return meshHit(handMesh,[ox,oy,oz],[dx,dy,dz],limit,normals);
    if(shape==='fish')return meshHit(meshes[index],[ox,oy,oz],[dx,dy,dz],limit,normals);
    if(shape==='egg')return meshHit(eggMesh,[ox,oy,oz],[dx,dy,dz],limit,normals);
    if(shape==='cone'){
      let best=null,closest=limit;const h=2-oy,a=dx*dx+dz*dz-.25*dy*dy,b=ox*dx+oz*dz+.25*h*dy,c=ox*ox+oz*oz-.25*h*h,disc=b*b-a*c;
      const roots=Math.abs(a)<1e-10?(Math.abs(b)>1e-10?[-c/(2*b)]:[]):disc>=0?[(-b-Math.sqrt(disc))/a,(-b+Math.sqrt(disc))/a]:[];
      for(const t of roots){const y=oy+t*dy;if(t>EPS&&t<closest&&y>=0&&y<=2){const x=ox+t*dx,z=oz+t*dz,ny=.25*(2-y),length=Math.hypot(x,ny,z)||1;closest=t;best={t,nx:x/length,ny:ny/length,nz:z/length}}}
      if(Math.abs(dy)>1e-10){const t=-oy/dy,x=ox+t*dx,z=oz+t*dz;if(t>EPS&&t<closest&&x*x+z*z<=1)best={t,nx:0,ny:-1,nz:0}}return best;
    }
    if(shape==='cylinder'){
      let best=null,closest=limit;const a=dx*dx+dz*dz,b=ox*dx+oz*dz,c=ox*ox+oz*oz-.85*.85,disc=b*b-a*c;
      if(a>1e-10&&disc>=0){for(const t of [(-b-Math.sqrt(disc))/a,(-b+Math.sqrt(disc))/a]){const y=oy+t*dy;if(t>EPS&&t<closest&&y>=0&&y<=2){closest=t;best={t,nx:(ox+t*dx)/.85,ny:0,nz:(oz+t*dz)/.85}}}}
      if(Math.abs(dy)>1e-10)for(const y of [0,2]){const t=(y-oy)/dy,x=ox+t*dx,z=oz+t*dz;if(t>EPS&&t<closest&&x*x+z*z<=.85*.85){closest=t;best={t,nx:0,ny:y===0?-1:1,nz:0}}}return best;
    }
    const y=oy-1,b=ox*dx+y*dy+oz*dz,c=ox*ox+y*y+oz*oz-1,disc=b*b-c;if(disc<0)return null;const a=-b-Math.sqrt(disc),z=-b+Math.sqrt(disc),t=a>EPS?a:z;if(t<=EPS||t>=limit)return null;return normals?{t,nx:ox+t*dx,ny:oy+t*dy-1,nz:oz+t*dz}:{t};
  }
  function contains(x,y,z){if(shape==='sphere')return x*x+(y-1)**2+z*z<1;if(shape==='cylinder')return x*x+z*z<.85*.85&&y>0&&y<2;if(shape==='egg'){const u=y-1;return y>0&&y<2&&x*x+z*z<.82**2*(1-u*u)*(1-.2*u)**2}if(shape==='cone')return y>0&&y<2&&x*x+z*z<.25*(2-y)**2;const h=hit(x,y,z,1,0,0);return !!h&&h.nx>0}
  const matte=shape==='pose'||shape==='hand';
  return {hit,contains,matte,color:matte?[.65,.65,.65]:shape==='fish'?[.30,.58,.62]:[.58,.64,.73]};
}
export const FISH_NAMES=FISH.map(f=>f.name);
