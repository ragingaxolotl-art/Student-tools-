import * as THREE from 'three';
import {createPenguin} from './penguin.js?v=1';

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
const solid = new THREE.Group();
const primitive = new THREE.Mesh(geometries.rect,material);
solid.add(primitive);

// Two narrow belts on the same sphere. Separate radii keep their surfaces
// from flickering where they cross, including at the poles.
const stripes = new THREE.Group();
function addStripe(color, emissive, offset, angle) {
  const radius = geometries.sphere.parameters.radius + offset;
  const belt = new THREE.SphereGeometry(radius, 160, 6, 0, 2*Math.PI, Math.PI/2-.08, .16);
  // Keep the colored markings legible even at full shadow contrast.
  const paint = new THREE.MeshStandardMaterial({color, emissive, roughness:.68});
  const stripe = new THREE.Mesh(belt, paint);
  stripe.rotation.z = angle;
  stripes.add(stripe);
}
addStripe(0xfff9e6, 0x706e63, .002, 0);
addStripe(0x10258d, 0x1d4a9d, .004, Math.PI/2);
stripes.visible = false;
primitive.add(stripes);

let penguin;
const floorY = -1.27;
const inverse = new THREE.Quaternion();

// Place the unrotated shape on the grid once. Rotation then uses the
// mesh's fixed local origin, even when a corner passes below the grid line.
function placeShape(geometry) {
  primitive.geometry = geometry;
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
  if (!primitive.visible) return;
  const scaleY = ink.height/(camera.top-camera.bottom);
  ctx.setTransform(scale,0,0,-scaleY,ink.width/2,(camera.top-solid.position.y)*scaleY);
  ctx.lineWidth = 2.6*renderer.getPixelRatio()/scale;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#000';
  ctx.beginPath();
  if (primitive.geometry === geometries.sphere) {
    ctx.arc(0,0,primitive.geometry.parameters.radius,0,Math.PI*2);
  } else {
    view.set(0,0,1).applyQuaternion(inverse.copy(solid.quaternion).invert());
    for (const edge of primitive.geometry.userData.edges) {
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
const main = document.querySelector('main');
const defaultDirection = $('direction').textContent;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
function chooseShape(button, predictFirst=false) {
  const key = button.dataset.shape;
  stripes.visible = false;
  entered = '';
  const isPenguin = key === 'penguin';
  if (isPenguin && !penguin) {
    penguin = createPenguin();
    solid.add(penguin);
  }
  primitive.visible = !isPenguin;
  if (penguin) penguin.visible = isPenguin;
  if (isPenguin) solid.position.set(0,0,0);
  else placeShape(geometries[key]);
  const name=button.textContent.trim();
  $('name').textContent = name;
  canvas.setAttribute('aria-label',name);
  for (const other of shapeButtons) other.setAttribute('aria-pressed', String(other===button));
  main.classList.toggle('penguin',isPenguin);
  $('axisChoices').hidden = isPenguin;
  $('horizontal').hidden = !isPenguin;
  $('predict').hidden = !isPenguin;
  mode = isPenguin && predictFirst ? 'predict' : 'free';
  resetRotation();
  resize();
}
for (const button of shapeButtons) button.onclick=()=>chooseShape(button);

// Teacher demo. Only recognize the sequence on the sphere, leaving the
// arrow keys available for adjusting light sliders and other form controls.
const sequence = 'UUDDLRB';
const steps = {ArrowUp:'U', ArrowDown:'D', ArrowLeft:'L', ArrowRight:'R', b:'B', B:'B'};
let entered = '';
window.addEventListener('blur', () => { entered = ''; });
window.addEventListener('keydown', event => {
  if (!primitive.visible || primitive.geometry !== geometries.sphere) return;
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey ||
      event.isComposing || event.target.isContentEditable ||
      event.target.closest?.('input, textarea, select')) {
    entered = '';
    return;
  }
  if (event.key === 'Shift') return;
  if (event.repeat) {
    if (entered && steps[event.key]) event.preventDefault();
    return;
  }
  const step = steps[event.key];
  entered = step ? entered + step : '';
  // Keep a partial match if the teacher starts over halfway through.
  while (entered && !sequence.startsWith(entered)) entered = entered.slice(1);
  if (!entered) return;
  event.preventDefault();
  if (entered !== sequence) return;
  entered = '';
  stripes.visible = !stripes.visible;
  // Reveal a centered cross even mid-turn, then let the ball carry it.
  if (stripes.visible) stripes.quaternion.copy(solid.quaternion).invert();
  canvas.setAttribute('aria-label', stripes.visible ? 'Sphere with horizontal and vertical stripes' : 'Sphere');
  render();
});

const axes = {
  X: new THREE.Vector3(1,0,0),
  Y: new THREE.Vector3(0,1,0),
  Z: new THREE.Vector3(0,0,1)
};
const axisButtons = document.querySelectorAll('[data-axis]');
// Directions describe the movement of the front face (X/Y) or the top (Z).
const stepLabels = {
  X: ['Turn up 90°', 'Turn down 90°'],
  Y: ['Turn left 90°', 'Turn right 90°'],
  Z: ['Roll left 90°', 'Roll right 90°']
};
let axis = null, running = false, lastTime = 0, frame = 0;
// Each prediction starts on a held view. Only the student can reveal the next one.
const turns = [
  ['Sketch the head facing right after a quarter turn. Which parts of the face will you still see?',
   'Compare your sketch with this view. Where does the beak extend past the outline?'],
  ['Sketch the next quarter turn toward the back. Which lines will you keep, move or leave out?',
   'What tells you this is the back of the head? Which details did you keep in your sketch?'],
  ['Predict the next side view. On which side will the beak appear? Mark its tip on your sketch.',
   'Compare the two side views. What could you flip in your animation? What would you redraw?'],
  ['Sketch the return to the front. Where will the eyes sit in relation to the beak?',
   'Choose the views you would use for a loop. Which extra drawing would make the turn easier to read?']
];
let mode='free', quarter=0, progress=0;
const quarterAngle=Math.PI/2;
const turnStart = new THREE.Quaternion();
let turnDelta=quarterAngle;
function updatePrompt() {
  let hint = defaultDirection;
  const guided = mode==='predict' || mode==='turn' || mode==='compare';
  if (!primitive.visible) {
    hint = 'Which parts of the face will you still see after a quarter turn?';
    if (mode==='free' && running) hint='Pause where the outline changes. Which views would you choose for your loop?';
    if (mode==='predict') hint=turns[quarter][0];
    if (mode==='compare') hint=turns[quarter][1];
    if (mode==='turn') hint='Follow the beak and eyes as the head turns. Compare the new view with your sketch.';
  }
  main.classList.toggle('predicting',guided);
  $('quarterTurns').hidden = guided;
  const labels = stepLabels[axis] || ['Turn −90°', 'Turn +90°'];
  $('leftQuarter').textContent = labels[0];
  $('rightQuarter').textContent = labels[1];
  $('leftQuarter').disabled = $('rightQuarter').disabled = !axis || mode==='step';
  $('predict').textContent=guided?'Free rotation':'Predict a turn';
  if ($('direction').textContent!==hint) $('direction').textContent=hint;
}
function startQuarterTurn(direction) {
  if (!axis || (mode!=='free' && mode!=='predict')) return;
  // Retain the whole pose, including earlier turns about other axes.
  const guided = mode==='predict';
  turnStart.copy(solid.quaternion);
  turnDelta = direction*quarterAngle;
  mode = guided ? 'turn' : 'step';
  progress=0;
  if (reducedMotion.matches) finishTurn();
  else play(true);
}
$('leftQuarter').onclick = () => startQuarterTurn(axis==='Z' ? 1 : -1);
$('rightQuarter').onclick = () => startQuarterTurn(axis==='Z' ? -1 : 1);
function setTurnProgress(fraction) {
  solid.quaternion.setFromAxisAngle(axes[axis],turnDelta*fraction).multiply(turnStart).normalize();
}
function finishTurn() {
  if (mode==='turn') solid.quaternion.setFromAxisAngle(axes.Y,((quarter+1)%4)*quarterAngle);
  else setTurnProgress(1);
  mode=mode==='turn'?'compare':'free';
  play(false);
  render();
}
function tick(now) {
  if (!running) return;
  const delta = Math.min((now-lastTime)/1000,.05);
  lastTime = now;
  if (mode==='turn' || mode==='step') {
    progress = Math.min(1,progress + delta/(mode==='turn' ? 2 : 1));
    if (progress===1) return finishTurn();
    const eased=progress*progress*(3-2*progress);
    setTurnProgress(eased);
  } else {
    // The free rotation axes stay fixed in world space.
    solid.rotateOnWorldAxis(axes[axis], Math.PI/6 * delta);
    solid.quaternion.normalize();
  }
  render();
  frame = requestAnimationFrame(tick);
}
function play(active, pausedSpin=false) {
  cancelAnimationFrame(frame);
  running = active;
  if (running) {
    lastTime = performance.now();
    frame = requestAnimationFrame(tick);
  }
  $('toggleAuto').disabled = !axis;
  $('toggleAuto').textContent = running ? 'Pause' : 'Start spinning';
  if (pausedSpin || (mode==='turn' && !running)) $('toggleAuto').textContent='Resume';
  if (mode==='step' && !running) $('toggleAuto').textContent='Finish quarter turn';
  if (mode==='predict') $('toggleAuto').textContent='Show quarter turn (90°)';
  if (mode==='compare') $('toggleAuto').textContent='Predict next turn';
  updatePrompt();
  $('state').classList.toggle('running',running);
  $('state').textContent = axis ? axis+' axis · '+(running?'Rotating':'Paused') : 'Paused';
  for (const b of axisButtons) {
    b.disabled = mode==='step';
    b.setAttribute('aria-pressed', String(axis===b.dataset.axis));
  }
}
for (const button of axisButtons) {
  button.onclick = () => {
    if (!primitive.visible || mode==='step') return;
    mode='free';
    axis = button.dataset.axis;
    play(false);
  };
}
$('toggleAuto').onclick = () => {
  if (mode==='predict') {
    startQuarterTurn(1);
  } else if (mode==='compare') {
    quarter=(quarter+1)%4;
    mode='predict';
    play(false);
  } else play(!running, running && mode==='free');
};
$('predict').onclick = () => {
  if (mode==='free' || mode==='step') {
    mode='predict';
    resetRotation();
  } else {
    mode='free';
    play(false);
  }
};
function resetRotation() {
  quarter=0;
  if (mode==='step') mode='free';
  else if (mode!=='free') mode='predict';
  axis = primitive.visible ? null : 'Y';
  play(false);
  solid.quaternion.identity();
  stripes.quaternion.identity();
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
  const scale = primitive.visible
    ? Math.min(w/5.35, (h-(w>600 ? 32 : 110))/6.0)
    : Math.min((w-24)/5, (h-(w>600 ? 28 : 94))/5.15);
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
const params=new URLSearchParams(location.search);
const initialShape = [...shapeButtons].find(button=>button.dataset.shape===params.get('shape'));
if (initialShape) chooseShape(initialShape,params.get('predict')==='1');
