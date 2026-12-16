// A convenience lock for poses saved only on this browser, separate from the shared editor.
const key='digitalMediaResources:localEditorPin';
export function browserPinHint(){
  try {
    return localStorage.getItem(key)
      ? 'Enter your local PIN. Saved poses stay in this browser.'
      : 'Choose a 4-digit PIN to save poses in this browser.';
  } catch { return 'Enable browser storage to save poses here.'; }
}
export async function verifyBrowserPin(pin){
  if(!/^\d{4}$/.test(String(pin)))return false;
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(String(pin)));
  const digest=Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('');
  try {
    const saved=localStorage.getItem(key);
    if(saved)return saved===digest;
    localStorage.setItem(key,digest);
    return true;
  } catch { return false; }
}
