// The original lab and the detailed rig keep independent camera and edit state.
const tabs = [...document.querySelectorAll('.model-tabs [role="tab"]')];
const heading = document.querySelector('.model-heading');
const actions = document.getElementById('realistic-actions');
const status = document.getElementById('realistic-status');
const controllers = new Map();
const loading = new Map();
let current;
let revision = 0;
let pending = {};

function fitViewer() {
  const top = heading.offsetTop + heading.offsetHeight;
  const padding = parseFloat(getComputedStyle(heading.parentElement).paddingBottom);
  document.getElementById('panel-realistic').style.setProperty('--workspace-height', Math.floor(innerHeight-top-padding)+'px');
}
const layout = new ResizeObserver(fitViewer);
layout.observe(heading);
const resourceBar = document.querySelector('.resource-bar');
if (resourceBar) layout.observe(resourceBar);
window.addEventListener('resize',fitViewer);

function loadModel(name) {
  if (!loading.has(name)) {
    const load = name === 'realistic'
      ? import('./realistic/viewer.js').then(module=>module.mount(document.getElementById('realistic-mount')))
      : import('./app.js?model-tabs=1');
    loading.set(name, load);
  }
  return loading.get(name);
}

async function selectModel(name) {
  if (current === name) return;
  const request = ++revision;
  const previous = controllers.get(current);
  if (previous) pending = previous.suspend();
  if (current) window.speechSynthesis?.cancel();
  current = name;
  document.body.dataset.mouth = name;
  document.title = 'Viseme Lab · ' + (name === 'realistic' ? 'Realistic' : 'Cartoony') + ' · Digital Media Resources';
  for (const tab of tabs) {
    const active = tab.dataset.model === name;
    tab.tabIndex = active ? 0 : -1;
    tab.setAttribute('aria-selected', String(active));
    document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
  }
  document.getElementById('cartoony-hint').hidden = name !== 'cartoony';
  actions.hidden = name !== 'realistic' || !controllers.has(name);
  fitViewer();
  try {
    const controller = await loadModel(name);
    controllers.set(name, controller);
    if (request !== revision) return;
    if (name === 'realistic') {
      status.hidden = true;
      actions.hidden = false;
      fitViewer();
    }
    controller.resume(pending);
    pending = {};
  } catch (error) {
    if (request !== revision) return;
    console.error(error);
    loading.delete(name);
    const box = name === 'realistic' ? status : document.getElementById('error');
    box.hidden = false;
    box.classList.remove('hidden');
    box.textContent = name === 'realistic'
      ? 'The realistic model did not load. Check the connection and reload, or use Cartoony.'
      : 'The cartoon viewer needs WebGL. Reload the page or try Realistic.';
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.textContent = 'Reload';
    retry.onclick = () => location.reload();
    box.append(retry);
  }
}

function choose(tab) {
  const name = tab.dataset.model;
  if (current !== name) {
    const url = new URL(location.href);
    url.hash = name === 'realistic' ? 'realistic' : '';
    history.pushState(null, '', url);
    selectModel(name);
  }
}

tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => choose(tab));
  tab.addEventListener('keydown', event => {
    if (event.altKey || event.metaKey || event.ctrlKey) return;
    let next;
    if (event.key === 'ArrowRight') next = (index+1)%tabs.length;
    else if (event.key === 'ArrowLeft') next = (index+tabs.length-1)%tabs.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = tabs.length-1;
    else return;
    event.preventDefault();
    tabs[next].focus();
    choose(tabs[next]);
  });
});
function fromURL() {selectModel(location.hash === '#realistic' ? 'realistic' : 'cartoony')}
window.addEventListener('hashchange', fromURL);
window.addEventListener('popstate', fromURL);
fromURL();
