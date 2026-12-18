'use strict';
(() => {
const $=(q,root=document)=>root.querySelector(q);
const all=(q,root=document)=>Array.from(root.querySelectorAll(q));
const paths={
 search:'M20.5 20.5 16 16 M18 10.6a7.4 7.4 0 1 1-14.8 0 7.4 7.4 0 0 1 14.8 0',
 left:'m15 5-7 7 7 7',right:'m9 5 7 7-7 7',back:'m10 5-7 7 7 7M3 12h18',arrow:'m14 5 7 7-7 7M21 12H3',
 book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 close:'M5 5l14 14M19 5 5 19',download:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
 compare:'M10 4H3v16h7M14 4h7v16h-7M12 2v20',plus:'M4 12h16M12 4v16',minus:'M4 12h16',
 map:'M10 6a2.5 2.5 0 1 1 5 0 2.5 2.5 0 0 1-5 0M2 18a2.5 2.5 0 1 1 5 0 2.5 2.5 0 0 1-5 0M17 18a2.5 2.5 0 1 1 5 0 2.5 2.5 0 0 1-5 0M11 8l-5 8m8-8 4.4 8M7 18h10',
 expand:'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
 external:'M14 4h6v6m0-6L10 14M10 5H5q-1 0-1 1v13q0 1 1 1h13q1 0 1-1v-5',
 file:'M5 2h9l5 5v15H5zM14 2v6h5M9 12h6m-6 4h4',
 movie:'M2 5h20v14H2zM10 9l5 3-5 3z',box:'M3 5h18v4H3zM5 9v11h14V9M10 13h4',
 menu:'M3 6h18M3 12h18M3 18h18',folder:'M2 6q0-2 2-2h6l2 3h8q2 0 2 2v9q0 2-2 2H4q-2 0-2-2zM2 10h20'
};
const ico=n=>`<svg viewBox="0 0 24 24" class="icon" aria-hidden="true"><path d="${paths[n]}"/></svg>`;
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const inAlbum=document.body.classList.contains('album');
const paint=a=>(inAlbum?'../':'')+a.src;
const plates=BLOG_ARTWORKS;
const namesById=new Map();
for(const p of Shuihu.people.values())for(const a of p.art)namesById.set(a.id,p);
const person=a=>namesById.get(a.id);
const cn=n=>n<10?'零一二三四五六七八九'[n]:n<100?(n<20?'':cn(Math.floor(n/10)))+'十'+(n%10?cn(n%10):''):'一百'+(n==100?'':(n<110?'零':n<120?'一':'')+cn(n%100));
function normalize(q){return q.toLowerCase().replace(/\s+/g,'').replaceAll('廿','二十').replaceAll('卅','三十').replaceAll('卌','四十').replaceAll('兩','二').replaceAll('两','二')}
const toChap=new Map(Array.from({length:120},(_,i)=>[cn(i+1),i+1]));
const chapters=new Map(plates.map(a=>[a.id,[...new Set([...normalize(a.description).replace(/([一二三四五六七八九十百])、(?=[一二三四五六七八九十百、]+回)/g,"$1回、").matchAll(/([一二三四五六七八九十百零〇\d]+)回/g)].map(m=>toChap.get(m[1])||Number(m[1])).filter(Boolean))]]));
const exactNames=new Map();
for(const p of Shuihu.people.values())for(const term of [p.name,p.nick,...p.other.split(" "),...p.art.map(a=>a.character)].filter(Boolean)){const key=normalize(term);if(!exactNames.has(key))exactNames.set(key,new Set());exactNames.get(key).add(p.name)}
function matchPlate(a,q){
 const p=person(a), c=chapters.get(a.id);
 return q.trim().split(/\s+/).every(token=>{
   let k=normalize(token);
   if(/^第?[\d零〇一二三四五六七八九十百]+回?$/.test(k)){
     let key=k.replace(/[第回]/g,'');
     return c.includes(toChap.get(key)||Number(key));
   }
   if(exactNames.has(k))return exactNames.get(k).has(p.name);
   return normalize([p.name,p.nick,p.other,a.character,a.description,a.fileName].join(' ')).includes(k)
 })
}
const caption=a=>chapters.get(a.id).map(i=>'第'+cn(i)+'回').join('、');
const albumLink=a=>(inAlbum?'':'shuihu/')+'album.html#'+a.id;
const topic=a=>[person(a).name,person(a).nick,caption(a)].filter(Boolean).join(' · ');
const thumb=(a,label='')=>`<img src="${paint(a)}" alt="${esc(label)}" loading="lazy" draggable="false">`;

all('[data-i]').forEach(i=>i.outerHTML=ico(i.dataset.i));
window.BlogPlates=Object.freeze({$,all,ico,esc,paint,plates,person,cn,normalize,matchPlate,caption,albumLink,topic,thumb});
})();
