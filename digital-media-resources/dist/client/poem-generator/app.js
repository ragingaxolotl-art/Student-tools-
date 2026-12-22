import {forms, moods, prompts, pick, freshPoem, nextLines, rhymes, syllables, useDictionary} from './verse.js';
import {plainText, saveFile, illustration} from './export.js';
import {icon} from './icons.js';
import {details, promptFields, suggestWord} from './prompts.js';

const get = id => document.getElementById(id);
const all = selector => Array.from(document.querySelectorAll(selector));
const text = (tag,value,cls) => {
  const el=document.createElement(tag);
  el.textContent=value;
  if (cls) el.className=cls;
  return el;
};
all('i[data-icon]').forEach(el=>el.replaceChildren(icon(el.dataset.icon)));
const lexicon = import('../vendor/cmudict.js').then(({dictionary})=>useDictionary(dictionary)).catch(()=>{});
const storageKey='student-tools.poems.v1';
const fields=['topic','detail','place','mood','count','shape','character'];
const example = {
  input:{form:'quick',topic:'fox',detail:'quiet',place:'pine forest',mood:'dreamy',count:'2',shape:'diamond',character:'thing',
    words:{quality:'tiny',animal:'owl',object:'lantern',color:'golden',action:'dancing',sound:'chime'}},
  title:'The Moonlit Fox', author:'', art:'forest',
  body:`The pine forest cradles the moon,
A quiet fox hums half a tune.
A tiny owl keeps dancing time
To every golden lantern’s chime.

A silver river curls from sight,
Unspooling ribbons through the night.
By dawn the only clues are two
Small tracks that shine with morning dew.`
};
let drafts=[example], current=0, selectedForm='quick', messageTimer, speaking=null;
try {
  const saved=JSON.parse(sessionStorage.getItem(storageKey));
  if (saved?.drafts?.[saved.current] && saved.drafts.every(d=>Object.hasOwn(forms,d.input.form) &&
    typeof d.body==='string' && typeof d.title==='string' && ['forest','coast','sky','plain'].includes(d.art))) {
    drafts=saved.drafts;
    current=saved.current;
  }
} catch { /* The tool also works when the browser disables storage. */ }
const active=()=>drafts[current];
function storeDrafts() {
  try { sessionStorage.setItem(storageKey,JSON.stringify({drafts,current})); } catch {}
}
function notice(message) {
  clearTimeout(messageTimer);
  get('notice').textContent=message;
  messageTimer=setTimeout(()=>{get('notice').textContent='';},2700);
}
const extra = key=>'word-'+key;
const keys = ()=>promptFields(selectedForm,Number(get('count').value));
const wordInputs = ()=>all('#words input');
const currentWords = ()=>Object.fromEntries(keys().filter(k=>get(extra(k))).map(k=>[k,get(extra(k)).value.trim()]));
const lengths={quick:2,free:3,couplets:3};
let custom={};
function renderWords() {
  all('#words .extra').forEach(el=>el.remove());
  for (const key of keys()) {
    const [label,example]=details[key];
    const wrapper=text('div','','extra');
    const field=text('div','','field');
    const caption=text('label',label);
    const input=document.createElement('input');
    input.id=caption.htmlFor=extra(key);
    input.placeholder=example;
    input.value=custom[key]??suggestWord(key,wordInputs().map(el=>el.value));
    input.autocomplete='off';
    input.required=true;
    input.maxLength=32;
    const shuffle=document.createElement('button');
    shuffle.type='button';
    shuffle.setAttribute('aria-label','Suggest another '+label.toLowerCase());
    shuffle.title=shuffle.getAttribute('aria-label');
    shuffle.append(icon('shuffle'));
    shuffle.onclick=()=>{input.value=suggestWord(key,wordInputs().map(el=>el.value));};
    field.append(input,shuffle);
    wrapper.append(caption,field);
    get('words').append(wrapper);
  }
}
function readInput() {
  return {form:selectedForm,words:currentWords(),...Object.fromEntries(fields.map(f=>[f,get(f).value.trim()]))};
}
function changeForm(form,draftInput) {
  if (!draftInput) Object.assign(custom,currentWords());
  else custom={...draftInput.words};
  selectedForm=form;
  const [name,help]=forms[form];
  get('typeName').textContent=name;
  get('typeHelp').textContent=help;
  get('type').title=help;
  get('generator').classList.toggle('quick',form==='quick');
  get('typeIcon').replaceChildren(icon(form));
  get('topicLabel').textContent=({acrostic:'Word to spell', love:'Who or what do you love?',cinquain:'Topic (one noun)',alliteration:'Starting word'})[form] || 'Topic';
  get('countText').textContent=form==='couplets'?'Pairs of lines':'Stanzas';
  get('countLabel').hidden=!Object.hasOwn(lengths,form);
  if (!get('countLabel').hidden) {
    if (draftInput) lengths[form]=Number(draftInput.count)||lengths[form];
    const min=form==='quick'?2:1;
    get('count').replaceChildren();
    for (let n=min;n<=6;n++) {
      const label=form==='free'?n:n+'  ·  '+n*(form==='quick'?4:2)+' lines';
      get('count').add(new Option(label,n,false,n===lengths[form]));
    }
  }
  renderWords();
  get('shapeLabel').hidden=form!=='concrete';
  get('characterLabel').hidden=form!=='limerick';
  get('options').hidden=get('countLabel').hidden && get('shapeLabel').hidden && get('characterLabel').hidden;
  if (form==='limerick' && get('character').value==='name') get('topicLabel').textContent='Character name';
  get('error').textContent='';
}
function displayChoices() {
  const query=get('search').value.trim().toLowerCase();
  const choices=Object.entries(forms).filter(([,info])=>info.join(' ').toLowerCase().includes(query));
  get('formList').replaceChildren(...choices.map(([id,[name,help,group]])=>{
    const el=document.createElement('button');
    el.className='choice';
    el.dataset.group=group;
    el.setAttribute('aria-pressed',String(id===selectedForm));
    const image=text('span','','choiceIcon');
    image.append(icon(id));
    el.append(image,text('b',name),text('small',help));
    el.onclick=()=>{ changeForm(id); get('chooser').close(); get('topic').focus({preventScroll:true}); get('topic').select(); };
    return el;
  }));
  if (!choices.length) get('formList').append(text('p','No match. Try “haiku” or “rhyme”.','help'));
}
get('type').onclick=get('browse').onclick=()=>{
  get('search').value='';
  displayChoices();
  get('chooser').showModal();
};
get('search').oninput=displayChoices;
get('search').onkeydown=e=>{if(e.key==='Enter' && get('formList').children.length===1) get('formList').querySelector('button')?.click();};
all('dialog .close').forEach(button=>{button.onclick=()=>button.closest('dialog').close();});

