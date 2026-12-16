import * as T from 'three';
import {OrbitControls} from '../vendor/OrbitControls.js';
import {GLTFLoader} from '../vendor/loaders/GLTFLoader.js';
import {createSimpleBird} from './simple-bird.js';
import {startClipsAtZero} from './animation.js';
const $=id=>document.getElementById(id),scene=new T.Scene();scene.background=new T.Color('#dce8f0');
const gradient=new T.DataTexture(new Uint8Array([80,155,225,255]),4,1,T.RedFormat);gradient.minFilter=gradient.magFilter=T.NearestFilter;gradient.needsUpdate=true;
scene.add(new T.HemisphereLight('#ffffff','#758199',2));const light=new T.DirectionalLight('#ffffff',3);light.position.set(-3,5,5);scene.add(light);
const camera=new T.OrthographicCamera(-3.5,3.5,2.5,-2.5,.01,100),side=new T.OrthographicCamera(-3.5,3.5,2.5,-2.5,.01,100);side.position.set(0,0,10);side.lookAt(0,0,0);
function renderer(id){const r=new T.WebGLRenderer({canvas:$(id),antialias:true,powerPreference:'low-power'});r.setPixelRatio(Math.min(devicePixelRatio||1,2));r.outputColorSpace=T.SRGBColorSpace;return r}
const mainRenderer=renderer('bird3d'),sideRenderer=renderer('bird2d');
const orbit=new OrbitControls(camera,$('bird3d'));orbit.enablePan=false;orbit.minZoom=.5;orbit.maxZoom=3;orbit.enableDamping=false;
const simple=createSimpleBird(gradient);scene.add(simple.root);const holder=new T.Group();scene.add(holder);
const cache=new Map(),names={simple:'Simple shape bird',artist:'Bird · Blender Artist',flying:'Flying Bird · sandeep.s',alex:'Updated Bird Alex · ahitch3'};
let model='simple',active=null,phase=.09,duration=2,playing=false,autoTurn=false,last=0,request=0,currentAngle=55;
function setCamera(view){camera.up.set(0,1,0);const p={side:[0,0,10],front:[10,0,0],top:[0,10,0],three:[4,2.4,7]}[view];if(view==='top')camera.up.set(-1,0,0);camera.position.set(...p);camera.zoom=1;camera.updateProjectionMatrix();orbit.target.set(0,0,0);orbit.update();document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));render()}
function render(){mainRenderer.render(scene,camera);sideRenderer.render(scene,side)}
function resize(){for(const [r,c,id] of [[mainRenderer,camera,'mainView'],[sideRenderer,side,'sideView']]){const {width,height}=$(id).getBoundingClientRect();r.setSize(width,height,false);const aspect=width/height;c.left=-2.45*aspect;c.right=2.45*aspect;c.top=2.45;c.bottom=-2.45;c.updateProjectionMatrix()}render()}
function totalFrames(){return Math.max(2,Math.round(duration*Number($('fps').value)))}
function setPlaying(value){playing=value;$('play').textContent=value?'Pause flap':'Play flap';$('play').setAttribute('aria-pressed',String(value));last=0}
function sync(){
  const frames=totalFrames(),frame=Math.min(frames-1,Math.floor(phase*frames+1e-7));$('timeline').max=frames-1;$('timeline').value=frame;$('frameReadout').textContent=`Frame ${frame+1} / ${frames} · ${(phase*duration).toFixed(2)} s`;
  if(model==='simple'){
    simple.setAngle(currentAngle);$('pose').value=currentAngle;$('angle').textContent=Math.abs(currentAngle)<.5?'0° · edge-on':`${Math.abs(Math.round(currentAngle))}° ${currentAngle>0?'up':'down'}`;
    const edge=Math.abs(currentAngle)<3;$('shapeBadge').textContent=edge?'Edge-on · a thin line':`Triangle ${currentAngle>0?'up':'down'}`;
    $('explanation').textContent=edge?'The camera sees the triangle’s edge. Turn the 3D view toward the top to find its surface.':'The wing rotates at its joint. Its projected height changes as more of the triangular surface faces the side camera.';
  }else{
    active?.mixer?.setTime(phase*duration);$('pose').value=phase*160-80;$('angle').textContent=`${Math.round(phase*100)}% of motion`;$('shapeBadge').textContent='Side silhouette';$('explanation').textContent='The same rigged pose from a fixed side camera. Try the simple shape bird to isolate the triangle-to-line effect.';
  }
  scene.updateMatrixWorld(true);render();
}
function sample(p){phase=((p%1)+1)%1;currentAngle=65*Math.cos(phase*Math.PI*2);sync()}
function style(){
  const mode=$('display').value;simple.body.visible=mode!=='wing';
  const group=model==='simple'?simple.root:active?.root;if(!group)return;
  group.traverse(o=>{if(!o.isMesh)return;if(o.userData.birdOriginalMaterials)o.material=mode==='original'?o.userData.birdOriginalMaterials:o.userData.birdToonMaterials;const mats=Array.isArray(o.material)?o.material:[o.material];for(const m of mats){if(!m.userData.originalColor)m.userData.originalColor=m.color.clone();m.color.copy(mode==='silhouette'?new T.Color('#172234'):m.userData.originalColor);m.wireframe=mode==='wire';m.needsUpdate=true}});render();
}
const loader=new GLTFLoader();
async function loadModel(key){
  if(cache.has(key))return cache.get(key);
  const files={artist:'bird.glb',flying:'flying-bird.glb',alex:'alex.glb'},gltf=await loader.loadAsync(new URL(`./assets/${files[key]}`,import.meta.url).href);
  if(key==='artist')gltf.scene.traverse(o=>{if(o.name.startsWith('Armature')&&o.name!=='Armature')o.visible=false});
  const anchor=key==='artist'?gltf.scene.getObjectByName('Armature'):gltf.scene;
  gltf.scene.updateMatrixWorld(true);
  const box=new T.Box3().setFromObject(anchor),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3()),scale=3.3/Math.max(size.x,size.y,size.z);
  const content=new T.Group(),root=new T.Group();content.add(gltf.scene);content.position.copy(center).multiplyScalar(-1);root.add(content);root.scale.setScalar(scale);
  if(key!=='artist')root.rotation.y=Math.PI/2;
  const materials=[];gltf.scene.traverse(o=>{if(!o.isMesh)return;o.userData.birdOriginalMaterials=o.material;const originals=Array.isArray(o.material)?o.material:[o.material];const converted=originals.map(m=>{let color=m.color?.clone()||new T.Color('#568bc9');if(key==='artist'&&color.getHSL({}).l<.08)color.set('#426da1');const mat=new T.MeshToonMaterial({color,gradientMap:gradient,side:T.DoubleSide});materials.push(mat);return mat});o.material=Array.isArray(o.material)?converted:converted[0];o.userData.birdToonMaterials=o.material});
  const mixer=new T.AnimationMixer(gltf.scene),result={root,mixer,clips:startClipsAtZero(gltf.animations),materials};cache.set(key,result);return result;
}
function clipOptions(){const clips=model==='simple'?[{name:'Wing flap'}]:active.clips;$('clip').replaceChildren(...clips.map((clip,i)=>{const o=document.createElement('option');o.value=i;o.textContent=clip.name.replaceAll('_',' ');return o}));$('clip').disabled=clips.length<2;setClip()}
function setClip(){if(model==='simple')duration=2;else{active.mixer.stopAllAction();const clip=active.clips[Number($('clip').value)||0];duration=clip?.duration||2;if(clip)active.mixer.clipAction(clip).play()}sample(0)}
async function choose(key){const token=++request;setPlaying(false);$('status').textContent=key==='simple'?'':'Loading bird…';try{const loaded=key==='simple'?null:await loadModel(key);if(token!==request)return;holder.clear();model=key;active=loaded;simple.root.visible=key==='simple';if(loaded)holder.add(loaded.root);$('modelBadge').textContent=names[key];$('poseLabel').textContent=key==='simple'?'Wing angle':'Animation position';document.querySelectorAll('[data-pose]').forEach(b=>b.disabled=key!=='simple');$('display').querySelector('[value=wing]').disabled=key!=='simple';if(key!=='simple'&&$('display').value==='wing')$('display').value='solid';$('modelNote').textContent=key==='simple'?'A round body, cone beak, and two triangular wings. Start here to see the connection.':key==='alex'?'A more detailed bird with three flight motions. Step through a clip to inspect its rigged poses.':'An artist’s rigged bird. Play its original motion or inspect one frame at a time.';clipOptions();style();setCamera('three');$('status').textContent=''}catch(e){$('status').textContent='This bird could not load. The simple shape bird is still available. '+e.message;$('model').value=model}}
$('model').onchange=e=>choose(e.target.value);$('clip').onchange=()=>{setPlaying(false);setClip()};$('display').onchange=style;
$('pose').oninput=e=>{setPlaying(false);if(model==='simple'){currentAngle=Number(e.target.value);phase=Math.acos(T.MathUtils.clamp(currentAngle/65,-1,1))/(2*Math.PI);sync()}else sample((Number(e.target.value)+80)/160*.999999)};
document.querySelectorAll('[data-pose]').forEach(b=>b.onclick=()=>{setPlaying(false);currentAngle=Number(b.dataset.pose);phase=Math.acos(currentAngle/65)/(2*Math.PI);sync()});
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>setCamera(b.dataset.view));
$('play').onclick=()=>setPlaying(!playing);$('turn').onclick=()=>{autoTurn=!autoTurn;$('turn').setAttribute('aria-pressed',String(autoTurn))};
$('reset').onclick=()=>{setPlaying(false);autoTurn=false;$('turn').setAttribute('aria-pressed','false');setCamera('three');sample(0)};
function step(delta){setPlaying(false);const n=totalFrames(),f=delta>0?Math.floor(phase*n+1e-7):Math.ceil(phase*n-1e-7);sample(((f+delta+n)%n)/n)}
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);$('timeline').oninput=e=>{setPlaying(false);sample(Number(e.target.value)/totalFrames())};$('fps').onchange=()=>sync();
$('light').onchange=e=>{light.position.set(...{left:[-3,5,5],right:[3,5,5],top:[0,7,0],front:[0,0,7]}[e.target.value]);render()};
orbit.addEventListener('change',render);new ResizeObserver(resize).observe($('mainView'));new ResizeObserver(resize).observe($('sideView'));
document.addEventListener('visibilitychange',()=>{last=0});
function animate(now){requestAnimationFrame(animate);if(document.hidden){last=0;return}const dt=last?Math.min((now-last)/1000,.06):0;last=now;if(autoTurn){const x=camera.position.x,z=camera.position.z,a=dt*.45;camera.position.x=x*Math.cos(a)+z*Math.sin(a);camera.position.z=z*Math.cos(a)-x*Math.sin(a);camera.lookAt(0,0,0)}if(playing)sample(phase+dt*Number($('speed').value)/duration);else if(autoTurn)render()}
clipOptions();sample(.09);setCamera('three');resize();requestAnimationFrame(animate);
