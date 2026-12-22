export const plainText = draft => [draft.title,draft.author?'by '+draft.author:'', '',draft.body].filter((s,i)=>i!==1||s).join('\n');

export function saveFile(draft, type, blob) {
  const a=document.createElement('a');
  a.download=(draft.title.replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'').slice(0,80)||'Poem')+'.'+type;
  a.href=URL.createObjectURL(blob);
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}

function wrap(ctx, line, max) {
  const rows=[];
  let current='';
  for (const word of line.split(/\s+/u)) {
    const next = current ? current+' '+word : word;
    if (ctx.measureText(next).width<=max) {
      current=next;
      continue;
    }
    if (current) rows.push(current);
    current='';
    for (const ch of word) {
      if (ctx.measureText(current+ch).width>max) {
        rows.push(current);
        current='';
      }
      current+=ch;
    }
  }
  rows.push(current);
  return rows;
}

// Lay out the words separately so a long poem gains space above the art
// instead of being shrunk or clipped to the on-screen preview.
export async function illustration(draft, art) {
  const page=document.createElement('canvas');
  const ctx=page.getContext('2d');
  let image;
  if (art!=='plain') {
    image=new Image();
    image.src=art+'.webp';
    await image.decode();
  }
  const width=1536;
  const left=120, max=image ? 965 : width-left*2;
  const x=draft.center?left+max/2:left;
  const serif='Georgia, "Times New Roman", serif';
  const rows=[];
  let y=90;
  function line(text,font,leading) {
    ctx.font=font;
    for (const row of wrap(ctx,text,max)) {
      rows.push({text:row,font,y});
      y+=leading;
    }
  }
  line(draft.title,'bold 74px '+serif,86);
  if (draft.author) line('by '+draft.author,'italic 36px '+serif,53);
  const divider=y+24;
  y+=image?76:36;
  for (const verse of draft.body.split('\n')) {
    if (verse.trim()) line(verse,'43px '+serif,61);
    else y+=38;
  }
  page.width=width;
  page.height=Math.max(1024,y+(image?(art==='sky'?340:295):95));
  if (page.height>14500) throw new Error('This poem is too long for one image. Save the text or use Print instead.');
  ctx.fillStyle=image?'#fefaef':'white';
  ctx.fillRect(0,0,width,page.height);
  if (image) {
    ctx.drawImage(image,0,page.height-1024,width,1024);
    ctx.fillStyle='#cd8f28';
    const start=draft.center?x-100:x;
    ctx.fillRect(start,divider,75,2);
    ctx.fillRect(start+125,divider,75,2);
    ctx.font='34px '+serif;
    ctx.textAlign='center';
    ctx.fillText('✦',start+100,divider+12);
  }
  ctx.textAlign=draft.center?'center':'left';
  ctx.fillStyle='#192d53';
  ctx.textBaseline='top';
  for (const r of rows) {
    ctx.font=r.font;
    ctx.fillText(r.text,x,r.y);
  }
  return new Promise((resolve,reject)=>page.toBlob(blob=>blob?resolve(blob):reject(new Error('Picture unavailable. Try saving the text.')),'image/png'));
}