function showPaper(draft) {
  const {title,author,body,art,center,input,hint}=draft;
  get('art').value=art;
  get('paper').dataset.art=art;
  get('illustration').hidden=art==='plain';
  if (art!=='plain') get('illustration').src=art+'.webp';
  get('writing').classList.toggle('center',Boolean(center));
  get('poemTitle').textContent=title;
  get('byline').hidden=!author;
  get('byline').textContent=author?'by '+author:'';
  const stanzas=body.split(/\n\s*\n/);
  get('poem').replaceChildren(...stanzas.map(stanza=>{
    const p=document.createElement('p');
    stanza.split('\n').forEach((row,i)=>{
      if (i) p.append('\n');
      if (input.form==='acrostic' && row) {
        const first=Array.from(row)[0];
        p.append(text('strong',first),row.slice(first.length));
      } else p.append(row);
    });
    return p;
  }));
  const count=body.split('\n').filter(l=>l.trim()).length;
  get('summary').textContent=[forms[input.form][0],count+(count===1?' line':' lines'),
    stanzas.length>1 ? stanzas.length+' stanzas' : ''].filter(Boolean).join(' · ');
  get('hint').hidden=!hint;
  get('hint').textContent=hint||'';
  get('continuation').hidden=input.form!=='line';
  if (input.form==='line') displaySuggestions();
}
function openDraft(index) {
  stopVoice();
  current=index;
  const draft=active();
  fields.filter(f=>f!=='count').forEach(f=>get(f).value=draft.input[f]??example.input[f]);
  changeForm(draft.input.form,draft.input);
  showPaper(draft);
  get('undo').disabled=index===0;
  get('redo').disabled=index===drafts.length-1;
  storeDrafts();
}
function addDraft(draft) {
  drafts=[...drafts,draft].slice(-30);
  openDraft(drafts.length-1);
}
function revealDraft() {
  const preview=get('preview');
  if (matchMedia('(max-width:800px)').matches || preview.getBoundingClientRect().top<0) {
    preview.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});
  }
}
get('undo').onclick=()=>openDraft(current-1);
get('redo').onclick=()=>openDraft(current+1);
get('art').onchange=e=>{
  active().art=e.target.value;
  showPaper(active());
  storeDrafts();
};
get('history').onclick=()=>{
  const entries=drafts.map((draft,i)=>{
    const button=document.createElement('button');
    if (current===i) button.setAttribute('aria-current','true');
    button.append(text('span',draft.title+(current===i?' · Current':'')),
      text('small',forms[draft.input.form][0]+' · '+draft.body.split('\n')[0]));
    button.onclick=()=>{openDraft(i); get('past').close(); revealDraft();};
    return button;
  });
  get('historyList').replaceChildren(...entries.reverse());
  get('past').showModal();
};

