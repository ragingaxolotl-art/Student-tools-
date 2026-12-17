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
scene.add(lamp, new THREE.HemisphereLight(0xe9f2ff, 0xd3def9, .65));

// Give the edges just enough width to catch a highlight as the box turns.
function box(w,h,d) {
  const geometry = new THREE.BoxGeometry(w,h,d,3,3,3);
  const {position, normal} = geometry.attributes;
  const radius = .042;
  const limit = new THREE.Vector3(w/2-radius,h/2-radius,d/2-radius);
  const min = limit.clone().negate();
  const core = new THREE.Vector3(), vertex = new THREE.Vector3();
  for (let i=0; i<position.count; i++) {
    vertex.fromBufferAttribute(position, i);
    // Move the interior rows right up to the bevel so each broad face stays flat.
    for (const dim of ['x','y','z']) {
      if (Math.abs(vertex[dim]) < limit[dim]) vertex[dim] = Math.sign(vertex[dim])*limit[dim];
    }
    core.copy(vertex).clamp(min,limit);
    vertex.sub(core).normalize();
    normal.setXYZ(i,vertex.x,vertex.y,vertex.z);
    vertex.multiplyScalar(radius).add(core);
    position.setXYZ(i,vertex.x,vertex.y,vertex.z);
  }
  return geometry;
}

const geometries = {
  rect: box(3.8,2.45,1.65),
  cube: box(2.8,2.8,2.8),
  triPrism: new THREE.CylinderGeometry(1.75,1.75,3.4,3).rotateZ(Math.PI/2),
  cylinder: new THREE.CylinderGeometry(1.55,1.55,3.15,128),
  cone: new THREE.ConeGeometry(1.75,3.4,128),
  pyramid: new THREE.ConeGeometry(1.85,3.4,4).rotateY(Math.PI/4),
  sphere: new THREE.SphereGeometry(1.75,96,64)
};
const material = new THREE.MeshStandardMaterial({color:0x668bed, roughness:.48});
const solid = new THREE.Mesh(geometries.rect,material);
const initial = new THREE.Quaternion().setFromEuler(new THREE.Euler(.36,-.58,0));
solid.quaternion.copy(initial);
scene.add(solid);

function render() {
  renderer.render(scene,camera);
}

const shapeButtons = document.querySelectorAll('[data-shape]');
for (const button of shapeButtons) {
  button.onclick = () => {
    const key = button.dataset.shape;
    solid.geometry = geometries[key];
    material.flatShading = key==='triPrism' || key==='pyramid';
    material.needsUpdate = true;
    $('name').textContent = button.textContent;
    canvas.setAttribute('aria-label',button.textContent);
    for (const other of shapeButtons) other.setAttribute('aria-pressed', String(other===button));
    render();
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
$('resetRotation').onclick = () => {
  axis = null;
  play(false);
  solid.quaternion.copy(initial);
  render();
};

const controls = ['X','Y','Z',''].map(suffix => $('light'+suffix));
function lightChanged() {
  const [x,y,z,brightness] = controls.map(el=>el.valueAsNumber);
  for (const key of Object.keys(axes)) $('value'+key).value = $('light'+key).valueAsNumber.toFixed(1);
  $('value').value = brightness+'%';
  lamp.position.set(x,y,z);
  // Limit intensity near the object so close highlights retain their color.
  lamp.intensity = brightness/100 * Math.min(160,3.1 * lamp.position.lengthSq());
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
  const scale = Math.min(w/5.75, (h-(w>600 ? 58 : 100))/4.94);
  camera.right = w/(2*scale);
  camera.left = -camera.right;
  camera.top = h/(2*scale);
  camera.bottom = -camera.top;
  camera.updateProjectionMatrix();
  renderer.setSize(w,h,false);
  positionGuide();
  render();
}
new ResizeObserver(resize).observe(stage);
resize();
lightChanged();
