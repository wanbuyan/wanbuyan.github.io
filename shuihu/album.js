'use strict';
(() => {
const {$,all,ico,esc,paint,plates,person,cn,normalize,matchPlate,caption,albumLink,topic,thumb}=BlogPlates;
document.body.insertAdjacentHTML('beforeend',`<dialog id="catalogue" aria-label="检索"><div class="dtop"><h2>画册图目</h2><button data-close aria-label="关闭">${ico('close')}</button></div><label class="field">${ico('search')}<input type="search" id="term" placeholder="姓名、绰号、章回，如 豹子头 或 第十回" aria-label="关键词"></label><div id="summary"></div><div id="hits"></div></dialog>`);
const dlg=$('#catalogue'),term=$('#term');
function lookup(){
 const q=term.value.trim();
 const art=plates.filter(a=>matchPlate(a,q));
 const hits=$('#hits');
 hits.innerHTML= `<div class="hitgrid">${art.map(a=>`<a href="${albumLink(a)}" class="plateHit">${thumb(a)}<span>${esc(person(a).name)}<small>${esc(caption(a)||a.fileName.split('.')[0])}</small></span></a>`).join('')}</div>`;
 $('#summary').textContent=art.length?new Set(art.map(a=>person(a))).size+' 个图目　/　'+art.length+' 幅画':'没有找到对应内容';
 hits.scrollTop=0;
}
function showIndex(){term.value='';lookup();dlg.showModal();term.focus()}
$('#find').onclick=showIndex;
if($('#catalog'))$('#catalog').onclick=showIndex;
term.oninput=lookup;
term.onkeydown=e=>{
 if(e.isComposing)return;
 if(e.key==='Enter')$('#hits a')?.click();
 if(e.key==='Escape'){e.preventDefault();dlg.close()}
};
$('#hits').onclick=e=>{if(e.target.closest('a'))dlg.close()};
for(const d of all('dialog')){
 d.addEventListener('click',e=>{if(e.target.closest('[data-close]'))d.close();
 if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}})
}
document.addEventListener('keydown',e=>{
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!$('dialog[open]')){e.preventDefault();showIndex()}
});

const view=$('#viewer'),range=$('#range'),pages=$('#pages'),turner=$('#turner');
range.max=plates.length;
const get=id=>plates.find(a=>a.id===Number(id));
let current, second, activeTurn;

function preference(name, fallback, changed) {
  const button = $('#album-' + name);
  const key = 'wby.album.' + name;
  let on = fallback;
  try {
    const saved = localStorage.getItem(key);
    if (saved !== null) on = saved === 'true';
  } catch {}
  const reflect = () => button.setAttribute('aria-checked', String(on));
  reflect();
  button.addEventListener('click', () => {
    on = !on;
    reflect();
    try { localStorage.setItem(key, String(on)); } catch {}
    changed(on);
  });
  return () => on;
}

const animated = preference('motion', true, on => {
  if (!on) activeTurn?.cancel();
});
const audible = preference('sound', false, on => {
  if (on) prepareSound();
  else stopSound();
});

// Only load the shared CC0 paper recordings when sound is selected.
const Audio = window.AudioContext || window.webkitAudioContext;
let context, samples, playing;
const recordings = new Map();
function loadRecordings() {
  if (!samples) {
    samples = new Promise(resolve => {
      const script = document.createElement('script');
      script.src = 'samples.js';
      script.onload = () => resolve(window.FerrySamples);
      script.onerror = () => { samples = null; resolve(null); };
      document.head.append(script);
    });
  }
  return samples;
}
function prepareSound() {
  if (!audible() || !Audio) return;
  loadRecordings();
  try {
    context ??= new Audio();
    if (context.state === 'suspended') context.resume().catch(() => {});
  } catch {}
}
function stopSound() {
  if (!playing) return;
  const { gain, voices } = playing;
  gain.gain.setTargetAtTime(0, context.currentTime, 0.008);
  for (const v of voices) v.stop(context.currentTime + 0.04);
  playing = null;
}
function recording(name, data) {
  if (!recordings.has(name)) {
    const raw = atob(data[name]);
    const buffer = context.createBuffer(1, raw.length / 2, 24000);
    const pcm = buffer.getChannelData(0);
    for (let i = 0; i < pcm.length; i++) {
      const word = raw.charCodeAt(i*2) | (raw.charCodeAt(i*2+1) << 8);
      pcm[i] = (word >= 32768 ? word - 65536 : word) / 32768;
    }
    recordings.set(name, buffer);
  }
  return recordings.get(name);
}
async function rustle(forward, duration) {
  if (!audible() || document.hidden) return;
  prepareSound();
  if (!context) return;
  stopSound();
  const voice = playing = { gain: context.createGain(), voices: [] };
  const data = await loadRecordings();
  if (!data || voice !== playing || document.hidden || context.state !== 'running') return;
  voice.gain.connect(context.destination);
  const start = context.currentTime;
  function play(name, offset, speed, level) {
    const v = context.createBufferSource(), volume = context.createGain();
    v.buffer = recording(name, data);
    v.playbackRate.value = speed;
    volume.gain.value = level;
    v.connect(volume).connect(voice.gain);
    voice.voices.push(v);
    v.start(start + offset);
  }
  play('turn', 0, (forward ? .85 : .91) + Math.random()*.05, .54);
  if (duration > .55) play('paper', duration - .25, .9, .23);
}
if (!Audio) $('#album-sound').disabled = true;
else if (audible()) loadRecordings();
document.addEventListener('pointerdown', prepareSound);
document.addEventListener('keydown', prepareSound);
document.addEventListener('visibilitychange', () => { if (document.hidden) stopSound(); });
window.addEventListener('pagehide', stopSound);

