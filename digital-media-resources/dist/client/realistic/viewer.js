// Adapted from Viseme Lab. The shared lab shell owns tab navigation.
// Each drawing surface and all pose controls stay inside this shadow root.
const relative = name => new URL(name, import.meta.url);
async function resource(name) {
 const res = await fetch(relative(name));
 if (!res.ok) throw new Error('Could not load ' + name + ' (' + res.status + ')');
 return res;
}
export async function mount(host) {
 const names = ['cranium','maxilla','mandible','top','bottom','upperGum','lowerGum'];
 const [markup,css,buffers] = await Promise.all([
  resource('panel.html').then(res=>res.text()),
  resource('viewer.css').then(res=>res.text()),
  Promise.all(names.map(name=>resource('meshes/'+name+'.bin').then(res=>res.arrayBuffer())))
 ]);
 const root=host.shadowRoot || host.attachShadow({mode:'open'});
 const style=document.createElement('style');
 style.textContent=css;
 const template=document.createElement('template');
 template.innerHTML=markup;
 root.replaceChildren(style,template.content);
 let lastPicked=null, phraseChanged=false;

// Speech poses and coordinates
 const {PI,sin,cos,abs,min,max,pow,exp,hypot,sqrt}=Math;
 const clamp=(v,a=0,b=1)=>max(a,min(b,v)),mix=(a,b,t)=>a+(b-a)*t,sm=(a,b,v)=>{let t=clamp((v-a)/(b-a));return t*t*(3-2*t)},bell=(v,c,w)=>exp(-(((v-c)/w)**2));
 const blend=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)],fill=(a,t)=>[a[0]*t,a[1]*t,a[2]*t];
 const sounds={
  rest:['Rest','relax','Let the jaw hang loosely. Leave the lips and teeth just apart.',[.125,24,0,.46,-.68,-5,-9,2,3,0]],
  m:['M B P','map','Close both lips with the teeth slightly apart. Hold for M or release the seal for B and P.',[.07,24,0,.12,.12,-5,-10,2,3,0]],
  f:['F V','five','Rest the upper front teeth against the inside of the lower lip. Keep a narrow path for air.',[.15,24.5,0,4.7,-.05,-6,-10,1,3,1]],
  th:['TH','think','Let the tongue peek between the front teeth. Keep the lips relaxed.',[.27,24,0,2.6,-7.5,-3.4,10,-1,0,0]],
  t:['T D N','tap','Touch the ridge just behind the upper teeth with the front of the tongue.',[.14,25,0,2.4,-5,8.7,-8,4,3,0]],
  l:['L','light','Raise the tip to the ridge behind the upper teeth. Air flows around the sides of the tongue.',[.49,25.5,.03,3.3,-13.7,8.5,-8,0,-2,0]],
  s:['S Z','sun','Bring the teeth close together and spread the lips. Leave a narrow groove along the tongue.',[.058,28,0,4.1,-4.2,-1.8,-7,8,5,0]],
  sh:['SH CH J','shoe','Push the lips slightly forward and lift the blade of the tongue behind the ridge.',[.17,21,.52,3,-4.8,2.6,-12,10,4,0]],
  k:['K G NG','king','Raise the back of the tongue to meet the soft palate. Keep the tip down.',[.39,24,0,2,-10,-11,-14,7,13,0]],
  r:['R','red','Round the lips a little. In this version of R the tongue tip curls back without touching the roof.',[.27,21,.3,2.6,-6,4.4,-18,7,5,0]],
  w:['W','we','Bring the lips forward into a tight circle. Lift the back of the tongue.',[.195,17,.95,.2,-4.55,-5,-12,4,10,0]],
  ee:['EE','see','Spread the corners outward. Keep the jaw high and raise the front of the tongue.',[.18,29,0,4,-5.9,-4,-7.7,11.8,5,0]],
  eh:['EH','bed','Open a little wider than EE. Keep the tongue forward and the lips relaxed.',[.47,27,0,3.5,-13,-12.5,-9,7,2,0]],
  ah:['AH','father','Drop the lower jaw and keep the lips relaxed. The tongue rests low so the mouth opens wide.',[.84,25.5,.04,3.7,-23.5,-21.8,-11,-6.8,0,0]],
  oh:['OH','go','Round the lips and lower the jaw. Move toward OO at the end of the vowel in “go.”',[.54,20,.68,4,-13,-11,-12,1,6,0]],
  oo:['OO','moon','Purse the lips into a small circle. Raise the back of the tongue toward the roof.',[.29,18,1,.52,-7.7,-7,-13,3,10,0]]
 };
 const channels=['open','wide','round','u','d','tip','reach','mid','root','roll'];
 function pose(k){return Object.fromEntries(channels.map((v,i)=>[v,sounds[k][3][i]]))}
 function interp(a,b,t){let o={};for(let k of channels)o[k]=mix(a[k],b[k],t);return o}
 function hinge(s){
  const a=s.open*.32,c=cos(a),sn=sin(a);
  return {c,sn,ty:17*(1-c)-87*sn-1.5*s.open,tz:87*(c-1)-17*sn+6*s.open**2}
 }
 function bend(y,z,h,w=1){return [mix(y,h.c*y-h.sn*z+h.ty,w),mix(z,h.sn*y+h.c*z+h.tz,w)]}
 function entity(name,num,idx,kind,lower=false){
  let p=new Float32Array(3*num),n=new Float32Array(p.length),c=new Float32Array(4*num);return {name,p,n,c,idx,kind,lower}
 }
 function normals(o){
  const {p,n,idx}=o;n.fill(0);
  for(let k=0;k<idx.length;k+=3){
   const i=3*idx[k],j=3*idx[k+1],l=3*idx[k+2],a=p[j]-p[i],b=p[j+1]-p[i+1],c=p[j+2]-p[i+2],d=p[l]-p[i],e=p[l+1]-p[i+1],f=p[l+2]-p[i+2];
   const x=b*f-c*e,y=c*d-a*f,z=a*e-b*d;
   n[i]+=x;n[i+1]+=y;n[i+2]+=z;n[j]+=x;n[j+1]+=y;n[j+2]+=z;n[l]+=x;n[l+1]+=y;n[l+2]+=z;
  }
  for(let i=0;i<n.length;i+=3){let w=1/sqrt(n[i]**2+n[i+1]**2+n[i+2]**2+1e-19);n[i]*=w;n[i+1]*=w;n[i+2]*=w}
  return o
 }
 function point(o,i,x,y,z,col,alpha=1){
  const j=i*3,k=i*4;o.p[j]=x;o.p[j+1]=y;o.p[j+2]=z;
  o.c[k]=col[0];o.c[k+1]=col[1];o.c[k+2]=col[2];o.c[k+3]=alpha
 }
 const indices={};
 function grid(name,u,v,kind,reverse=false){
  const id=[u,v,reverse].join('/');let idx=indices[id];
  if(!idx){
   idx=indices[id]=new Uint16Array(u*v*6);let k=0;
   for(let j=0;j<v;j++)for(let i=0;i<u;i++){
    let a=j*(u+1)+i,b=a+1,c=a+u+1,d=c+1;if(reverse){let t=b;b=c;c=t}
    idx[k++]=a;idx[k++]=b;idx[k++]=c;idx[k++]=b;idx[k++]=d;idx[k++]=c;
   }
  }
  return Object.assign(entity(name,(u+1)*(v+1),idx,kind),{u,v})
 }
 function asset(name,data){
  let v=new DataView(data.buffer),num=v.getUint32(0,true),len=v.getUint32(4,true),p=new Int16Array(data.buffer,8,num*3),ao=data.subarray(8+num*6,8+num*7);
  let ix=new Uint16Array(data.buffer,8+num*7+num%2,len);
  let lower=['bottom','mandible','lowerGum'].includes(name),kind=['top','bottom'].includes(name)?'teeth':/Gum/.test(name)?'gums':'bone';
  let o=entity(name,num,ix,kind,lower);
  for(let i=0;i<num;i++){
   let x=p[i*3]/128,y=p[i*3+1]/128,z=p[i*3+2]/128,occ=ao[i]/250,col;
   if(kind==='bone')col=fill(blend([251,240,213],[148,128,102],sm(.04,.95,occ)*.98),1-.085*sm(-19,-78,z)-.07*sm(14,5,abs(y)));
   else if(kind==='teeth')col=fill(blend([255,253,240],[224,199,163],sm(2,12,abs(y))*.65),1-.55*occ-.17*sm(-6,-50,z));
   else col=fill(blend([232,146,137],[194,101,101],sm(5,18,abs(y))),1-.45*occ-.16*sm(-10,-50,z));
   if(name==='maxilla')x*=1-.095*sm(38,72,abs(x));
   if(name==='mandible'){let f=sm(-1,-44,y)*sm(10,64,abs(x));x*=1-.082*f;y+=16.1*f}
   point(o,i,x,y,z,col)
  }
  return normals(o)
 }
 const parts={};
 function curve(list,k){
  let i=Math.floor(clamp(k,0,list.length-1)),t=k-i,a=list[max(i-1,0)],b=list[i],c=list[min(i+1,list.length-1)],d=list[min(i+2,list.length-1)],v=new Array(b.length);
  for(let j=0;j<b.length;j++)v[j]=b[j]+.5*t*((c[j]-a[j])+t*((2*a[j]-5*b[j]+4*c[j]-d[j])+t*(3*(b[j]-c[j])+d[j]-a[j])));
  return v
 }

