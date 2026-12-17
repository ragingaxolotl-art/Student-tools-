import * as THREE from 'three';

const $ = id => document.getElementById(id);
const canvas = $('solidCanvas');
const stage = $('stage');
const renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:true});
// The graph paper is CSS behind the transparent canvas. It never receives light or shadows.
renderer.setClearColor(0, 0);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.NeutralToneMapping;
const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-3,3,3,-3,.1,40);
camera.position.z = 12;
const lamp = new THREE.PointLight(0xfff8ef, 100);
const fill = new THREE.HemisphereLight(0xe9f2ff, 0xd3def9);
scene.add(lamp, fill);

// Use one color per geometric face. Triangles on a flat face share its
// normal, and all side triangles on a cylinder or cone share one color.
const palette = [0xffaa36, 0xb38afc, 0x3bd5b3, 0xff5866, 0x548aff, 0xffdf52];
const pens = palette.map(hex => new THREE.Color(hex));
const ink = document.createElement('canvas');
ink.setAttribute('aria-hidden', 'true');
canvas.after(ink);
const ctx = ink.getContext('2d');

function prepare(source, curved = false) {
  const geometry = source.toNonIndexed();
  source.dispose();
  const positions = geometry.attributes.position;
  const colors = new THREE.BufferAttribute(new Float32Array(positions.count*3),3);
  const faces = new Map(), edges = new Map();
  const key = v => [v.x,v.y,v.z].map(n=>Math.round(n*10000)).join(',');
  for (let i=0; i<positions.count; i+=3) {
    const points = [0,1,2].map(j=>new THREE.Vector3().fromBufferAttribute(positions,i+j));
    const normal = THREE.Triangle.getNormal(...points,new THREE.Vector3());
    const id = curved && Math.abs(normal.y)<.999 ? 'side' : key(normal);
    if (!faces.has(id)) faces.set(id,faces.size);
    const color = pens[faces.get(id)];
    for (let j=0; j<3; j++) {
      colors.setXYZ(i+j,color.r,color.g,color.b);
      const a = points[j], b = points[(j+1)%3];
      const edgeKey = [key(a),key(b)].sort().join('/');
      if (!edges.has(edgeKey)) edges.set(edgeKey,{a,b,normal,id});
      else {
        const edge = edges.get(edgeKey);
        edge.other = normal;
        edge.crease = edge.id !== id;
      }
    }
  }
  geometry.setAttribute('color',colors);
  // Smooth surfaces keep their lighting normals. Prisms need flat faces.
  if (!curved) geometry.computeVertexNormals();
  geometry.userData.edges = [...edges.values()].filter(e=>e.crease || e.normal.dot(e.other)<.999999);
  return geometry;
}

const geometries = {
  rect: prepare(new THREE.BoxGeometry(3.8,2.45,1.65)),
  cube: prepare(new THREE.BoxGeometry(2.8,2.8,2.8)),
  triPrism: prepare(new THREE.CylinderGeometry(1.75,1.75,3.4,3).rotateX(-Math.PI/2)),
  cylinder: prepare(new THREE.CylinderGeometry(1.55,1.55,3.15,128),true),
  cone: prepare(new THREE.ConeGeometry(1.75,3.4,128),true),
  pyramid: prepare(new THREE.ConeGeometry(1.85,3.4,4).rotateY(Math.PI/4)),
  sphere: new THREE.SphereGeometry(1.75,96,64)
};
const sphereVertices = geometries.sphere.attributes.position.count;
const sphereColors = new THREE.BufferAttribute(new Float32Array(sphereVertices*3),3);
for(let i=0;i<sphereVertices;i++) pens[0].toArray(sphereColors.array,i*3);
geometries.sphere.setAttribute('color',sphereColors);
const material = new THREE.MeshStandardMaterial({vertexColors:true, roughness:.48});
const solid = new THREE.Mesh(geometries.rect,material);
const floorY = -1.27;
const inverse = new THREE.Quaternion();

// Place the unrotated shape on the grid once. Rotation then uses the
// mesh's fixed local origin, even when a corner passes below the grid line.
function placeShape(geometry) {
  solid.geometry = geometry;
  if (!geometry.boundingBox) geometry.computeBoundingBox();
  solid.position.set(0, floorY - geometry.boundingBox.min.y, 0);
}
placeShape(geometries.rect);
scene.add(solid);

function render() {
  $('ray').setAttribute('y2',100*(camera.top-solid.position.y)/(camera.top-camera.bottom)+'%');
  renderer.render(scene,camera);
  drawEdges();
}

const view = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
function drawEdges() {
  // These solids are convex. A crease is visible if either adjacent face
  // faces the camera. Smooth sides only show their outer contour.
  const scale = ink.width/(2*camera.right);
  ctx.setTransform(1,0,0,1,0,0);
  ctx.clearRect(0,0,ink.width,ink.height);
  const scaleY = ink.height/(camera.top-camera.bottom);
  ctx.setTransform(scale,0,0,-scaleY,ink.width/2,(camera.top-solid.position.y)*scaleY);
  ctx.lineWidth = 2.6*renderer.getPixelRatio()/scale;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#000';
  ctx.beginPath();
  if (solid.geometry === geometries.sphere) {
    ctx.arc(0,0,solid.geometry.parameters.radius,0,Math.PI*2);
  } else {
    view.set(0,0,1).applyQuaternion(inverse.copy(solid.quaternion).invert());
    for (const edge of solid.geometry.userData.edges) {
      const front = edge.normal.dot(view)>0, otherFront = edge.other.dot(view)>0;
      if (edge.crease ? !(front || otherFront) : front===otherFront) continue;
      a.copy(edge.a).applyQuaternion(solid.quaternion);
      b.copy(edge.b).applyQuaternion(solid.quaternion);
      ctx.moveTo(a.x,a.y);
      ctx.lineTo(b.x,b.y);
    }
  }
  ctx.stroke();
}

