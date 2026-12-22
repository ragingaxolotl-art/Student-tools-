import * as THREE from 'three';

const pi = Math.PI, turn = 2*pi;
const {sin,cos,sqrt} = Math;

// Longitude wraps once. Share the lighting normal across the texture seam.
function surface(slices, rows, point) {
  const positions = [], uv = [], indices = [], stride = slices+1;
  for (let j=0; j<=rows; j++) {
    for (let i=0; i<=slices; i++) {
      const u=i/slices, v=j/rows, a=j*stride+i;
      positions.push(...point(u,v));
      uv.push(u,v);
      if (j<rows && i<slices) indices.push(a,a+1,a+stride, a+1,a+1+stride,a+stride);
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(indices);
  g.computeVertexNormals();
  const normals=g.attributes.normal;
  for(let j=0;j<=rows;j++){
    const a=j*stride,b=a+slices;
    const n=new THREE.Vector3().fromBufferAttribute(normals,a)
      .add(new THREE.Vector3().fromBufferAttribute(normals,b)).normalize();
    for (const i of [a,b]) normals.setXYZ(i,n.x,n.y,n.z);
  }
  return g;
}

function plumage() {
  const canvas=document.createElement('canvas');
  canvas.width=2048;
  canvas.height=1024;
  const c=canvas.getContext('2d');
  c.translate(1024,512);
  c.scale(1024/pi,-1024/pi);
  const colorWash=(top,middle,bottom)=>{
    const g=c.createLinearGradient(0,1.4,0,-1.4);
    g.addColorStop(0,top);g.addColorStop(.56,middle);g.addColorStop(1,bottom);
    return g;
  };
  c.fillStyle=colorWash('#354b70','#15243d','#09172f');
  c.fillRect(-pi,-pi/2,turn,pi);
  // A single continuous mask follows the curved cheeks, including in profile.
  c.beginPath();
  c.moveTo(0,.255);
  c.bezierCurveTo(.105,.255,.195,.615,.555,.615);
  c.bezierCurveTo(.905,.615,1.075,.13,1.105,-.285);
  c.bezierCurveTo(1.145,-.91,.832,-1.275,0,-1.275);
  c.bezierCurveTo(-.832,-1.275,-1.145,-.91,-1.105,-.285);
  c.bezierCurveTo(-1.075,.13,-.905,.615,-.555,.615);
  c.bezierCurveTo(-.195,.615,-.105,.255,0,.255);
  c.fillStyle=colorWash('#f3ffff','#fffaf0','#d0e2f4');
  c.fill();
  for(const side of [-1,1]) {
    c.beginPath();
    c.ellipse(side*.713,-.18,.14,.061,0,0,turn);
    c.fillStyle='#ffad8c';
    c.fill();
  }
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=4;
  return map;
}

function skull(u,v) {
  const lon=turn*(u-.5), k=sin(pi*(v-.5));
  const r=sqrt(Math.max(0,1-k*k))*(1-.105*k+.15*k*k);
  return [1.91*r*sin(lon),1.67*k+.17*Math.min(k,0)**6,1.615*r*cos(lon)];
}

export function createPenguin() {
  const head=new THREE.Group();
  head.name='Penguin head';
  const paint=(color,roughness=.58)=>new THREE.MeshStandardMaterial({color,roughness});
  function add(geometry,material,parent=head) {
    const mesh=new THREE.Mesh(geometry,material);
    parent.add(mesh);
    return mesh;
  }
  const contour=new THREE.MeshBasicMaterial({color:0x0a142a,side:THREE.BackSide});
  function outline(mesh,amount) {
    const edge=add(mesh.geometry,contour,mesh);
    edge.scale.setScalar(amount);
  }
  const dome=surface(128,88,skull);
  // At the poles all longitudes share a point.
  const n=dome.attributes.normal;
  for (let i=0;i<=128;i++){
    n.setXYZ(i,0,-1,0);
    n.setXYZ(88*129+i,0,1,0);
  }
  const crown=add(dome,new THREE.MeshStandardMaterial({map:plumage(),roughness:.67}));
  outline(crown,1.016);

  // A swept pair of crown feathers gives even the rear view a landmark.
  function feather(start,drift,rise,width,depth,sweep) {
    const featherShape=surface(32,20,(u,t)=>{
      const a=turn*u, r=(1-t)**.7*(.78+1.43*t);
      return [start+drift*t+width*r*cos(a),
        1.49+rise*(t+.27*sin(pi*t)),.015-sweep*t*t-depth*r*sin(a)];
    });
    add(featherShape,paint(0x273d5e,.63));
  }
  feather(.18,.33,.4,.162,.21,.40);
  feather(-.14,.21,.58,.212,.255,.31);

  const round=new THREE.SphereGeometry(1,36,24);
  const dark=paint(0x0b1529,.32), iris=paint(0x634632,.47);
  const gleam=new THREE.MeshBasicMaterial({color:0xffffff});
  function oval(parent,mat,x,y,z,rx,ry,rz) {
    const o=add(round,mat,parent);
    o.scale.set(rx,ry,rz);o.position.set(x,y,z);
    return o;
  }
  for (const side of [-1,1]) {
    const eye=new THREE.Group();
    eye.position.set(...skull(.5+side*.556/turn,.5+.092/pi));
    eye.rotation.y=side*.49;
    eye.rotation.x=-.155;
    head.add(eye);
    oval(eye,dark,0,0,-.012,.222,.259,.121);
    oval(eye,iris,0,-.012,.021,.197,.22,.10);
    oval(eye,dark,0,.022,.04,.184,.203,.098);
    oval(eye,gleam,-.067,.11,.112,.061,.061,.024);
    oval(eye,gleam,.068,-.029,.126,.028,.028,.016);
  }

  // Separate upper and lower bills meet at a dark, curved mouth line.
  // The tip extends past the skull, making its foreshortening easy to see.
  function bill(length,width,upper,lower,offset,color) {
    const shape=surface(64,36,(u,t)=>{
      const a=turn*u, r=Math.max(0,1-t**1.62)**.63;
      const x=width*r*cos(a), y=(sin(a)>0?upper:lower)*sin(a)*r;
      return [x,-.304-.136*t*t+.18*x*x+offset*r+y,1.44+length*t];
    });
    add(shape,paint(color,.48));
  }
  bill(.89,.455,.016,.045,0,0x702c17);
  bill(.838,.434,.008,.198,-.046,0xf07221);
  bill(.905,.462,.276,.012,.014,0xffad19);
  return head;
}