// Animated skin, tongue and palate
 // The two patches of the face join at the corners of the mouth.
 const shell=[239,209,181],lowerClay=[236,200,174],vermilion=[202,106,105],lowerRed=[220,129,122],innerRed=[142,67,77],crown=[245,219,194];
 const U=156,steps=3;
 function column(a,top,s,h){
  const sign=top?1:-1,sn=sin(a),co=max(0,cos(a)),x0=66*sn,ax=abs(x0);
  const width=s.wide,round=s.round,tuck=s.roll;
  let x=x0*(1+(width/25-1)*(1-sm(24,49,ax)));
  let u=abs(x)/width,lip=1-sm(.76,1.015,u),region=1-sm(.91,1.27,u);
  let cu=clamp(u),mid=1-cu*cu,soft=mid**.65,cup=bell(cu,.31,.19);
  const d=s.d,open=s.open,seam=mix(s.u,d,.44)+.65+1.2*sm(24,30,width);
  let hole=pow(max(0,1-clamp(cu/(.98-.552*round))**2),.75-.2*round);
  let edge=mix(seam,top?s.u:d,hole);
  const arc=(.38*cup-.45*bell(cu,0,.17)-.55*bell(cu,.79,.21))*soft*(1-round*.79);
  edge+=arc*(top?1:.7+.3*sm(6,0,s.u-d));
  if(!top)edge-=.47*hole*sm(0,4,s.u-d);
  let shared=mix(seam,-.75-5*open,sm(1,2.5,u));edge=mix(shared,edge,region);
  const fwd=8.6*round*soft,draw=sm(19,30,width);
  let base=-96+103.2*pow(co,.76)-5.8*bell(ax,26,13)+3*bell(ax,47,11);
  let profile=base+(1.65-2.3*draw)*lip+fwd;
  let thick=(top?5.8+.92*cup-.34*bell(cu,0,.2):7.7-1.2*tuck)*mid**.85*(1+.115*round-.13*draw)*lip;
  thick+=.82*sm(.96,.47,cu)*sm(.25,.85,round)*(top?1:.65);
  let inner=base-5.75*soft-.55*lip+fwd*.6,mou=top?0:tuck*soft,y=edge+(top?0:.51*mou);
  const rows=[];
  function add(xv,yv,zv,color,k=1){rows.push([xv,yv,zv,color[0]*k,color[1]*k,color[2]*k])}
  function lipRow(fr,y1,z1,shade,k=1){
   let by=mix(shared+sign*fr*8,y1,lip),bz=mix(base,z1,lip);
   let yz=top?[by,bz]:bend(by,bz,h,(.46*sm(25,80,ax)+.32*sm(4,26,-by))*(1-lip));
   if(!top){yz[0]+=sm(1,2,u)*open*fr*1.8;yz[1]-=soft*(.9+4.5*open)*fr}
   add(mix(x0,x,1-sm(.87,1.85,fr)),yz[0],yz[1],blend(shell,shade,lip),mix(1,k,lip))
  }
  const natural=top?vermilion:lowerRed,t0=sm(0,3,s.u-d);
  lipRow(0,y+sign*(.32*t0-.08)*soft,inner-(top?.28:.28+1.04*t0)*soft-2.3*mou,innerRed,.64);
  lipRow(.11,y,profile-3.35*soft-5.35*mou,blend(innerRed,natural,.4),.8+.1*t0);
  lipRow(.25,y+sign*.105*thick,profile+1.05*soft-6.2*mou,natural,.93);
  lipRow(.46,y+sign*.41*thick,profile+(top?2.35:2.65)*soft-4.55*mou,natural,.995);
  lipRow(.72,y+sign*.8*thick,profile+(top?1.4:1.35)*soft-2.52*mou,blend(natural,shell,.12));
  lipRow(.88,y+sign*.976*thick,profile+(.54-.64*Number(!top))*soft-1.66*mou,blend(natural,shell,.32));
  lipRow(.99,y+sign*1.075*thick,profile+(.03-.83*Number(!top))*soft-1.35*mou,blend(natural,shell,.83));
  function sheet(front,c=5,cheek=3){return -96+(96+front)*pow(co,.76)-c*bell(ax,25,13)+cheek*bell(ax,48,12)}
  if(top){
   let bow=bell(ax,5.2,2.9)-.42*bell(ax,0,3.55);
   const ys=rows[6][1],zs=rows[6][2];
   add(mix(x,x0,.17),mix(ys,21.9,.17),mix(zs,sheet(6.5,4,3.4)+bow*1.28,.47),shell);
   add(mix(x,x0,.56),mix(ys,21.9,.48),sheet(6,3,3.7)+1.11*bow+fwd*.15,shell);
   add(mix(x,x0,.84),mix(ys,21.9,.79),sheet(5.45,3.1,4.1)+.98*bow+fwd*.04,shell);
   for(let j=0;j<13;j++){
    const [yy,front,bridge,half,ala,crease,cn,cd]=[
     [21.9,5.8,1.15,5,.65,.1,0,0],[23.1,5.6,2.8,4.6,2.1,.5,.03,.7],[24.5,5.6,6.1,4.2,4.5,1.2,.27,1.2],
     [25.8,5.65,10.8,5.8,6.9,1.5,.83,4],[27,5.8,14.3,7.6,9,1.8,.94,5.3],[28.4,5.9,17.4,9.5,9,2.0,.55,4.2],
     [30.2,6,19.5,10.5,7.7,1.75,.08,1],[32.6,6,20.6,11.2,6.5,1.7,0,0],[35.3,5.9,20.6,11.4,5.6,1.5,0,0],
     [37.8,5.7,19.8,11.1,4.5,1.2,0,0],[40,5.4,18.25,10.5,3.3,.87,0,0],[42,5.2,16.2,10.2,2.3,.43,0,0],[43,5,15.3,10.15,1.7,.3,0,0]][j];
    const wing=bell(ax,13,4.9),nostril=bell(ax,8.7+.3*(j-3),3.7),trough=bell(ax,18.7,2);
    const f=sheet(front,3.2+1.6*sm(29,42,yy),4.1)+bridge*bell(ax,0,half)+ala*wing-1.07*crease*trough-cd*nostril;
    add(x0,yy+(2.1*wing+1.2*nostril-1.2*bell(ax,0,4))*bell(yy,26,6),f,blend(shell,[99,61,51],clamp(cn*nostril)),1-.05*trough*crease)
   }
  }else{
   let sulc=rows[6];
   for(let [yy,width0,front,crease,side,weight] of [
    [-11.7,65.75,6.25,5.4,3,.54],[-15.2,65.25,5.25,5.8,3,.86],[-19,64.5,6.1,6.25,3.4,1],
    [-24,63.5,8.15,6.4,3,1],[-29,62,9.1,6.2,2,1],[-34.5,60,8.3,6,1,1],
    [-39,58.5,6.7,5.8,0,1],[-43.2,55,3.3,5.4,0,1],[-46,50,-1,4.1,0,1],
    [-48.1,43,-10,2,0,1],[-48.9,36,-19,0,0,1],[-47,31,-31,0,0,1],[-43,24,-48,0,0,1],[-36,18,-73,0,0,1],[-30,0,-96,0,0,1]]){
    let rise=(4+14*sm(25,49,-yy))*sm(14,66,ax);
    let newP=bend(yy+rise,sheet(front,crease,side),h,1-.27*sm(44,66,ax));
    add(mix(x,width0*sn,weight),mix(sulc[1],newP[0],weight),mix(sulc[2],newP[1],weight),blend(shell,lowerClay,sm(7,32,-yy)))
   }
  }
  const lateral=sm(16,34,ax);
  if(lateral>0){
   let seamY=mix(seam,-7.5*open,sm(19,61,ax)),side=sm(36,66,ax);
   let baseZ=-98+105*pow(co,.77)-5.9*bell(ax,25,12)+1.6*bell(ax,49,12),X=mix(x,sn*(68.9+.5*sm(21,52,ax)),sm(20,50,ax));
   let cornerP=[X,seamY,baseZ-2.7*open*sm(20,47,ax)];
   let sideShape=top?[cornerP,[X+sn*.9,mix(seamY,43,.34),baseZ+.25*co],[X+sn*2.1,27,baseZ+2.3*co+2.2*bell(ax,31,12)],[X+sn*2.8,39,baseZ+1.3*co+3.7*bell(ax,36,13)],[X+sn*2.8,43,baseZ+1.3*co+3.7*bell(ax,36,13)]]:[cornerP];
   if(!top)for(let [r,y,z] of [[69,-15,baseZ-1.65*co],[67.6,-25+2*side,baseZ-3.6*co],[65.2,-36+4*side,baseZ-7*co],[62.8,-44+5*side,baseZ-14*co],[59,-47.5+4.1*side,-99+72*pow(co,.92)],[54,-46+3.7*side,-99+58*co],[47,-43+4*side,-99+44*co],[38,-40+4*side,-99+30*co],[26,-36,-99+16*co],[0,-34,-99]])sideShape.push([sn*r,...bend(y,z,h)]);
   let ts=top?[0,.085,.162,.251,.342,.425,.51,.64,.89,1.19,1.45,1.56,1.68,1.79,1.9,2.05,2.2,2.42,2.64,2.88,3.14,3.51,4]:[0,.134,.265,.388,.507,.621,.737,.86,1.04,1.32,1.83,2.3,2.8,3.3,3.8,4.4,5,5.7,6.5,7.5,8.7,10];
   for(let k=0;k<rows.length;k++){
    let r=rows[k],q=curve(sideShape,ts[k]);
    for(let i=0;i<3;i++)r[i]=mix(r[i],q[i],lateral);
    if(!k&&ax>=25)for(let i=0;i<3;i++)r[i]=cornerP[i];
    if(!top){
     let F=sm(-2,-46,h.c*(r[1]-h.ty)+h.sn*(r[2]-h.tz))*sm(7,63,abs(r[0]));
     r[0]*=1-.135*F;r[1]+=h.c*16*F;r[2]+=h.sn*16*F
    }
   }
  }
  return rows
 }
 function face(s,h,view,opacity){
  let meshes=[],stride=(U+1)*3;
  for(const top of [true,false]){
   let N=steps*(top?22:21),surf=grid(top?'Upper face':'Chin',U,N,'skin',!top);surf.fade=view==='cut'||opacity<1;
   for(let i=0;i<=U;i++){
    let a=(i/U-.5)*PI,rows=column(a,top,s,h);
    for(let j=0;j<=N;j++){
     let [x,y,z,r,g,b]=curve(rows,j/steps);
     let weight=(1-sm(26,33,abs(66*sin(a))))*(1-sm(5.45,7.5,j/steps));
     let fade=view==='cut'?clamp(sm(15,40,x)*1.65*(1-.97*sm(17,43,y)*sm(-41,8,z))):0;
     let alpha=mix(opacity,sm(0,.24,opacity),weight)*(1-fade*(1-weight));
     if(view==='cut')alpha*=top?sm(-55,-19,z):sm(-40,-20,z);
     let tone=(1-.085*bell(x,0,16)*bell(y,21,4.1))*(1-.07*bell(x,0,20)*bell(j/steps,8,1.7)*(top?0:1))*(1-.155*bell(abs(x),s.wide,.105*s.wide)*bell(y+2+9*s.open,0,4.6));
     point(surf,j*(U+1)+i,x,y,z,[r*tone,g*tone,b*tone],alpha)
    }
   }
   let p=surf.p,p2=p.slice();
   for(let rep=0;rep<6;rep++){
    for(let j=1;j<N;j++)for(let i=1;i<U;i++){
     let k=j*stride+i*3,f=.36*sm(11,29,abs(p[k]))*(1-.79*sm(48,61,abs(p[k])))+.105;
     for(let d=0;d<3;d++,k++)p2[k]=p[k]*(1-f*1.8)+f*(.6*(p[k+3]+p[k-3])+.3*(p[k+stride]+p[k-stride]))
    }
    p.set(p2)
   }
   meshes.push(surf)
  }
  let [sa,sb]=meshes;
  for(let i=0;i<=U;i++){
   let yi=abs(sin((i/U-.5)*PI)*66),reach=sm(22,33,yi),len=13;
   for(let d=0;d<3;d++){
    const ix=i*3+d,delta=stride*len;
    if(reach){
     const a=sa.p[ix+delta],b=sb.p[ix+delta],m=(sa.p[ix+delta+stride]-sa.p[ix+delta-stride])*len,n=(sb.p[ix+delta-stride]-sb.p[ix+delta+stride])*len;
     for(let j=-len+1;j<len;j++){
      const t=.5+.5*j/len,v=(1-t)**2*((1+2*t)*b+t*n)+t*t*((3-2*t)*a-(1-t)*m);
      let ind=ix+stride*abs(j);
      if(j>=0)sa.p[ind]=mix(sa.p[ind],v,reach);
      if(j<=0)sb.p[ind]=mix(sb.p[ind],v,reach)
     }
    }
    if(yi>24.75-12.9*s.round||s.u-s.d<.1)sa.p[ix]=sb.p[ix]=.5*(sa.p[ix]+sb.p[ix])
   }
  }
  normals(sa);normals(sb);
  for(let i=0;i<=U;i++)if(abs(sin((i/U-.5)*PI)*66)>26)for(let j=i*3;j<i*3+3;j++)sa.n[j]=sb.n[j]=(sa.n[j]+sb.n[j])*.5;
  let cap=grid('Upper rim',U,12,'lid'),r0=sa.v*(U+1);
  for(let i=0;i<=U;i++)for(let j=0;j<=12;j++){
   let x=sa.p[(r0+i)*3],z=mix(sa.p[(r0+i)*3+2],-98,j/12);
   point(cap,i+j*(U+1),x,43-.2*sm(0,1,j),z,blend(shell,crown,sm(0,.6,j/12)),opacity*(view==='cut'?(1-sm(12,34,x))*(1-sm(-16,-41,z)):1))
  }
  cap.fade=sa.fade;meshes.push(normals(cap));
  for(let sign of (view==='cut'?[-1]:opacity>.99?[-1,1]:[])){
   let ret=grid('Inner lip',20,38,'wall');
   for(let j=0;j<=38;j++){
    let t=j/38,surf=t<=.5?sa:sb,idx=U/2+sign*(19-abs(19-j)),sx=surf.p[3*idx],sy=surf.p[3*idx+1],sz=surf.p[3*idx+2];
    for(let k=0;k<=20;k++){
     let v=k/20,iz=mix(sz-.02,-27,v),ix=mix(sx,sign*33,v),iy=mix(sy,mix(11,bend(-14,iz,h)[0],t),v);
     point(ret,j*21+k,ix,iy,iz,blend([111,53,63],[79,41,53],v))
    }
   }
   meshes.unshift(normals(ret))
  }
  return meshes
 }
 function tongueCurve(s,h){
  let t=s.tip,r=s.reach,arch=s.mid,b=s.root,front=sm(-6,9,r),up=sm(-6,9,t);
  const [fy,fz]=bend(-20,-18,h),[by]=bend(-25,-51,h),low=min(fy,t-4.2),rt=min(r-10,fz);
  const tongue=[[by+2,-69,by+1.9,-69.2,.01],[-11-s.open*8,-71,by,-59,13.4],[b-4,-64,mix(by,fy,.24),-49,18.8],[b,-53,mix(by,fy,.41),-43,20],[mix(b,arch,.55)+.87,-42,fy,-35,19],[arch,-32.8,fy,-28,17.8],
   [mix(arch,t,.32)-1.6*up,mix(-32,r,.34),low,rt-3,15.1],
   [mix(arch,t,.68)-1.4*up,mix(-32,r,.61),mix(low,t-6,.31),min(rt+.25*(r-rt),r-10),13.8],
   [mix(t+2.44,arch,.16)-1.18*up,r-6,mix(t-6,low,.17),r-7,12.4-2.5*up],
   [t+1.95-.74*up,r-2.65,t-3.9,r-3.15,9.65-1.2*up],[t+1.09-.34*up,r-.69,t-1.92,r-.78,5.05],[t,r,t-.01,r,.01]];
  const blade=[[mix(arch,t,.2)+1.61,-20,fy,-23,15.8],[t+2.79,r-18,t-14.9,r-24.7,13.5],[t+3.03,r-10,t-4.35,r-19.4,12.75],[t+2.68,r-4.7,t-3.47,r-10.8,11.9],[t+1.68,r-1.17,t-2.63,r-2.05,8.36]];
  for(let i=0;i<5;i++)for(let j=0;j<5;j++)tongue[i+6][j]=mix(tongue[i+6][j],blade[i][j],front);
  return tongue
 }
 function roof(){
  let o=grid('Palate',52,52,'gums'),pts=[[10,-5,15],[8.55,-9.5,16],[9.5,-14,18],[12.8,-22,21.5],[14.2,-35,24.5],[14.6,-45,25],[13.1,-53,24.5],[11,-60,22],[7,-66,19],[5.9,-67,18],[10.9,-68,17],[16.5,-57,24],[17,-36,25],[16,-21,22],[14,-7,16],[10,-5,15]];
  for(let j=0;j<=52;j++){
   let [y,z,w]=curve(pts,j/52*(pts.length-1));
   for(let i=0;i<=52;i++){
    let a=i/26-1;point(o,j*53+i,w*a,y-(y-7.65)*a*a-.29*bell(z,-16,6)*cos(z*1.5),z-6.1*a*a*sm(-38,-8,z),blend([213,132,125],[151,78,88],sm(-15,-76,z)))
   }
  }
  return normals(o)
 }
 const palate=roof();
 function world(s,view,opacity=1){
  let h=hinge(s),cp=tongueCurve(s,h),M=72,N=55,tongue=grid('Tongue',M,N,'tongue');
  const shade=(view==='skin'?opacity:0)*(.43+.29*s.round+.235*sm(17,3,s.u-s.d));
  for(let j=0;j<=N;j++){
   let k=j/5,[yt,zt,yb,zb,w]=curve(cp,k);
   for(let i=0;i<=M;i++){
    let a=i/M*PI*2,tx=sin(a),top=.5+.5*cos(a),center=bell(tx,0,.142)*bell(k,6,2.35)*top;
    let yy=mix(yb,yt,top)-center*(1.05+1.15*sm(27,29,s.wide))*(1-.81*sm(-6,9,s.reach));
    let zz=mix(zb,zt,top)-tx*tx*1.22*bell(k,8.6,1.1);
    let tone=blend([221,118,118],[162,72,89],.92*sm(8,-63,zz)+.25*center);
    tone=blend(tone,[58,25,41],shade*sm(6,-21,zz));
    point(tongue,j*(M+1)+i,tx*w,yy,zz,fill(tone,(.69+.31*top)*(1-.11*center)*(1-.024*cos(2*yy+3*zz+2.8*w*tx)*cos(3.2*zz-3.2*tx*w))))
   }
  }
  let list=[view==='skull'?parts.cranium:parts.maxilla,parts.mandible,parts.top,parts.bottom,parts.upperGum,parts.lowerGum,palate,normals(tongue)];
  if(view!=='skull'){
   let wall=grid('Throat',62,10,'wall'),path=view==='cut'?[[40,-58],[29,-80],[12,-81],[0,-82],[-18,-74],[-26,-63],[-32,-53],[-31,-40],[-26,-29],[-22,-17],[-18,-9],[-16,-3]]:[[34,-18],[37,-34],[36,-47],[32,-57],[22,-72],[0,-78],[-22,-72],[-32,-57],[-36,-47],[-37,-34],[-34,-18]];
   for(let i=0;i<=62;i++){
    let [x,z]=curve(path,i/62*(path.length-1)),[bot,xz]=bend(-27,z,h);
    for(let j=0;j<=10;j++)point(wall,j*63+i,x,mix(bot,14,j/10),mix(xz,z,j/10),blend([108,60,64],[77,43,58],sm(0,40,-z)))
   }
   list.push(normals(wall));if(opacity>0)list.push(...face(s,h,view,opacity))
  }
  return list
 }