const shapeButtons = document.querySelectorAll('[data-shape]');
for (const button of shapeButtons) {
  button.onclick = () => {
    const key = button.dataset.shape;
    placeShape(geometries[key]);
    $('name').textContent = button.textContent;
    canvas.setAttribute('aria-label',button.textContent);
    for (const other of shapeButtons) other.setAttribute('aria-pressed', String(other===button));
    resetRotation();
  };
}

const axes = {
  X: new THREE.Vector3(1,0,0),
  Y: new THREE.Vector3(0,1,0),
  Z: new THREE.Vector3(0,0,1)
};
const axisButtons = document.querySelectorAll('[data-axis]');
let axis = null, running = false, lastTime = 0, frame = 0;
function tick(now) {
  if (!running) return;
  const delta = Math.min((now-lastTime)/1000,.05);
  lastTime = now;
  // Fixed world axes keep X horizontal and Y vertical after any sequence of turns.
  solid.rotateOnWorldAxis(axes[axis], Math.PI/6 * delta);
  solid.quaternion.normalize();
  render();
  frame = requestAnimationFrame(tick);
}
function play(active) {
  cancelAnimationFrame(frame);
  running = active;
  if (running) {
    lastTime = performance.now();
    frame = requestAnimationFrame(tick);
  }
  $('toggleAuto').disabled = !axis;
  $('toggleAuto').textContent = running || !axis ? 'Pause' : 'Resume';
  $('state').classList.toggle('running',running);
  $('state').textContent = axis ? axis+' axis · '+(running?'Rotating':'Paused') : 'Paused';
  for (const b of axisButtons) b.setAttribute('aria-pressed', String(axis===b.dataset.axis));
}
for (const button of axisButtons) {
  button.onclick = () => {
    axis = button.dataset.axis;
    play(true);
  };
}
$('toggleAuto').onclick = () => play(!running);
function resetRotation() {
  axis = null;
  play(false);
  solid.quaternion.identity();
  render();
}
$('resetRotation').onclick = resetRotation;

const controls = ['X','Y','Z',''].map(suffix => $('light'+suffix));
controls.push($('contrast'));
function lightChanged() {
  const [x,y,z,brightness,contrast] = controls.map(el=>el.valueAsNumber);
  for (const key of Object.keys(axes)) $('value'+key).value = $('light'+key).valueAsNumber.toFixed(1);
  $('value').value = brightness+'%';
  $('contrastValue').value = contrast+'%';
  // Change the balance of fill and key light while keeping lit faces readable.
  // The previous lighting corresponds to the midpoint of the slider.
  const balance = contrast/50;
  fill.intensity = .95 * Math.pow(4,1-balance);
  lamp.position.set(x,y,z);
  // Limit intensity near the object so close highlights retain their color.
  lamp.intensity = brightness/100 * Math.min(160,3.1 * lamp.position.lengthSq()) * Math.min(1.2,balance);
  positionGuide();
  $('sun').style.opacity = brightness ? '1' : '.45';
  render();
}

function positionGuide() {
  // Preserve the direction to the lamp even on tall or very wide screens.
  const {x,y} = lamp.position;
  const w = stage.clientWidth, h = stage.clientHeight;
  const unit = Math.min(w,h)/10;
  const scale = Math.min(unit,(w/2-28)/(Math.abs(x)||1),(h/2-65)/(Math.abs(y)||1));
  const left = (w/2+x*scale)+'px', top = (h/2-y*scale)+'px';
  $('sun').style.left = left;
  $('sun').style.top = top;
  $('ray').setAttribute('x1',left);
  $('ray').setAttribute('y1',top);
}
for (const input of controls) input.oninput = lightChanged;
$('resetLight').onclick = () => {
  for (const input of controls) input.value = input.defaultValue;
  lightChanged();
};
$('guides').onchange = e => stage.classList.toggle('no-guide', !e.target.checked);

function resize() {
  const w = stage.clientWidth, h = stage.clientHeight;
  if (!w || !h) return;
  // Allow for the full sweep above and below the starting line.
  const scale = Math.min(w/5.35, (h-(w>600 ? 32 : 110))/6.0);
  const ground = Math.round(h/2 - floorY*scale);
  stage.style.backgroundPosition = 'center '+ground+'px';
  camera.right = w/(2*scale);
  camera.left = -camera.right;
  camera.top = floorY + ground/scale;
  camera.bottom = floorY - (h-ground)/scale;
  camera.updateProjectionMatrix();
  renderer.setSize(w,h,false);
  ink.width = canvas.width;
  ink.height = canvas.height;
  positionGuide();
  render();
}
new ResizeObserver(resize).observe(stage);
resize();
lightChanged();
