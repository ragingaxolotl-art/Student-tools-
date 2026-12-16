// Configure PRESET_PIN_HASH as a private Worker environment secret.
const POSE_IDS=new Set(['rest','m','f','th','t','l','k','s','ch','r','w','ee','eh','ah','oh','oo']);
const LIMITS={jaw:[0,1],forward:[0,1],width:[.28,.87],pucker:[0,1],lipDepth:[-1,1],upperLipDepth:[-1,1],lowerLipDepth:[-1,1],upperLipThickness:[0,1],lowerLipThickness:[0,1],lowerSkinDepth:[-.5,1],seal:[0,1],upper:[-1.5,1],lower:[-.5,2.2],tongueUp:[0,1],tongueMiddle:[0,1],tongueForward:[0,1],tongueCurl:[-.5,1],tongueUnderCurl:[0,1],tongueSide:[-1,1],tongueBack:[0,1]};
const COMPAT_DEFAULTS={lowerSkinDepth:0};
const json=(body,status=200)=>Response.json(body,{status,headers:{'cache-control':'no-store','x-content-type-options':'nosniff'}});
async function body(request){
  if(Number(request.headers.get('content-length')||0)>16384)throw Object.assign(Error('Request is too large.'),{status:413});
  try{return await request.json()}catch{throw Object.assign(Error('Invalid request.'),{status:400})}
}
async function pinIsValid(pin,env){
  const PIN_HASH=env.PRESET_PIN_HASH;
  if(typeof PIN_HASH!=='string'||!/^[a-f0-9]{64}$/.test(PIN_HASH))return false;
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(String(pin??'')));
  const hash=[...new Uint8Array(bytes)].map(x=>x.toString(16).padStart(2,'0')).join('');
  let difference=hash.length^PIN_HASH.length;for(let i=0;i<Math.min(hash.length,PIN_HASH.length);i++)difference|=hash.charCodeAt(i)^PIN_HASH.charCodeAt(i);
  return difference===0;
}
async function requirePin(payload,env){if(!await pinIsValid(payload.pin,env))throw Object.assign(Error('Incorrect PIN.'),{status:403})}
function validatePose(id,values){
  if(!POSE_IDS.has(id)||!values||typeof values!=='object'||Array.isArray(values))throw Object.assign(Error('Invalid viseme.'),{status:400});
  const clean={};for(const [key,[min,max]] of Object.entries(LIMITS)){const value=Number.isFinite(values[key])?values[key]:COMPAT_DEFAULTS[key];if(!Number.isFinite(value)||value<min||value>max)throw Object.assign(Error('Invalid viseme values.'),{status:400});clean[key]=value}
  return clean;
}
async function api(request,env,url){
  if(!env.DB)throw Error('Shared viseme storage is unavailable.');
  const origin=request.headers.get('origin');if(origin&&origin!==url.origin)throw Object.assign(Error('Cross-site changes are not allowed.'),{status:403});
  const version=request.headers.get('x-viseme-version')==='v16'?'v16':null,prefix=version?`${version}:`:'';
  if(request.method==='GET'&&url.pathname==='/api/presets'){
    const result=await env.DB.prepare('SELECT viseme_id, values_json FROM viseme_presets ORDER BY viseme_id').all(),presets={};
    for(const row of result.results||[]){if(version&&!row.viseme_id.startsWith(prefix)||!version&&row.viseme_id.includes(':'))continue;const id=version?row.viseme_id.slice(prefix.length):row.viseme_id;if(!POSE_IDS.has(id))continue;try{presets[id]=validatePose(id,JSON.parse(row.values_json))}catch{}}
    return json({presets});
  }
  const payload=await body(request);await requirePin(payload,env);
  if(request.method==='POST'&&url.pathname==='/api/presets/unlock')return json({ok:true});
  if(request.method==='DELETE'&&url.pathname==='/api/presets'){if(version)await env.DB.prepare("DELETE FROM viseme_presets WHERE viseme_id LIKE ?").bind(`${prefix}%`).run();else await env.DB.prepare("DELETE FROM viseme_presets WHERE viseme_id NOT LIKE '%:%'").run();return json({ok:true})}
  const match=url.pathname.match(/^\/api\/presets\/([a-z]+)$/);if(!match||!POSE_IDS.has(match[1]))return json({error:'Not found.'},404);
  const id=match[1],storedId=`${prefix}${id}`;
  if(request.method==='PUT'){
    const values=validatePose(id,payload.values);
    await env.DB.prepare('INSERT INTO viseme_presets (viseme_id, values_json, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP) ON CONFLICT(viseme_id) DO UPDATE SET values_json = excluded.values_json, updated_at = CURRENT_TIMESTAMP').bind(storedId,JSON.stringify(values)).run();
    return json({ok:true,viseme:id});
  }
  if(request.method==='DELETE'){await env.DB.prepare('DELETE FROM viseme_presets WHERE viseme_id = ?').bind(storedId).run();return json({ok:true})}
  return json({error:'Method not allowed.'},405);
}
export default{
  async fetch(request,env){
    const url=new URL(request.url);
    try{
      if(url.pathname==='/api/presets'||url.pathname.startsWith('/api/presets/'))return await api(request,env,url);
      if(!env.ASSETS?.fetch)return new Response('Site assets are unavailable.',{status:503});
      // The Worker asset binding does not automatically resolve directory
      // requests. Map the homepage and archived version folders explicitly.
      if((request.method==='GET'||request.method==='HEAD')&&url.pathname.endsWith('/')){
        const assetUrl=new URL(url);assetUrl.pathname+='index.html';
        return env.ASSETS.fetch(new Request(assetUrl,request));
      }
      return env.ASSETS.fetch(request);
    }catch(error){return json({error:error instanceof Error?error.message:'Unexpected error.'},error?.status||500)}
  }
};