// Camera and software renderer
 function camera(w,h,mode,yaw=-50,pitch=4,span=145,zoom=1,px=0,py=0){
  let zy=mode==='skull'?43:-11,zz=mode==='skull'?-90:mode==='section'?-35:mode==='cut'?-43:-36;
  let ca=cos(yaw*PI/180),sa=sin(yaw*PI/180),ce=cos(pitch*PI/180),se=sin(pitch*PI/180),scale=min(w/1.37,h)*zoom/span;
  const r=[ca,0,sa,sa*se,ce,-ca*se,-sa*ce,se,ca*ce];
  const cx=w*(.5+px)-scale*r[2]*zz,cy=h*(.5+py)+scale*(r[4]*zy+r[5]*zz);
  return {r,cx,cy,scale,w,h,project:(x,y,z)=>[cx+scale*(r[0]*x+r[2]*z),cy-scale*(r[3]*x+r[4]*y+r[5]*z)]}
 }
 const matK={bone:3,skin:4,gums:5,teeth:7,tongue:6,wall:0,lid:3};
 function drawCPU(objects,cam,H,buffer){
  const {r,cx,cy,scale,w,h}=cam,depth=new Float32Array(w*h).fill(-1000);
  for(const o of objects){
   const {p,n,c,idx}=o,N=p.length/3,sh=matK[o.kind]||0;
   let t=o.cache||(o.cache=new Float32Array(N*7));
   const co=o.lower?H.c:1,si=o.lower?H.sn:0,ty=o.lower?H.ty:0,tz=o.lower?H.tz:0;
   for(let i=0;i<N;i++){
    let j=i*3,k=i*7,l=i*4;
    let X=p[j],Y=p[j+1]*co-p[j+2]*si+ty,Z=p[j+1]*si+p[j+2]*co+tz;
    t[k]=cx+scale*(r[0]*X+r[2]*Z);t[k+1]=cy-scale*(r[3]*X+r[4]*Y+r[5]*Z);t[k+2]=r[6]*X+r[7]*Y+r[8]*Z;
    let nx=n[j],ny=n[j+1]*co-n[j+2]*si,nz=n[j+1]*si+n[j+2]*co;
    let a=r[0]*nx+r[2]*nz,b=r[3]*nx+r[4]*ny+r[5]*nz,d=r[6]*nx+r[7]*ny+r[8]*nz;
    if(d<0){a=-a;b=-b;d=-d}
    let light=clamp((-.48*a+.68*b+.55*d+.42)/1.42);
    let edge=(1-d)**3,f=clamp(.92*a+.32*b-.26*d),shine=pow(max(0,-.255*a+.36*b+.897*d),22)*sh;
    let L=.61+.416*light+.135*f+.041*b;
    t[k+3]=c[l]*L+edge*14+shine*2.2;t[k+4]=c[l+1]*(L-.01)+edge*19+shine*2.5;t[k+5]=c[l+2]*(L-.022)+9*(1-light)+edge*24+shine*3;
    t[k+6]=o.fade?c[l+3]:1
   }
   for(let j=0;j<idx.length;j+=3){
    let i=idx[j]*7,m=idx[j+1]*7,l=idx[j+2]*7;
    let x=t[i],y=t[i+1],x2=t[m],y2=t[m+1],x3=t[l],y3=t[l+1],dx=x2-x,dy=y2-y,ux=x3-x,uy=y3-y;
    let det=dx*uy-ux*dy;if(abs(det)<.0001)continue;
    if(o.fade&&det>0&&o.kind==='skin'&&p[idx[j]*3]<-11)continue;
    let x0=max(0,Math.ceil(min(x,x2,x3))),x1=min(w-1,Math.floor(max(x,x2,x3))),y0=max(0,Math.ceil(min(y,y2,y3))),y1=min(h-1,Math.floor(max(y,y2,y3)));
    let du=uy/det,dv=-dy/det,eu=-ux/det,ev=dx/det;
    for(let py=y0;py<=y1;py++){
     let u=(x0-x)*du+(py-y)*eu,v=(x0-x)*dv+(py-y)*ev,q=py*w+x0;
     for(let px=x0;px<=x1;px++,u+=du,v+=dv,q++){
      let a=1-u-v;if(u<-.00001||v<-.00001||a<-.00001)continue;
      let z=a*t[i+2]+u*t[m+2]+v*t[l+2];if(z<depth[q])continue;
      let alpha=o.fade?clamp(a*t[i+6]+u*t[m+6]+v*t[l+6]):1;
      if(alpha<.002)continue;
      let b=q*4,old=buffer[b+3]/255*(1-alpha),eta=alpha/(alpha+old);
      buffer[b]=mix(buffer[b],a*t[i+3]+u*t[m+3]+v*t[l+3],eta);
      buffer[b+1]=mix(buffer[b+1],a*t[i+4]+u*t[m+4]+v*t[l+4],eta);
      buffer[b+2]=mix(buffer[b+2],a*t[i+5]+u*t[m+5]+v*t[l+5],eta);
      buffer[b+3]=(alpha+old)*255;depth[q]=z
     }
    }
   }
  }
 }

