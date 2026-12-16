import {DEFAULTS,HAND_DEFAULTS,defaultsFor,renderScene,project} from './render.js';
import {OBJECTS,objectQuery,FISH_NAMES} from './objects.js';
const $=id=>document.getElementById(id),canvas=$('scene'),context=canvas.getContext('2d',{alpha:false}),state={...DEFAULTS,...HAND_DEFAULTS,object:'hand'};
let worker=null,busy=false,pending=null,serial=0,lastResult=null,drag=null,refineTimer=null;
function overlay(result){
  if(!$('guides').checked)return;
  const {camera:c,width:w,height:h,state:s}=result,raw=project([s.x,s.y,s.z],c,w,h),foot=project([s.x,0,s.z],c,w,h),scale=w/$('stage').clientWidth;
  const off=!raw||raw[0]<16*scale||raw[0]>w-160*scale||raw[1]<65*scale||raw[1]>h-45*scale;
  const point=raw?[Math.max(18*scale,Math.min(w-165*scale,raw[0])),Math.max(70*scale,Math.min(h-45*scale,raw[1]))]:[w-165*scale,70*scale];
  context.save();context.lineWidth=1.5*scale;context.strokeStyle='#f5d47c99';context.setLineDash([5*scale,5*scale]);
  if(foot){context.beginPath();context.moveTo(...point);context.lineTo(...foot);context.stroke();context.setLineDash([]);context.beginPath();context.ellipse(foot[0],foot[1],7*scale,3*scale,0,0,Math.PI*2);context.stroke()}
  context.setLineDash([]);context.fillStyle='#fff1a1';context.shadowColor='#ffe07e';context.shadowBlur=12*scale;context.beginPath();context.arc(point[0],point[1],7*scale,0,Math.PI*2);context.fill();context.shadowBlur=0;
  context.font=`bold ${12*scale}px system-ui`;const label=off?'LIGHT · outside view':'LIGHT';context.lineWidth=4*scale;context.strokeStyle='#162131';context.strokeText(label,point[0]+12*scale,point[1]+4*scale);context.fillText(label,point[0]+12*scale,point[1]+4*scale);context.restore();
}
function paint(result){lastResult=result;canvas.width=result.width;canvas.height=result.height;context.putImageData(new ImageData(result.pixels,result.width,result.height),0,0);overlay(result)}
function complete(result){busy=false;const rect=$('stage').getBoundingClientRect();if(Math.abs(result.width/result.height-rect.width/rect.height)<.01)paint(result);if(pending){const next=pending;pending=null;send(next)}}
function send(job){busy=true;if(worker)worker.postMessage(job);else setTimeout(()=>{const {pixels,camera}=renderScene(job.state,job.width,job.height);complete({...job,pixels,camera})},0)}
function requestRender(preview=false){
  clearTimeout(refineTimer);
  const rect=$('stage').getBoundingClientRect(),sculpture=['pose','hand'].includes(state.object),cap=preview?(sculpture?480:380):sculpture?1600:1200;
  const width=Math.max(1,Math.min(cap,Math.round(rect.width*(preview?1:Math.min(2,Math.max(1.5,window.devicePixelRatio||1)))))),height=Math.max(1,Math.round(width*rect.height/rect.width)),job={state:{...state},width,height,id:++serial};
  if(busy)pending=job;else send(job);
  if(preview)refineTimer=setTimeout(()=>requestRender(),220);
}
try{worker=new Worker(new URL('./worker.js',import.meta.url),{type:'module'});worker.onmessage=e=>complete(e.data);worker.onerror=()=>{worker?.terminate();worker=null;busy=false;pending=null;requestRender()}}catch{}
const fields=[['lightX','x','xValue'],['lightY','y','yValue'],['lightZ','z','zValue'],['brightness','brightness','brightnessValue']];
function labels(){for(const [id,key,out] of fields){$(id).value=state[key];$(out).textContent=key==='brightness'?`${state[key]}%`:state[key].toFixed(1)}const inside=objectQuery(state).contains(state.x,state.y,state.z);$('status').textContent=inside?'The light is inside the object. Move it outside to light the surface.':state.brightness===0?'Light off. Only the faint background light remains.':''}
function chooseObject(shape){state.object=shape;document.querySelectorAll('[data-object]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.object===shape)));$('fishChoices').hidden=shape!=='fish';const name=shape==='fish'?FISH_NAMES[state.fish]:OBJECTS.find(o=>o[0]===shape)[1];$('objectCaption').textContent=`${name} · One light`;canvas.setAttribute('aria-label',`3D ${name.toLowerCase()} on a flat surface. Drag to orbit. Use the light sliders to change its illumination.`);$('snapshotStatus').textContent='';labels();requestRender(true)}
document.querySelectorAll('[data-object]').forEach(b=>b.onclick=()=>{if(['pose','hand'].includes(b.dataset.object)){Object.assign(state,defaultsFor(b.dataset.object));$('guides').checked=false}$('poseCredit').hidden=b.dataset.object!=='pose';$('handCredit').hidden=b.dataset.object!=='hand';chooseObject(b.dataset.object)});$('fishSelect').onchange=e=>{state.fish=Number(e.target.value);chooseObject('fish')};
for(const [id,key] of fields){$(id).addEventListener('input',e=>{state[key]=Number(e.target.value);labels();requestRender(true)});$(id).addEventListener('change',()=>requestRender())}
$('guides').onchange=()=>{if(lastResult)paint(lastResult)};$('reset').onclick=()=>{const defaults=defaultsFor(state.object);for(const key of ['x','y','z','brightness'])state[key]=defaults[key];labels();requestRender()};
$('viewReset').onclick=()=>{const defaults=defaultsFor(state.object);for(const key of ['yaw','pitch'])state[key]=defaults[key];requestRender()};
$('snapshot').onclick=async()=>{
  const button=$('snapshot'),captured={...state},rect=$('stage').getBoundingClientRect();button.disabled=true;$('snapshotStatus').textContent='Preparing PNG…';
  try{
    await new Promise(resolve=>setTimeout(resolve,0));
    // Re-render the captured settings at full resolution, even if a slider preview is pending.
    const width=1600,height=Math.round(width*rect.height/rect.width),{pixels}=renderScene(captured,width,height),image=document.createElement('canvas');image.width=width;image.height=height;
    image.getContext('2d').putImageData(new ImageData(pixels,width,height),0,0);
    const blob=await new Promise(resolve=>image.toBlob(resolve,'image/png'));if(!blob)throw Error('PNG could not be created.');
    const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=`${captured.object}${captured.object==='fish'?'-'+(captured.fish+1):''}-lighting-${new Date().toISOString().replace(/[:.]/g,'-')}.png`;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
    $('snapshotStatus').textContent='PNG downloaded. The image includes the object and shadow, without controls or light guides.';
  }catch(error){$('snapshotStatus').textContent=`Could not save the PNG. ${error.message}`}finally{button.disabled=false}
};
canvas.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,yaw:state.yaw,pitch:state.pitch};canvas.setPointerCapture(e.pointerId)};canvas.onpointermove=e=>{if(!drag)return;state.yaw=drag.yaw-(e.clientX-drag.x)*.008;state.pitch=Math.max(.08,Math.min(1.35,drag.pitch+(e.clientY-drag.y)*.006));requestRender(true)};canvas.onpointerup=canvas.onpointercancel=()=>{drag=null;requestRender()};
canvas.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();if(e.key==='ArrowLeft')state.yaw-=.12;if(e.key==='ArrowRight')state.yaw+=.12;if(e.key==='ArrowUp')state.pitch=Math.min(1.35,state.pitch+.1);if(e.key==='ArrowDown')state.pitch=Math.max(.08,state.pitch-.1);requestRender()};
new ResizeObserver(()=>requestRender(true)).observe($('stage'));$('guides').checked=false;$('handCredit').hidden=false;chooseObject('hand');
