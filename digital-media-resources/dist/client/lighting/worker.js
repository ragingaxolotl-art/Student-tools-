import {renderScene} from './render.js';
self.onmessage=({data:{state,width,height,id}})=>{const {pixels,camera}=renderScene(state,width,height);self.postMessage({pixels,width,height,camera,id,state},[pixels.buffer])};