// Accelerated renderer
 // WebGL 2 surface lighting with a depth map. The software renderer remains available on older devices.
 function GPU(canvas){
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
  if(!gl)return null;
  const vs=`#version 300 es
  precision highp float;
  layout(location=0) in vec3 pos;
  layout(location=1) in vec3 nrm;
  layout(location=2) in vec4 col;
  uniform mat3 r;
  uniform vec4 jaw;
  uniform vec4 vp;
  uniform vec2 size;
  uniform bool isShadow;
  uniform float alpha;
  out vec4 dye;
  out vec3 N;
  out vec3 shade;
  out float X;
  void main(){
    mat3 hinge=mat3(1.,0.,0.,0.,jaw.x,jaw.y,0.,-jaw.y,jaw.x);
    vec3 p=r*(hinge*pos+vec3(0.,jaw.zw));
    N=r*hinge*nrm;
    X=pos.x;
    dye=vec4(col.rgb/255.,mix(1.,col.a,alpha));
    vec3 sun=normalize(vec3(-.42,.72,.67));
    vec3 u=normalize(cross(vec3(0.,1.,0.),sun));
    vec3 v=cross(sun,u);
    vec3 sh=vec3(dot(p,u),dot(p,v),-dot(p,sun))/218.;
    shade=sh*.5+.5;
    vec2 coords=p.xy*vp.z+vp.xy;
    if(isShadow)gl_Position=vec4(sh,1.);
    else gl_Position=vec4(coords*2./size-1.,-p.z/320.,1.);
  }`;
  const fs=`#version 300 es
  precision highp float;
  precision highp sampler2D;
  uniform sampler2D shadowMap;
  in vec4 dye;
  in vec3 N;
  in vec3 shade;
  in float X;
  uniform float spec;
  uniform bool isShadow;
  uniform bool backMask;
  out vec4 frag;
  float shadow(){
    float s=0.;
    vec2 off=vec2(.00056,.00048);
    mat2 rot=mat2(-.737,.675,-.675,-.737);
    for(int i=0;i<14;i++){
      vec2 q=off*sqrt(1.+float(i))*1.48;
      float d=(shade.z-texture(shadowMap,shade.xy+q).x)*436.;
      s+=smoothstep(1.15+length(q)*390.,3.9+length(q)*480.,d);
      off=rot*off;
    }
    return s/14.;
  }
  void main(){
    if(dye.a<.007 || (backMask && !gl_FrontFacing && X< -11.))discard;
    if(isShadow){if(dye.a<.67)discard;frag=vec4(1.);return;}
    vec3 n=normalize(N);
    if(n.z<0.)n=-n;
    float light=clamp((dot(n,vec3(-.48,.68,.55))+.42)/1.42,0.,1.);
    float rim=pow(clamp(1.-n.z,0.,1.),3.);
    float fill=clamp(dot(n,vec3(.92,.32,-.26)),0.,1.);
    float sh=shadow();
    float sp=pow(max(0.,dot(n,vec3(-.255,.36,.897))),29.)*spec*(1.-.77*sh);
    float L=.617+.417*light+.135*fill+.046*n.y;
    vec3 lit=dye.rgb*vec3(L,L-.01,L-.022)+vec3(0.,0.,.035)*(1.-light);
    lit+=rim*vec3(.055,.074,.091)+sp*vec3(.0086,.0097,.0115);
    lit*=1.-sh*vec3(.168,.188,.178);
    frag=vec4(lit,dye.a);
  }`;
  const pr=gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
   const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
   gl.attachShader(pr,shader);gl.deleteShader(shader)
  }
  gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr));gl.useProgram(pr);
  let u={};for(let k of ['r','jaw','vp','size','alpha','backMask','spec','isShadow','shadowMap'])u[k]=gl.getUniformLocation(pr,k);
  let cache=[],smSize=1024,depth=gl.createTexture(),fb=gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D,depth);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,smSize,smSize,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
  for(let k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);
  for(let k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth,0);
  gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Shadow buffer unavailable');
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  gl.uniform1i(u.shadowMap,0);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
  gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  return function(scene,cam,H){
   let {r,w,h,cx,cy,scale}=cam;
   gl.uniformMatrix3fv(u.r,false,[r[0],r[3],r[6],r[1],r[4],r[7],r[2],r[5],r[8]]);
   gl.uniform2f(u.size,w,h);gl.uniform4f(u.vp,cx,h-cy,scale,0);
   for(let i=0;i<scene.length;i++){
    let obj=scene[i],q=cache[i];
    if(!q){
     q=cache[i]={vao:gl.createVertexArray(),buf:[0,1,2,3].map(()=>gl.createBuffer())};gl.bindVertexArray(q.vao);
     for(let a=0;a<3;a++){
      gl.bindBuffer(gl.ARRAY_BUFFER,q.buf[a]);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,a===2?4:3,gl.FLOAT,false,0,0)
     }
     gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,q.buf[3])
    }
    if(q.obj===obj)continue;gl.bindVertexArray(q.vao);
    for(let a=0;a<3;a++){gl.bindBuffer(gl.ARRAY_BUFFER,q.buf[a]);gl.bufferData(gl.ARRAY_BUFFER,[obj.p,obj.n,obj.c][a],gl.DYNAMIC_DRAW)}
    if(q.obj?.idx!==obj.idx)gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,obj.idx,gl.DYNAMIC_DRAW);
    q.obj=obj
   }
   for(let shadow of [true,false]){
    gl.uniform1i(u.isShadow,+shadow);gl.bindTexture(gl.TEXTURE_2D,shadow?null:depth);
    gl.bindFramebuffer(gl.FRAMEBUFFER,shadow?fb:null);gl.viewport(0,0,shadow?smSize:w,shadow?smSize:h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    if(shadow)gl.disable(gl.BLEND);else gl.enable(gl.BLEND);
    for(let i=0;i<scene.length;i++){
     let obj=scene[i];
     if(obj.lower)gl.uniform4f(u.jaw,H.c,H.sn,H.ty,H.tz);else gl.uniform4f(u.jaw,1,0,0,0);
     gl.uniform1f(u.alpha,obj.fade?1:0);gl.uniform1f(u.spec,matK[obj.kind]||0);gl.uniform1i(u.backMask,+(obj.fade&&obj.kind==='skin'));
     gl.bindVertexArray(cache[i].vao);gl.drawElements(gl.TRIANGLES,obj.idx.length,gl.UNSIGNED_SHORT,0)
    }
   }
  }
 }

