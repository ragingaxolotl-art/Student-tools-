import {objectQuery} from './objects.js';
// Ray-traced objects rest on y=0. The camera keeps a fixed scale for comparison.
// The same geometry determines the visible surface and the light's cast shadow.
export const DEFAULTS={x:-3,y:5,z:3,brightness:100,yaw:0,pitch:.30,object:'sphere',fish:0};
// Teacher's reference: angled palm, lit from screen-left, shadow extending right.
export const HAND_DEFAULTS={x:-3,y:5,z:-5,brightness:100,yaw:-1.25,pitch:.08};
export const POSE_DEFAULTS={x:-3,y:5,z:3,brightness:100,yaw:0,pitch:.08};
export function defaultsFor(object){return object==='hand'?HAND_DEFAULTS:object==='pose'?POSE_DEFAULTS:DEFAULTS}
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const norm=a=>{const d=Math.hypot(...a)||1;return a.map(v=>v/d)};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export function sphereHit(ox,oy,oz,dx,dy,dz){
  const y=oy-1,b=ox*dx+y*dy+oz*dz,c=ox*ox+y*y+oz*oz-1,d=b*b-c;
  if(d<0)return Infinity;const near=-b-Math.sqrt(d),far=-b+Math.sqrt(d);return near>.0001?near:far>.0001?far:Infinity;
}
export function cameraFor(s,width,height){
  // Match the teacher's reference: sphere diameter is half the viewport height.
  // A narrow-screen guard keeps the complete sphere visible without stretching.
  const center=['hand','pose'].includes(s.object)?1.2:.85,target=[0,center,0],cp=Math.cos(s.pitch),radius=12,origin=[radius*Math.sin(s.yaw)*cp,center+radius*Math.sin(s.pitch),radius*Math.cos(s.yaw)*cp];
  const forward=norm(target.map((v,i)=>v-origin[i])),right=norm(cross(forward,[0,1,0])),up=cross(right,forward),scale=Math.max(2,1.3*height/width);
  return {origin,forward,right,up,scale,aspect:width/height};
}
export function project(point,c,width,height){const v=point.map((x,i)=>x-c.origin[i]);if(dot(v,c.forward)<=.01)return null;return [width*(.5+dot(v,c.right)/(2*c.scale*c.aspect)),height*(.5-dot(v,c.up)/(2*c.scale))]}
export function illumination(px,py,pz,nx,ny,nz,s,query=objectQuery(s),inside=query.contains(s.x,s.y,s.z),offsetNormal=null){
  let lx=s.x-px,ly=s.y-py,lz=s.z-pz;const distance=Math.hypot(lx,ly,lz);lx/=distance||1;ly/=distance||1;lz/=distance||1;
  const [bx,by,bz]=offsetNormal||[nx,ny,nz];
  const blocked=!!query.hit(px+bx*.003,py+by*.003,pz+bz*.003,lx,ly,lz,distance-.004,false);
  return {lx,ly,lz,blocked:blocked||inside,power:blocked||inside?0:s.brightness*.65/Math.max(1,distance*distance),diffuse:Math.max(0,nx*lx+ny*ly+nz*lz)};
}
const srgb=v=>Math.round(255*(v<=.0031308?12.92*v:1.055*Math.pow(v,1/2.4)-.055));
export function renderScene(s,width,height){
  const pixels=new Uint8ClampedArray(width*height*4),c=cameraFor(s,width,height),[dx,dy,dz]=c.forward,query=objectQuery(s),inside=query.contains(s.x,s.y,s.z);
  for(let row=0;row<height;row++)for(let col=0;col<width;col++){
    const u=((col+.5)/width*2-1)*c.scale*c.aspect,v=(1-(row+.5)/height*2)*c.scale;
    const ox=c.origin[0]+u*c.right[0]+v*c.up[0],oy=c.origin[1]+u*c.right[1]+v*c.up[1],oz=c.origin[2]+u*c.right[2]+v*c.up[2];
    const object=query.hit(ox,oy,oz,dx,dy,dz),surface=object?.t??Infinity,floor=dy<-.00001?-oy/dy:Infinity,t=Math.min(surface,floor);let red=.028,green=.042,blue=.065;
    if(Number.isFinite(t)&&t>0){
      const px=ox+dx*t,py=oy+dy*t,pz=oz+dz*t,isSphere=surface<floor;let nx=isSphere?object.nx:0,ny=isSphere?object.ny:1,nz=isSphere?object.nz:0;
      if(isSphere&&nx*dx+ny*dy+nz*dz>0){nx=-nx;ny=-ny;nz=-nz}
      let offsetNormal=null;
      if(isSphere&&object.gx!==undefined){offsetNormal=[object.gx,object.gy,object.gz];if(offsetNormal[0]*dx+offsetNormal[1]*dy+offsetNormal[2]*dz>0)offsetNormal=offsetNormal.map(n=>-n)}
      const light=illumination(px,py,pz,nx,ny,nz,s,query,inside,offsetNormal);let specular=0;
      if(isSphere&&!query.matte&&!light.blocked){const hx=light.lx-dx,hy=light.ly-dy,hz=light.lz-dz,hn=1/(Math.hypot(hx,hy,hz)||1);specular=Math.pow(Math.max(0,(nx*hx+ny*hy+nz*hz)*hn),70)*light.power*.8}
      const grid=!isSphere&&!query.matte&&(Math.abs(px-Math.round(px))<.012||Math.abs(pz-Math.round(pz))<.012)? .93:1;
      const base=isSphere?query.color:[.27*grid,.32*grid,.39*grid],energy=(query.matte?.14:.075)+light.power*light.diffuse;
      const contact=!isSphere?1-.22*Math.exp(-(px*px+pz*pz)/.18):1;
      const fog=isSphere?0:Math.min(.88,Math.max(0,(t-14)/45));
      red=(1-Math.exp(-(base[0]*energy*contact+specular)))*(1-fog)+.028*fog;
      green=(1-Math.exp(-(base[1]*energy*contact+specular)))*(1-fog)+.042*fog;
      blue=(1-Math.exp(-(base[2]*energy*contact+specular)))*(1-fog)+.065*fog;
    }
    const i=(row*width+col)*4;pixels[i]=srgb(red);pixels[i+1]=srgb(green);pixels[i+2]=srgb(blue);pixels[i+3]=255;
  }
  return {pixels,camera:c};
}
