const $ = (id) => document.getElementById(id);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let selected = { uid: 'd01b254483794de3819786d93e0e1ebf', name: 'Porsche 911 Carrera 4S', user: { displayName: 'Lionsharp Studios' }, viewerUrl: 'https://sketchfab.com/3d-models/d01b254483794de3819786d93e0e1ebf' };
let api, camera, loaded = false, loading = false, interactive = false, generation = 0, loadTimer, searchRequest;
let scrollPending = false, lastCameraTime = 0;
const phases = [['The silhouette', 'A familiar shape. A different dimension.'], ['The reveal', 'From a first impression to the full picture.'], ['Every angle', 'Follow the lines. Explore the details.']];
function safeURL(value, hosts) {
  try { const url = new URL(value); return url.protocol === 'https:' && hosts.some(h => url.hostname === h || url.hostname.endsWith('.' + h)) ? url.href : ''; } catch { return ''; }
}
function thumbnail(model) {
  const images = model.thumbnails?.images || [];
  return safeURL([...images].sort((a,b) => b.width - a.width)[0]?.url, ['sketchfab.com']);
}
function modelURL(model) { return `https://sketchfab.com/3d-models/${model.uid}`; }
async function search(query) {
  query = String(query).trim();
  if (!query || query.length > 100) throw new Error('Enter a vehicle name of 1–100 characters.');
  searchRequest?.abort();
  const request = new AbortController(); searchRequest = request;
  const timeout = setTimeout(() => request.abort('timeout'), 18000);
  $('vehicle').value = query;
  $('results-region').hidden = false;
  $('results-title').textContent = `Models for “${query}”`;
  $('search-status').textContent = 'Searching the vehicle library…';
  $('results').replaceChildren(); $('search-button').textContent = 'Searching…';
  try {
    const params = new URLSearchParams({type:'models', q:query, count:'8', restricted:'false'});
    const response = await fetch(`https://api.sketchfab.com/v3/search?${params}`, {signal:request.signal});
    if (!response.ok) throw new Error(response.status === 429 ? 'The model library is busy. Please try again in a minute.' : 'The model library is unavailable. Please try again.');
    const data = await response.json();
    const models = (data.results || []).filter(m => /^[a-f0-9]{32}$/i.test(m.uid));
    $('search-status').textContent = models.length ? `${models.length} matches. Choose a model to explore. Check the title for the exact variant; creator accuracy varies.` : 'No models found. Try the make and model without a year, or another vehicle.';
    for (const model of models) {
      const card = document.createElement('button'); card.className = 'model-card';
      card.setAttribute('aria-label', `Explore ${model.name} by ${model.user?.displayName || 'its creator'}`);
      const img = document.createElement('img'); img.src = thumbnail(model); img.alt = ''; img.loading = 'lazy';
      const content = document.createElement('div'), title = document.createElement('strong'), author = document.createElement('small');
      title.textContent = model.name; author.textContent = `by ${model.user?.displayName || 'Independent creator'}`;
      content.append(title, author); card.append(img, content);
      card.addEventListener('click', () => selectModel(model)); $('results').append(card);
    }
    return {count:models.length, models:models.map(m=>({id:m.uid,name:m.name}))};
  } catch (error) {
    if (searchRequest !== request) return {cancelled:true};
    $('search-status').textContent = request.signal.aborted ? 'The search took too long. Please try again.' : error.message || 'Unable to connect. Check your connection and try again.';
    return {error:$('search-status').textContent};
  } finally {
    clearTimeout(timeout);
    if (searchRequest === request) $('search-button').textContent = 'Find a vehicle ↗';
  }
}
function selectModel(model) {
  generation++; clearTimeout(loadTimer); api = camera = undefined; loaded = loading = false; interactive = false;
  selected = model;
  $('viewer').src = 'about:blank'; $('viewer-wrap').className = ''; $('viewer-wrap').style.clipPath = 'inset(0 100% 0 0)';
  $('model-title').textContent = model.name.replace(/^\(?FREE\)?\s*/i, '');
  $('model-subtitle').textContent = `by ${model.user?.displayName || 'Independent creator'}`;
  $('model-counter').textContent = 'YOUR SELECTED MODEL';
  $('model-poster').src = thumbnail(model); $('model-poster').alt = model.name;
  $('credit').textContent = `Model by ${model.user?.displayName || 'Independent creator'} · Sketchfab ↗`;
  $('credit').href = $('fallback-link').href = modelURL(model);
  $('viewer-error').hidden = $('loading').hidden = true; $('enter-studio').hidden = false;
  $('reset-view').disabled = $('interact').disabled = true; $('interact').textContent = 'Take control'; $('interact').setAttribute('aria-pressed','false');
  $('viewer-status').textContent = 'Scroll down to load and reveal the model';
  $('results-region').hidden = true;
  $('experience').scrollIntoView({behavior:reduced.matches?'instant':'smooth', block:'start'});
  loadViewer();
}
function viewerFailure(token) {
  if (token !== generation) return;
  clearTimeout(loadTimer); loading = false; loaded = false;
  $('loading').hidden = true; $('viewer-error').hidden = false; $('enter-studio').hidden = true;
  $('viewer-status').textContent = 'Viewer unavailable. Retry or open the creator’s model.';
}
function loadViewer() {
  if (loaded || loading) return;
  const token = ++generation; loading = true;
  $('loading').hidden = false; $('viewer-error').hidden = true; $('enter-studio').hidden = true;
  $('viewer-status').textContent = 'Loading 3D geometry and textures…';
  loadTimer = setTimeout(() => viewerFailure(token), 45000);
  if (!window.Sketchfab) { viewerFailure(token); return; }
  const client = new window.Sketchfab($('viewer'));
  client.init(selected.uid, {
    autostart:1, preload:1, transparent:1, ui_theme:'dark', ui_hint:0,
    success(viewerAPI) {
      if (token !== generation) return;
      api = viewerAPI;
      api.addEventListener('viewerready', () => {
        if (token !== generation) return;
        clearTimeout(loadTimer); loaded = true; loading = false;
        $('loading').hidden = true; $('viewer-error').hidden = true; $('viewer-wrap').classList.add('ready');
        $('reset-view').disabled = $('interact').disabled = false;
        $('viewer-status').textContent = 'Scroll to orbit · Take control to drag and zoom';
        api.getCameraLookAt((error, value) => { if (!error && token === generation) { camera = value; updateScroll(); } });
        if (reduced.matches) setInteractive(true);
        updateScroll();
      });
      api.start();
    },
    error() { viewerFailure(token); }
  });
}
function setInteractive(value) {
  interactive = value; $('viewer-wrap').classList.toggle('interactive', value);
  $('interact').setAttribute('aria-pressed',String(value)); $('interact').textContent = value ? 'Scroll mode' : 'Take control';
  $('viewer-status').textContent = value ? 'Drag to orbit · Pinch or scroll over the model to zoom' : 'Scroll to orbit · Take control to drag and zoom';
  updateScroll();
}
function updateScroll() {
  const section = $('experience'), rect = section.getBoundingClientRect();
  const progress = reduced.matches ? 1 : Math.max(0, Math.min(1, (18 - rect.top) / Math.max(1, section.offsetHeight - innerHeight)));
  if (progress > .04 && !loaded && !loading && $('viewer-error').hidden) loadViewer();
  const reveal = interactive || reduced.matches ? 1 : Math.max(.2, Math.min(1, progress * 2.7));
  $('viewer-wrap').style.clipPath = `inset(0 ${(1-reveal)*100}% 0 0)`;
  $('progress').style.width = `${progress * 100}%`;
  $('scroll-cue').hidden = loaded && (progress > .8 || interactive);
  const phase = Math.min(2, Math.floor(progress * 3));
  $('stage-index').textContent = `0${phase+1}`; $('stage-title').textContent = phases[phase][0]; $('stage-description').textContent = phases[phase][1];
  if (loaded && api && camera && !interactive && !reduced.matches && performance.now() - lastCameraTime > 60) {
    lastCameraTime = performance.now();
    const [x,y,z] = camera.position.map((v,i)=>v-camera.target[i]), angle = progress * Math.PI * 1.4;
    api.setCameraLookAt([camera.target[0]+x*Math.cos(angle)-y*Math.sin(angle),camera.target[1]+x*Math.sin(angle)+y*Math.cos(angle),camera.target[2]+z],camera.target,.1);
  }
}
$('search-form').addEventListener('submit', e => { e.preventDefault(); search($('vehicle').value).catch(e=>$('search-status').textContent=e.message); });
document.querySelectorAll('[data-query]').forEach(button => button.addEventListener('click',()=>search(button.dataset.query)));
$('close-results').addEventListener('click',()=>{searchRequest?.abort();$('results-region').hidden=true;$('vehicle').focus();});
$('enter-studio').addEventListener('click',()=>{loadViewer(); if (!reduced.matches) window.scrollTo({top:scrollY+$('experience').getBoundingClientRect().top+($('experience').offsetHeight-innerHeight)*.45,behavior:'smooth'});});
$('retry-viewer').addEventListener('click',()=>{generation++;api=undefined;loadViewer();});
$('interact').addEventListener('click',()=>setInteractive(!interactive));
$('reset-view').addEventListener('click',()=>{if(api&&camera){setInteractive(true);api.setCameraLookAt(camera.position,camera.target,reduced.matches?0:.6);}});
function queueScroll(){if(!scrollPending){scrollPending=true;requestAnimationFrame(()=>{scrollPending=false;updateScroll();});}}
window.addEventListener('scroll',queueScroll,{passive:true}); window.addEventListener('resize',queueScroll); reduced.addEventListener('change',queueScroll);
updateScroll();
// Optional browser-agent access shares the same validated search path as the UI.
if(document.modelContext?.registerTool) {
  try { Promise.resolve(document.modelContext.registerTool({name:'search_vehicle_models',description:'Search existing creator-made vehicle models and display matches. Does not generate new geometry.',inputSchema:{type:'object',properties:{query:{type:'string',minLength:1,maxLength:100}},required:['query'],additionalProperties:false},annotations:{readOnlyHint:false,untrustedContentHint:true},execute:input=>{if(typeof input?.query!=='string')throw new Error('query must be a string');return search(input.query);}})).catch(()=>{}); } catch {}
}