function mark(a){return '第'+cn(person(a).art.indexOf(a)+1)+'幅'}
function version(p,a,other,slot){
 return `<select data-slot="${slot}" aria-label="${slot==='a'?'左':'右'}页选画">${p.art.map(v=>`<option value="${v.id}" ${a===v?'selected':''} ${other===v?'disabled':''}>${mark(v)}　${caption(v)||v.character}</option>`).join('')}</select>`;
}
function painting(a,side,other){
 const p=person(a);
 return `<div class="leaf plate ${side} ${other?'duo':''}">
 <button class="painting" data-zoom="${a.id}" aria-label="放大${esc(topic(a))}"><img draggable="false" src="${paint(a)}" alt="${esc(topic(a))}">${ico('expand')}</button>
 ${other?version(p,a,other,side==='left'?'a':'b'):`<div class="fineprint">戴敦邦　绘<span>水浒人物</span></div>`}</div>`
}
function textLeaf(a){
 const p=person(a);
 return `<div class="leaf textpage right ${a.description.length>90?"long":a.description.length>62?"medium":""}"><div class="chapter"><span>${caption(a)||'水浒人物'}</span></div>
 <div class="person ${p.name.length>5?"groupname":""}"><h1>${esc(p.name)}</h1>${p.nick?`<span class="stamp">${esc(p.nick)}</span>`:''}</div>
 <h2>题字释文</h2><p class="transcript">${esc(a.description)}</p>
 <div class="editions">${p.art.length>1?`<div class="edhead">同一人物 · ${cn(p.art.length)} 幅 <button data-compare>${ico('compare')}并排对照</button></div><div class="portraits">${p.art.map(v=>`<button title="${mark(v)}　${topic(v)}" data-go="${v.id}" aria-pressed="${v===a}">${thumb(v,mark(v))}</button>`).join('')}</div>`:''}</div>
 <div class="leaf-actions"><a href="index.html#${encodeURIComponent(p.name)}" target="_blank" rel="noopener">${ico('map')}人物关系图谱${ico('external')}</a><a href="${paint(a)}" download="${a.fileName}">${ico('download')}原图</a></div></div>`
}
function put(){
 const p=person(current);
 if(second&&(!p.art.includes(second)||second===current))second=null;
 const i=plates.indexOf(current);
 pages.innerHTML=painting(current,'left',second)+(second?painting(second,'right',current):textLeaf(current));
 $('.folio-title').innerHTML=second?`<button data-leave>${ico('back')}${p.name} · 返回画册</button>`:'水浒人物画册';
 $('.reader').classList.toggle('comparing',!!second);
 range.value=i+1;
 $('#progress').textContent=(i+1)+' / '+plates.length;
 all('[data-move]').forEach(b=>b.disabled=!plates[i+Number(b.dataset.move)]);
 document.title=p.name+(second?' · 其他画像':'')+' · 水浒人物画册';
}