// Midline diagram
 // A moving midline section, sampled from the same face and tongue curves as the model.
 function diagram(ctx,cam,s,h,clear=true){
  const {w,h:H,cx,cy,scale}=cam;if(clear)ctx.clearRect(0,0,w,H);ctx.save();
  ctx.translate(cx,cy);ctx.scale(scale,scale);
  function grad(y,end,...colors){let g=ctx.createLinearGradient(0,y,0,end);colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g}
  function path(d,color,stroke,width=.35){
   const p=new Path2D(d);
   if(color){ctx.fillStyle=color;ctx.fill(p)}
   if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke(p)}
  }
  const original=(y,z)=>[-z,-y],hinged=(y,z)=>original(...bend(y,z,h));
  function trace(pts,start=0,end=pts.length-1,reverse=false){
   let p=[],a=Math.round(start*7),b=Math.round(end*7);
   for(let k=a;k<=b;k++){let [x,y,z]=curve(pts,(reverse?b-k+a:k)/7);p.push((-z).toFixed(3)+' '+(-y).toFixed(3))}
   return p.join(' L')
  }
  const a=column(0,true,s,h),b=column(0,false,s,h),tong=tongueCurve(s,h);
  const dark=grad(-32,42,'#865a60','#552f41','#8c525c'),cut='#bd8b7c',bone=grad(-29,-12,'#f6e6c8','#fffaed');
  const pt=(y,z)=>hinged(y,z).join(' '),chin=trace(b,0,17),nose=trace(a,0,a.length-1,true),back=hinged(-38,-58),rear=hinged(-30,-70);
  path('M3 -12 Q12 -28 20 -31 L69 -43 L93 -43 Q97 -42 97 -36 L94 11 Q92 29 '+rear.join(' ')+' L'+back.join(' ')+' L'+pt(-31,-13)+' Q'+pt(-15,-15)+' '+pt(-6,-6)+' L4 0 Z',dark);
  path('M'+nose+' Q-1 -8 7 -10 C17 -13 41 -18 54 -13 Q67 -10 67 -5 C70 -1 73 -6 69 -12 Q65 -20 62 -22 Q71 -33 76 -43 Z',grad(-43,1,'#f4d6b7','#eab79e','#d68b83'),cut);
  path('M -5 -43 L76 -43 Q70 -37 67 -33 Q63 -26 53 -25 L9 -24 Q0 -25 -5 -29 Q-12 -35 -5 -43 Z',grad(-44,-22,'#b17972','#9d6564'));
  path('M-3 -43 Q7 -35 16 -36 C25 -36 32 -40 52 -37 Q58 -34 45 -33 L21 -32 Q9 -30 -4 -33 Z','#e5ae96');
  path('M6 -27 Q15 -29 34 -29 T61 -30 C53 -23 31 -24 21 -24 Q9 -24 6 -27','#efb7a1');
  path('M80 -43 L94 -43 Q98 -43 98 -36 L95 13 Q94 25 '+rear.join(' ')+' L'+pt(-34,-64)+' C84 28 88 16 88 1 Q87 -27 80 -43 Z',grad(-43,40,'#e8b39b','#d08c7f'),cut);
  path('M1 -14 Q-1 -20 7 -22 C21 -21 44 -23 57 -23 L52 -17 C36 -19 20 -17 11 -13 L7 -9 Z',bone,'#c5977f');
  path('M0 -6 Q1 -12 0 -14 Q7 -15 11 -13 C23 -19 43 -18 54 -16 C68 -14 74 -3 69 -3 Q67 -3 66 -7 C58 -15 31 -16 17 -11 Q12 -9 9 -8 Q6 -6 0 -6',grad(-17,-3,'#e7a39b','#cc7472'),'#ac6466');
  path('M0 0 Q-1 -6 1 -12 Q3 -18 6 -20 C8 -17 6 -9 5 -7 L1.6 -.25 Q.95 .25 0 0 Z',grad(-19,0,'#e9d4ad','#fffdf3','#fff8e6'),'#b59074');
  path('M'+trace(a,0,6.5,true)+' Q-.8 -5 -2 -9 Z',grad(-11,3,'#d57971','#ac4e5d'));
  path('M'+chin+' Q'+pt(-47,-50)+' '+back.join(' ')+' L'+rear.join(' ')+' Q'+pt(-27,-59)+' '+pt(-26,-39)+' Q'+pt(-17,-14)+' '+pt(-6,-8)+' Q'+pt(-8,-1)+' '+trace(b,0,0)+' Z',grad(3,55,'#d98479','#edb69b','#edc7a9'),cut);
  ctx.save();ctx.translate(-h.tz,-h.ty);ctx.rotate(-Math.atan2(h.sn,h.c));
  path('M4 10 Q2 15 1 22 C-1 32 -1 41 10 42 Q19 44 24 39 L28 32 Q14 30 16 14 L12 10 Z',grad(12,43,'#eedcb7','#fbf2db','#ead1a7'),'#ba906f');
  path('M2 8 Q1 11 2 15 Q6 11 16 16 Q17 9 9 5 Z','#da827c','#bc6969');
  path('M3 .4 Q2.4 7 6 12 Q8 17 11 20 C13 16 10 9 8 6 L4.8 .65 Q4 .1 3 .4 Z',grad(1,21,'#fffdf1','#fffaed','#ead3aa'),'#b59074');
  ctx.restore();
  path('M'+trace(b,0,6.1)+' Q'+pt(-12,-1)+' '+trace(b,0,0)+' Z',grad(s.d*-1,9-s.d,'#b35361','#db7873'));
  let top=[],base=[];
  for(let i=0;i<=(tong.length-1)*10;i++){let [y,z,b,d]=curve(tong,i/10);top.push([-z,-y]);base.unshift([-d,-b])}
  const tp='M'+top.join(' L')+' L'+base.join(' L')+' Z';
  path(tp,grad(-12,42,'#ef9b91','#d86a71','#ad4e62'),'#993f53',.47);
  ctx.save();ctx.clip(new Path2D(tp));
  path('M'+top.slice(7,95).map(p=>[p[0],p[1]+1.32]).join(' L'),null,'rgba(255,224,192,.48)',.58);
  for(let i=0;i<11;i++){let p=top[17+i*6];path('M'+p[0]+' '+(p[1]+4)+' Q'+(p[0]+3)+' '+(p[1]+11)+' 52 39',null,'rgba(255,219,189,.15)',.42)}
  ctx.restore();ctx.restore()
 }