async function create(art=get('art').value) {
  const input=readInput();
  get('error').textContent='';
  const blank=wordInputs().find(el=>!/[\p{L}\p{N}]/u.test(el.value));
  if (blank) {
    get('error').textContent='Add a word in each field or choose Fill blanks.';
    blank.focus();
    return;
  }
  if (['haiku','tanka','sonnet'].includes(input.form)) await lexicon;
  try {
    const recent=[active(),...drafts.slice().reverse().filter(d=>d!==active())];
    const generated=freshPoem(input,recent);
    addDraft({input,art,author:active().author,...generated});
    revealDraft();
    notice(input.form==='line'?'First line ready. Choose a line below.':'New draft ready');
  } catch(error) {
    get('error').textContent=error.message;
    get('topic').focus();
  }
}
get('generator').onsubmit=e=>{e.preventDefault();create();};
get('character').onchange=()=>changeForm(selectedForm);
get('count').onchange=()=>{
  Object.assign(custom,Object.fromEntries(all('#words .extra input').map(el=>[el.id.slice(5),el.value])));
  lengths[selectedForm]=Number(get('count').value);
  renderWords();
};
get('another').onclick=()=>get('generator').requestSubmit();
get('clearWords').onclick=()=>{
  custom={};
  wordInputs().forEach(input=>{input.value='';});
  get('error').textContent='';
  get('topic').focus();
};
get('fillWords').onclick=()=>{
  for (const field of wordInputs()) {
    if (field.value.trim()) continue;
    if (field.id.startsWith('word-')) field.value=suggestWord(field.id.slice(5),wordInputs().map(el=>el.value));
    else get('words').querySelector('[data-shuffle="'+field.id+'"]').click();
  }
  get('error').textContent='';
};
get('surprise').onclick=()=>{
  const [subject,adj,place,art]=pick(prompts.filter(row=>row[0]!==get('topic').value));
  get('topic').value=subject;
  get('detail').value=adj;
  get('place').value=place;
  get('mood').value=pick(Object.keys(moods).filter(x=>x!==get('mood').value));
  custom={};
  renderWords();
  create(get('art').value==='plain'?'plain':art);
};
all('[data-shuffle]').forEach(button=>{
  const key=button.dataset.shuffle;
  const pool=prompts.map(row=>row[fields.indexOf(key)]);
  button.onclick=()=>{
    get(key).value=pick(pool.filter(v=>v!==get(key).value));
    get('error').textContent='';
  };
});