function show() {
  const [first, other] = location.hash.slice(1).split('-');
  const next = get(first) || get(14) || plates[0];
  const candidate = get(other);
  const compare = candidate !== next && person(next).art.includes(candidate) ? candidate : null;
  activeTurn?.cancel();
  const prev = current, wasSecond = second;
  current = next;
  second = compare;
  const changed = prev && (prev !== current || wasSecond !== second);
  if (!changed) { put(); return; }

  const forward = plates.indexOf(current) > plates.indexOf(prev) ||
    (prev === current && plates.indexOf(second) > plates.indexOf(wasSecond));
  const flip = animated() && typeof turner.animate === 'function';
  const spread = matchMedia('(min-width:801px)').matches && !wasSecond && !second;
  const duration = flip ? (spread ? 960 : 450) : 0;
  rustle(forward, duration / 1000);
  if (!flip) { put(); return; }

  // In the stacked layout or side-by-side comparison only the changed half turns.
  if (!spread) {
    put();
    const target = wasSecond || second ? pages.children[prev !== current ? 0 : 1] : pages;
    const direction = forward ? 1 : -1;
    const anim = target.animate([
      { opacity:.36, transform:'perspective(1400px) translateX('+direction*16+'px) rotateY('+direction*12+'deg)' },
      { opacity:1, transform:'perspective(1400px) translateX(0) rotateY(0)' }
    ], { duration, easing:'ease-out' });
    activeTurn = anim;
    anim.onfinish = () => { if (activeTurn === anim) activeTurn = null; };
    return;
  }

  // Keep the exposed leaf stationary while the new painting turns over the spine.
  const oldPage = pages.children[forward ? 1 : 0];
  const held = pages.children[forward ? 0 : 1];
  put();
  const back = pages.children[forward ? 0 : 1].cloneNode(true);
  held.classList.add('held');
  held.inert = true;
  oldPage.classList.add('facing');
  back.classList.add('verso');
  turner.inert = true;
  turner.className = forward ? 'from-right' : 'from-left';
  turner.replaceChildren(oldPage, back);
  pages.append(held);
  const dir = forward ? -1 : 1;
  const anim = turner.animate([0, 28, 86, 149, 180].map((deg,i) => ({
    transform:'rotateY('+dir*deg+'deg) skewY('+[0,1.6,2.4,1,0][i]*dir+'deg)',
    boxShadow:'0 4px '+[0,22,58,22,0][i]+'px #36281342'
  })), {duration, easing:'cubic-bezier(.32,.08,.26,1)', fill:'forwards'});
  function done() {
    anim.onfinish = null;
    anim.cancel();
    held.remove();
    turner.replaceChildren();
    turner.className = '';
    activeTurn = null;
  }
  anim.onfinish = done;
  activeTurn = {cancel:done};
}
matchMedia('(min-width:801px)').addEventListener('change', () => activeTurn?.cancel());
const go=(a,b)=>{if(a)location.hash=a.id+(b?'-'+b.id:'')};
const step=dir=>{if(!second)go(plates[plates.indexOf(current)+dir])};
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.move)step(Number(b.dataset.move));
 if(b.dataset.go)go(get(b.dataset.go));
 if(b.hasAttribute('data-compare'))go(current,person(current).art.find(a=>a!==current));
 if(b.hasAttribute('data-leave'))go(current);
 if(b.dataset.zoom)zoom(get(b.dataset.zoom));
 if(b.dataset.scale)resize(scale+Number(b.dataset.scale)*.5)
});
pages.onchange=e=>{const a=get(e.target.value);if(a)e.target.dataset.slot==='a'?go(a,second):go(current,a)};
range.oninput=()=>$('#progress').textContent=range.value+' / '+plates.length;
range.onchange=()=>go(plates[Number(range.value)-1]);
window.addEventListener('hashchange',show);
document.addEventListener('keydown',e=>{
 if($('dialog[open]')||e.target.matches('input,select'))return;
 if(e.key==='Escape'&&second)go(current);
 if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}
});
let scale=1,drag;
const pan=$('#pan'),pic=$('#full');
function zoom(a){
 $('#zname').textContent=topic(a)+'　·　原画题字';
 pic.alt=topic(a);pic.src=paint(a);view.showModal();resize(1)
}
function resize(s,point){
 const r=pan.getBoundingClientRect(),x=point?point.clientX-r.x:pan.clientWidth/2,y=point?point.clientY-r.y:pan.clientHeight/2;
 const fx=(pan.scrollLeft+x)/pan.scrollWidth,fy=(pan.scrollTop+y)/pan.scrollHeight;
 scale=Math.min(5,Math.max(1,s));$('#reset').textContent=Math.round(100*scale)+'%';
 pic.style.width=scale*100+'%';pic.style.height=scale*100+'%';
 pan.scrollTo(pan.scrollWidth*fx-x,pan.scrollHeight*fy-y);
}
$('#reset').onclick=()=>resize(1);
pan.ondblclick=e=>resize(scale>1?1:2.5,e);
pan.addEventListener('wheel',e=>{e.preventDefault();resize(scale+(e.deltaY>0?-.25:.25),e)},{passive:false});
pan.onpointerdown=e=>{pan.setPointerCapture(e.pointerId);drag=[e.clientX+pan.scrollLeft,e.clientY+pan.scrollTop]};
pan.onpointermove=e=>{if(drag)pan.scrollTo(drag[0]-e.clientX,drag[1]-e.clientY)};
pan.onlostpointercapture=()=>drag=null;
show();
})();