// Controls and export
 const $=id=>root.getElementById(id), all=s=>[...root.querySelectorAll(s)];
 const icon=k=>'<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><use href="#ic-'+k+'"/></svg>';
 const pressed=(el,f)=>el.setAttribute('aria-pressed',String(f));
 const angles={front:0,three:-50,side:-90},view={yaw:-50,pitch:4,zoom:1,x:0,y:0},reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let stage=$('stage'),canvas=$('model'),paper=$('drawing'),lbl=$('labels'),gl=null,mode='cut',opacity=1,labels=true,sound='ah',state=pose(sound),edited=false,tween=null,pending=false,dirty=true,changed=true,objects=[],plan=[],playing=false,index=-1,elapsed=0,loop=false,speed=1,last=0,total=0,voice;
 const pointers=new Map();
 function queue(){if(!pending){pending=true;requestAnimationFrame(tick)}}
 function schedule(morph=false){dirty=true;changed=changed||morph;queue()}
 function reset(key){
  key=key||(mode==='section'?'side':mode==='skin'?'front':'three');
  Object.assign(view,{yaw:angles[key],pitch:key==='three'?4:0,x:0,y:0,zoom:1});
  for(let b of all('[data-angle]'))pressed(b,b.dataset.angle===key);schedule()
 }
 function setLayer(m){
  mode=m;for(let b of all('[data-mode]'))pressed(b,b.dataset.mode===m);
  $('surface').hidden=m==='skull'||m==='section';$('angles').hidden=$('hint').hidden=$('shade').hidden=canvas.hidden=m==='section';
  paper.hidden=$('sectionNote').hidden=m!=='section';
  if(!$('surface').hidden&&!opacity){$('opacity').value=100;$('opacity').oninput()}
  reset();schedule(true)
 }
 function cameraFor(w,h){
  const full=mode==='skull',sec=mode==='section',padH=min(76,h*.145),padW=w<630?26:55;
  const ratio=min((w-padW*2)/(full?225:sec?151:193),(h-padH*1.76)/(full?235:sec?146:144));
  return camera(w,h,mode,view.yaw,view.pitch,min(w/1.37,h)/max(.01,ratio),view.zoom,view.x-(mode==='cut'?.043:mode==='skin'&&view.yaw<-10?.034:0),view.y)
 }
 function scaleCamera(c,d){return {...c,w:Math.round(c.w*d),h:Math.round(c.h*d),cx:c.cx*d,cy:c.cy*d,scale:c.scale*d}}
 function resize(cv,w,h){if(cv.width!==w)cv.width=w;if(cv.height!==h)cv.height=h}
 function marks(ctx,c,s,H){
  const {w,h}=c;if(w<310)return;
  const jaw=(x,y,z)=>[x,...bend(y,z,H)];
  let names;
  if(mode==='section')names=[['Lips',[0,s.u+2,8+s.round*8],-1,.34],['Incisors',[0,-.05,-1],-1,.63,1],['Palate',[0,14,-39],1,.24],['Tongue',[0,s.mid-5,-34],1,.49],['Lower jaw',jaw(0,-27,-9),1,.75]];
  else if(mode==='skin'&&opacity>.56)names=[['Upper lip',[8,s.u+3,9+s.round*7],-1,.33],['Lower lip',[8,s.d-3,8+s.round*7-s.roll*4],-1,.67],['Chin',jaw(13,-30,4),1,.68],['Nose',[10,33,18],1,.31,1]];
  else if(mode==='skull')names=[['Cranium',[39,95,-40],1,.27],['Upper jaw',[16,15,-10],-1,.55],['Incisors',[5,3,-1],-1,.72,1],['Mandible',jaw(48,-20,-51),1,.7]];
  else{
   names=[['Upper jaw',[35,23,-28],1,.27],['Lower jaw',jaw(45,-23,-50),1,.731]];
   names.push(opacity>.1&&mode==='cut'?['Lips',[9,s.u+2.55,9+s.round*6],-1,.37]:['Incisors',[5,3,-1],-1,.36]);
   if(view.yaw>-71&&view.yaw<-22&&s.open>.46)names.push(['Tongue',[15,s.mid-3,-31],1,.49,1]);
   if(s.open>.21||opacity<.35)names.push(['Teeth',jaw(18,-3,-12),-1,.68,1])
  }
  let wide=w>640;ctx.font='700 '+(w>900?15:w>600?14:12.5)+'px system-ui,sans-serif';ctx.textBaseline='middle';ctx.lineJoin='round';ctx.lineCap='round';
  for(let [name,pos,side,y,extra] of names){
   const [x0,y0]=c.project(...pos);
   if((!wide&&extra)||x0<6||x0>w-6||y0<38||y0>h-40)continue;
   let target=clamp(h*y,80,h-80),pad=wide?27:12,tw=ctx.measureText(name).width;
   if(side>0&&abs(target-h*.5)<62)target=h*.5;
   let end=side<0?pad+tw+9:w-(abs(target-h*.5)<70?(wide?68:46):pad)-tw-9;
   if((end-x0)*side<18)continue;
   ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(end-side*min(38,abs(end-x0)*.44),target);ctx.lineTo(end,target);
   ctx.strokeStyle='rgba(255,255,255,.7)';ctx.lineWidth=2.6;ctx.stroke();ctx.strokeStyle='#567880';ctx.lineWidth=1.05;ctx.stroke();
   ctx.fillStyle='#087d74';ctx.strokeStyle='white';ctx.lineWidth=1.65;ctx.beginPath();ctx.arc(x0,y0,3.9,0,2*PI);ctx.fill();ctx.stroke();
   ctx.textAlign=side<0?'right':'left';ctx.fillStyle='#2c4b53';ctx.lineWidth=3.2;ctx.strokeStyle='#f1f8f8';ctx.strokeText(name,end+9*side,target+.5);ctx.fillText(name,end+9*side,target+.5)
  }
 }
 function render(exporting=false){
  let w=stage.clientWidth,h=stage.clientHeight;if(!(w&&h))return;
  let sec=mode==='section',motion=tween||playing||pointers.size;
  let d=exporting?min(3,2400/max(w,h)):min(2100/max(w,h),gl||sec||!motion?clamp(devicePixelRatio,1.45,2):.81);
  const c=cameraFor(w,h),cam=scaleCamera(c,d),H=hinge(state);
  let dest=exporting?document.createElement('canvas'):sec?paper:canvas;
  resize(dest,cam.w,cam.h);
  let ctx=exporting||sec||!gl?dest.getContext('2d'):null;
  if(exporting){ctx.fillStyle='#f2f8f8';ctx.fillRect(0,0,cam.w,cam.h)}
  if(sec)diagram(ctx,cam,state,H,!exporting);
  else{
   if(changed)objects=world(state,mode,opacity);
   if(gl&&!exporting)gl(objects,cam,H);
   else{
    let im=exporting?ctx.getImageData(0,0,cam.w,cam.h):ctx.createImageData(cam.w,cam.h);
    drawCPU(objects,cam,H,im.data);ctx.putImageData(im,0,0)
   }
  }
  if(!exporting){
   d=clamp(devicePixelRatio,1.5,2);resize(lbl,Math.round(w*d),Math.round(h*d));ctx=lbl.getContext('2d');
   ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,lbl.width,lbl.height);
   $('shade').style.opacity=String(clamp((1.62-view.zoom)*1.75));changed=dirty=false
  }
  if(labels){ctx.save();ctx.scale(d,d);marks(ctx,c,state,H);ctx.restore()}
  return dest
 }
 function mouth(key){
  const s=pose(key),w=18.8+11.3*clamp((s.wide-17)/13),x=w*(.9-.42*s.round),gap=key==='m'?0:key==='rest'?1.25:clamp((s.u-s.d)*.58,2.8,13.9);
  const base=20.5,top=base-4.8-gap*.47,bot=base+6.1+gap*.52,y=base-(s.wide-23.5)*.29,peak=w*.36,hi=base-gap*.49,lo=base+gap*.53;
  let path=(d,c)=>'<path fill="'+c+'" d="'+d+'"/>';
  let h=path('M '+(-w)+' '+y+' C '+(-w*.58)+' '+(top+2)+' '+(-peak)+' '+(top-3)+' 0 '+top+' C '+peak+' '+(top-3)+' '+(w*.58)+' '+(top+2)+' '+w+' '+y+' Q0 '+(2*bot-y+2)+' '+(-w)+' '+y+'Z','#cc6c67')+path('M '+(-w)+' '+y+' Q0 '+(2*bot-y+2)+' '+w+' '+y+' Q0 '+(base+2.2)+' '+(-w)+' '+y,'#e89283');
  const slit='M '+(-x)+' '+y+' Q '+(-.4*x)+' '+(hi-1.3)+' 0 '+(hi+.5)+' Q '+(.4*x)+' '+(hi-1.3)+' '+x+' '+y+' C '+(.54*x)+' '+(lo+gap*.16)+' '+(-.54*x)+' '+(lo+gap*.16)+' '+(-x)+' '+y+'Z';
  if(gap){
   h+='<clipPath id="ap-'+key+'"><path d="'+slit+'"/></clipPath>'+path(slit,'#70333e')+'<g clip-path="url(#ap-'+key+')">';
   if(!['rest','oh','w','oo'].includes(key))h+=path('M-24 9H24V'+(hi+2)+' Q0 '+(hi+(key==='f'?5.8:4.25))+' -24 '+(hi+1)+'Z','#fff9ed');
   if(['ee','s','sh'].includes(key))h+=path('M-25 29V'+(lo-.5)+' Q0 '+(lo-3)+' 25 '+(lo-.5)+'V29Z','#fffbf1');
   if(!['s','ee','sh','rest','f','w','oo'].includes(key))h+='<ellipse cx="0" cy="'+(key==='l'?hi+8:lo+3)+'" rx="'+(key==='l'?7:13)+'" ry="6.5" fill="#d46572"/>';
   h+='</g>'
  }else h+='<path d="M-21 20 Q-9 19 0 21 Q9 19 21 20" stroke="#773844" stroke-linecap="round" stroke-width="1.8" fill="none"/>';
  if(key==='th')h+='<ellipse cx="0" cy="22" rx="9" ry="3.5" stroke="#a44b55" stroke-width=".75" fill="#dc7379"/>';
  return '<svg viewBox="0 0 66 40" aria-hidden="true"><g transform="translate(33 0)">'+h+'</g></svg>'
 }
 const sliders=[['open','Jaw open',0,100],['wide','Mouth width',16,31],['round','Pucker',0,100],['u','Upper lip',-2,8],['d','Lower lip',-30,1],['roll','Lower lip tuck',0,100],['tip','Tongue tip',-22,11],['reach','Tip forward',-20,12],['mid','Tongue middle',-13,14],['root','Tongue back',-11,14]];
 function bar(el){el.style.setProperty('--pos',((el.value-el.min)/(el.max-el.min)*100)+'%')}
 function values(){
  for(let [key,,,max] of sliders){
   let f=$('slide-'+key),v=Math.round(state[key]*(max===100?100:1));f.value=v;bar(f);$('out-'+key).textContent=v+(max===100?'%':'')
  }
 }
 function localVoice(){
  try{
   voice=window.speechSynthesis?.getVoices().find(v=>v.localService&&/^en(-|_|$)/i.test(v.lang));
   $('listen').hidden=!voice||sound==='rest'||edited;$('listen').setAttribute('aria-label','Hear '+sounds[sound][1])
  }catch(e){$('listen').hidden=true}
 }
 function describe(k,custom=false){
  sound=k;edited=custom;let [name,word,note]=sounds[k],match=({eh:'e',ah:'a',oh:'o'})[k]||k;
  $('soundName').textContent=custom?'Custom':name;
  $('example').innerHTML=custom?'from '+name:k==='rest'?'Neutral pose':'as in '+word.replace(match,'<em>'+match+'</em>');
  $('note').textContent=custom?'Check tongue placement in Section. Reset pose restores this mouth shape.':note;
  for(let b of all('[data-pose]'))pressed(b,b.dataset.pose===k);localVoice()
 }
 function manual(k){
  lastPicked=k;
  stop();index=-1;elapsed=0;strip();describe(k);
  if(reduce){state=pose(k);values();schedule(true)}
  else{tween={from:{...state},to:pose(k),start:performance.now()};queue()}
 }
 function controls(){
  for(let [key,[name,word]] of Object.entries(sounds)){
   let b=document.createElement('button');b.dataset.pose=key;b.title=name+(key!=='rest'?' as in '+word:'');b.setAttribute('aria-label',b.title);b.innerHTML=mouth(key)+'<span>'+name+'</span>';b.onclick=()=>manual(key);$('bank').append(b)
  }
  for(let b of all('[data-tab]'))b.onclick=()=>{
   let edit=b.dataset.tab==='adjust';for(let it of all('[data-tab]'))pressed(it,it===b);
   $('adjust').hidden=!edit;$('bank').hidden=edit;values()
  };
  for(let [key,label,lo,hi] of sliders){
   let row=document.createElement('div');row.className='slider';
   row.innerHTML='<label for="slide-'+key+'">'+label+'</label><input type="range" id="slide-'+key+'" min="'+lo+'" max="'+hi+'"><output for="slide-'+key+'" id="out-'+key+'"></output>';
   $('controls').append(row);let f=$('slide-'+key);
   f.oninput=()=>{
    stop();tween=null;index=-1;elapsed=0;strip();let old=state[key];state[key]=Number(f.value)/(hi===100?100:1);
    if(key==='open'){let delta=state.open-old;state.d=clamp(state.d-26*delta,-30,state.u);state.tip=clamp(state.tip-13*delta,-22,11)}
    if(key==='u')state.d=min(state.d,state.u);if(key==='d')state.u=max(state.d,state.u);
    lastPicked=null;describe(sound,true);values();schedule(true)
   }
  }
  $('resetPose').onclick=()=>manual(sound);
  $('opacity').oninput=()=>{let f=$('opacity');opacity=f.value/100;bar(f);$('percent').textContent=f.value+'%';schedule(true)};
  for(let b of all('[data-mode]'))b.onclick=()=>setLayer(b.dataset.mode);
  for(let b of all('[data-angle]'))b.onclick=()=>reset(b.dataset.angle);
  const zoom=f=>{view.zoom=clamp(view.zoom*f,.65,2.75);schedule()};
  $('zin').onclick=()=>zoom(1.18);$('zout').onclick=()=>zoom(1/1.18);$('center').onclick=()=>reset();
  $('tag').onclick=()=>{labels=!labels;pressed($('tag'),labels);schedule()};
  $('expand').onclick=()=>{
   const big=$('viewer').classList.toggle('large');$('expand').innerHTML=icon(big?'Minimize':'Maximize');
   $('expand').title=big?'Exit expanded view':'Expand viewer';$('expand').setAttribute('aria-label',$('expand').title);
   document.body.style.overflow=big?'hidden':'';
   for(let el of all('#player,#panel'))el.inert=big;
   for(let el of document.querySelectorAll('.resource-bar,.model-heading'))el.inert=big;
   schedule()
  };
  document.getElementById('model-guide').onclick=()=>{stop();$('help').showModal()};$('close').onclick=()=>$('help').close();
  document.getElementById('model-save').onclick=()=>{
   stop();if(tween){state=tween.to;tween=null;changed=true;values()}
   const name='Viseme-'+sound.toUpperCase()+'-'+mode+'.png';
   render(true).toBlob(b=>{
    if(!b)return;let a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(b);document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
   },'image/png')
  };
  stage.onpointerdown=e=>{e.preventDefault();stage.focus({preventScroll:true});stage.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY])};
  function dist(){let [a,b]=[...pointers.values()];return hypot(a[0]-b[0],a[1]-b[1])}
  stage.onpointermove=e=>{
   if(!pointers.has(e.pointerId))return;
   let prev=pointers.get(e.pointerId),old=pointers.size===2?dist():0;
   pointers.set(e.pointerId,[e.clientX,e.clientY]);let dx=e.clientX-prev[0],dy=e.clientY-prev[1];
   if(old>0){zoom(dist()/old);return}
   if(e.shiftKey||e.buttons===4||mode==='section'){
    view.x=clamp(view.x+dx/stage.clientWidth,-.54,.54);view.y=clamp(view.y+dy/stage.clientHeight,-.54,.54)
   }else{
    view.yaw=clamp(view.yaw+dx*.45,mode==='skull'?-1e6:-95,mode==='skull'?1e6:mode==='cut'?7:95);
    view.pitch=clamp(view.pitch+dy*.4,mode==='skull'?-82:-25,mode==='skull'?82:27);
    for(let b of all('[data-angle]'))pressed(b,false)
   }
   schedule()
  };
  for(let ev of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(ev,e=>{pointers.delete(e.pointerId);schedule()});
  stage.onwheel=e=>{e.preventDefault();zoom(exp(clamp(-e.deltaY*.00145,-.23,.23)))};stage.ondblclick=()=>reset();
  new ResizeObserver(()=>schedule()).observe(stage);
  $('listen').onclick=()=>{
   if(!voice)return;let utter=new SpeechSynthesisUtterance(sounds[sound][1]);utter.voice=voice;utter.lang=voice.lang;utter.rate=.78;
   window.speechSynthesis.cancel();window.speechSynthesis.speak(utter)
  };
  window.speechSynthesis?.addEventListener?.('voiceschanged',localVoice)
 }