function addLine(line) {
  const draft=active();
  if (!line.trim()) return;
  if (draft.body.length+line.length>=4000) {
    notice('This draft is full. Save it before starting a new one.');
    return;
  }
  addDraft({...draft,body:draft.body+'\n'+line.trim()});
  get('line').value='';
}
function displaySuggestions() {
  const previous=all('#suggestions button').map(button=>button.textContent);
  const lines=nextLines(active().input,active().body,previous);
  get('suggestions').replaceChildren(...lines.map(line=>{
    const button=text('button',line);
    button.onclick=()=>addLine(line);
    return button;
  }));
}
get('moreLines').onclick=displaySuggestions;
get('ownLine').onsubmit=e=>{e.preventDefault();addLine(get('line').value);};
get('edit').onclick=()=>{
  stopVoice();
  const draft=active();
  get('editTitle').value=draft.title;
  get('author').value=draft.author;
  get('editBody').value=draft.body;
  get('editor').showModal();
};
get('editForm').onsubmit=e=>{
  e.preventDefault();
  const body=get('editBody').value.trim();
  const title=get('editTitle').value.trim();
  if (!body||!title) {get(!title?'editTitle':'editBody').focus();return;}
  addDraft({...active(),body,title,author:get('author').value.trim(),hint:''});
  get('editor').close();
  notice('Changes saved in this tab');
};
function findRhymes() {
  const word=get('rhymeInput').value.trim();
  const result=rhymes(word);
  get('rhymeList').textContent=word?result.join(' · ')||'No match in this word list. Try a different ending.':'Enter a word to see suggestions.';
}
get('rhymeInput').oninput=findRhymes;
get('tools').onclick=async()=>{
  await lexicon;
  get('rhymeInput').value=active().body.split('\n')[0].match(/[\p{L}’']+(?=\P{L}*$)/u)?.[0]||'';
  findRhymes();
  const lines=active().body.split('\n').filter(line=>line.trim());
  get('meter').replaceChildren(...lines.map(line=>{
    const row=document.createElement('p');
    row.append(text('span',line),text('b',syllables(line)));
    return row;
  }));
  get('wordTools').showModal();
  get('rhymeInput').select();
};

function stopVoice() {
  if (speaking) {
    speaking=null;
    speechSynthesis.cancel();
  }
  get('listen').querySelector('span').textContent='Listen';
  get('listen').querySelector('i').replaceChildren(icon('sound'));
}
if ('speechSynthesis' in window && 'SpeechSynthesisUtterance' in window) {
  const voice=()=>speechSynthesis.getVoices().find(v=>v.localService && /^en[-_]/i.test(v.lang));
  function checkVoice() { get('listen').hidden=!voice(); }
  speechSynthesis.addEventListener('voiceschanged',checkVoice);
  checkVoice();
  get('listen').onclick=()=>{
    if (speaking) { stopVoice();return; }
    const read=new SpeechSynthesisUtterance(plainText(active()));
    read.voice=voice();
    if (!read.voice) { notice('No English voice is installed on this device.');return; }
    read.rate=.89;
    read.lang=read.voice.lang;
    read.onend=()=>{if (speaking===read) stopVoice();};
    read.onerror=()=>{if (speaking===read) {stopVoice();notice('Read aloud is unavailable on this device.');}};
    speaking=read;
    get('listen').querySelector('span').textContent='Stop';
    get('listen').querySelector('i').replaceChildren(icon('stop'));
    speechSynthesis.speak(read);
  };
  window.addEventListener('pagehide',stopVoice);
} else get('listen').hidden=true;

get('copy').onclick=async()=>{
  const value=plainText(active());
  try {
    await navigator.clipboard.writeText(value);
    notice('Poem copied');
  } catch {
    get('toCopy').value=value;
    get('copyFallback').showModal();
    get('toCopy').select();
  }
};
function toggleMenu(open) {
  get('exportMenu').hidden=!open;
  get('save').setAttribute('aria-expanded',String(open));
}
get('save').onclick=()=>toggleMenu(get('exportMenu').hidden);
document.addEventListener('click',e=>{if (!e.target.closest('#save')) toggleMenu(false);});
document.addEventListener('focusin',e=>{if (!e.target.closest('.menu')) toggleMenu(false);});
document.addEventListener('keydown',e=>{
  if (e.key==='Escape' && !get('exportMenu').hidden) {
    toggleMenu(false);
    get('save').focus();
  }
});
get('print').onclick=()=>{toggleMenu(false);window.print();};
get('text').onclick=()=>{
  saveFile(active(),'txt',new Blob([plainText(active())+'\n'],{type:'text/plain;charset=utf-8'}));
};
get('picture').onclick=async()=>{
  const draft=active();
  try {
    saveFile(draft,'png',await illustration(draft,draft.art));
  } catch(error) {
    notice(error.message||'Could not create a picture. Try saving the text.');
  }
};
openDraft(current);