// Phrase player
 const phones={AA:'ah',AE:'eh',AH:'ah',AO:'oh',AW:'ah oo',AY:'ah ee',B:'m',CH:'sh',D:'t',DH:'th',EH:'eh',ER:'r',EY:'eh ee',F:'f',G:'k',IH:'ee',IY:'ee',JH:'sh',K:'k',L:'l',M:'m',N:'t',NG:'k',OW:'oh oo',OY:'oh ee',P:'m',R:'r',S:'s',SH:'sh',T:'t',TH:'th',UH:'oo',UW:'oo',V:'f',W:'w',Y:'ee',Z:'s',ZH:'sh'};
 const dictionary=Object.assign(Object.create(null),{luzia:'L UW Z IY AH',viseme:'V IH Z IY M',visemes:'V IH Z IY M Z'});
 // Reuse Cartoony's dictionary. Poses work while the word list loads.
 Object.assign(dictionary,{hot:'HH AA T',soup:'S UW P'});
 function sequence(text){
  let result=[],at=0,matches=[...text.matchAll(/[a-zA-ZÀ-ž0-9]+(?:['’][a-zA-ZÀ-ž]+)*/g)];
  for(let j=0;j<matches.length;j++){
   const word=matches[j][0],key=word.toLowerCase().replaceAll('’',"'"),ph=(dictionary[key]||'?').split('#')[0].trim().replace(/[012]/g,'').split(/\s+/),pack=[];
   for(let i=0;i<ph.length;i++){
    const p=ph[i],shapes=(p==='HH'?'ah':phones[p]||'rest').split(' ');
    if(p==='HH'&&i<ph.length-1)continue;
    for(let sh of shapes){
     let len=(p==='?'?480:/^[AEIOU]/.test(p)?570:405)/shapes.length;
     if(pack.length&&pack[pack.length-1].key===sh){pack[pack.length-1].len+=len*.5;continue}
     pack.push({key:sh,len,word,id:j,unknown:p==='?'})
    }
   }
   if(j!==matches.length-1&&/[.!?,;:]/.test(text.slice(matches[j].index+word.length,matches[j+1].index)))pack.push({key:'rest',len:355,word,id:j});
   for(let f of pack){f.start=at;at+=f.len;result.push(f)}
  }
  return result
 }
 function attachPlan(first=false){
  stop();elapsed=0;index=first?0:-1;plan=sequence($('phrase').value);total=plan.length?plan.at(-1).start+plan.at(-1).len:0;
  $('frames').replaceChildren();plan.forEach((f,i)=>{
   let b=document.createElement('button');b.textContent=f.unknown?'?':sounds[f.key][0];b.title=f.word+' · '+(f.unknown?'Unknown word':b.textContent);
   if(i&&plan[i-1].id!==f.id)b.className='new';
   b.onclick=()=>jump(i);f.btn=b;$('frames').append(b)
  });
  for(let id of ['play','next','prev'])$(id).disabled=!plan.length;strip()
 }
 function strip(){
  let f=plan[index];for(let item of plan)pressed(item.btn,item===f);
  $('count').textContent=plan.length?(f?(index+1)+' / '+plan.length:plan.length+' shapes'):'';
  $('summary').replaceChildren();
  if(f){
   let b=document.createElement('b');b.textContent=f.word;
   $('summary').append(b,document.createTextNode(f.unknown?' · Unknown word':'  ·  '+sounds[f.key][0]));
   let list=$('frames'),r=f.btn.getBoundingClientRect(),a=list.getBoundingClientRect();
   if(r.left<a.left||r.right>a.right)list.scrollLeft+=r.left-a.left-(a.width-r.width)*.5;
   f.btn.style.setProperty('--progress','100%')
  }else{
   let missing=[...new Set(plan.filter(p=>p.unknown).map(p=>p.word))];
   $('summary').textContent=missing.length?'Unknown words · '+missing.join(', '):plan.length?'Viseme sequence':'Enter a word or phrase'
  }
  $('clear').hidden=!$('phrase').value
 }
 function stop(){playing=false;$('play').innerHTML=icon('Play');$('play').title='Play sequence';$('play').setAttribute('aria-label','Play sequence');schedule()}
 function jump(i){
  if(!plan.length)return;stop();tween=null;index=clamp(i,0,plan.length-1);let f=plan[index];lastPicked=f.key;elapsed=f.start;describe(f.key);state=pose(f.key);values();strip();schedule(true)
 }
 function play(){
  if(!plan.length)return;if(playing){stop();return}
  lastPicked=null;
  if(elapsed>=total||index<0){elapsed=0;index=-1}
  playing=true;tween=null;last=performance.now();$('play').innerHTML=icon('Pause');$('play').title='Pause sequence';$('play').setAttribute('aria-label','Pause sequence');schedule(true)
 }
 function tick(t){
  pending=false;
  if(playing&&plan.length){
   elapsed+=clamp(t-last,0,125)*speed;last=t;
   if(elapsed>=total){if(loop)elapsed%=total;else{elapsed=total;stop()}}
   let i=plan.findIndex(f=>f.start+f.len>elapsed);if(i<0)i=plan.length-1;
   let f=plan[i],next=plan[i+1]||(loop?plan[0]:null),u=clamp((elapsed-f.start)/f.len);
   if(index!==i||edited||sound!==f.key){index=i;describe(f.key);strip()}
   f.btn.style.setProperty('--progress',u*100+'%');
   let q=next&&!reduce?sm(.47,1,u):0,target=q?interp(pose(f.key),pose(next.key),q):pose(f.key);
   if(channels.some(key=>state[key]!==target[key])){state=target;if(!$('adjust').hidden)values();dirty=changed=true}
  }else if(tween){
   let q=clamp((t-tween.start)/250);state=q>=1?tween.to:interp(tween.from,tween.to,sm(0,1,q));if(q>=1)tween=null;
   if(!$('adjust').hidden)values();dirty=changed=true
  }
  if(dirty)render();if(playing||tween)queue()
 }
 function bindPlayer(){
  $('clear').onclick=()=>{$('phrase').value='';attachPlan();$('phrase').focus()};
  $('phrase').oninput=()=>attachPlan();$('phrase').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();play()}};
  $('play').onclick=play;$('next').onclick=()=>jump(index+1);$('prev').onclick=()=>jump(index-1);
  $('repeat').onclick=()=>{loop=!loop;pressed($('repeat'),loop)};
  $('speed').onclick=()=>{let rates=[1,1.5,2,.5,.75];speed=rates[(rates.indexOf(speed)+1)%rates.length];$('speed').textContent=speed+'×'};
  root.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&$('viewer').classList.contains('large')){$('expand').click();return}
   if($('help').open||e.target.tagName==='INPUT'||e.altKey||e.metaKey||e.ctrlKey)return;
   if(e.key===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();play()}
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();jump(index+(e.key==='ArrowRight'?1:-1))}
   if(e.key==='+'||e.key==='=')$('zin').click();if(e.key==='-')$('zout').click()
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)stop()})
 }
 function fallback(){
  const fresh=canvas.cloneNode();canvas.replaceWith(fresh);canvas=fresh;gl=null;schedule(true)
 }
 function init(){
  try{gl=GPU(canvas)}catch(e){fallback()}
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()});
  controls();bindPlayer();describe('ah');setLayer('cut');values();attachPlan(true);
  $('load').hidden=true;render();document.fonts.ready.then(()=>schedule());
  $('phrase').addEventListener('input',()=>{phraseChanged=true});
  $('phrase').addEventListener('change',()=>{phraseChanged=true});
  $('clear').addEventListener('click',()=>{phraseChanged=true});
 }

 names.forEach((name,i)=>{parts[name]=asset(name,new Uint8Array(buffers[i]))});
 init();
 function rebuild(){
  const text=$('phrase').value;
  if(!playing && text!=='Hot soup' && plan.some(frame=>frame.unknown))attachPlan()
 }
 import('../vendor/cmudict.js').then(({dictionary:words})=>{
  Object.assign(dictionary,words);
  rebuild();
 }).catch(()=>{$('summary').textContent='The word list could not load. Reload to use phrases.'});
 return {
  suspend(){
   if($('viewer').classList.contains('large'))$('expand').click();
   if($('help').open)$('help').close();
   if(playing)stop();
   const result={phrase:phraseChanged?$('phrase').value:undefined,pose:lastPicked};
   lastPicked=null;phraseChanged=false;
   return result;
  },
  resume({phrase,pose:chosen}){
   if(phrase!==undefined && phrase!==$('phrase').value){
    $('phrase').value=phrase;attachPlan();
   }
   if(chosen && !edited){
    const k=chosen==='ch'?'sh':chosen;
    if(Object.hasOwn(sounds,k)){manual(k);lastPicked=null}
   }
   schedule(true)
  }
 };
}
