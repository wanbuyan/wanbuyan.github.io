'use strict';
(() => {
const {$,all,ico,esc,plates,normalize,matchPlate,caption,albumLink,thumb}=BlogPlates;
const groups={art:'水浒人物',doc:'学习文档',movie:'视频讲解',box:'其他资料'};
const plateByPath=new Map(plates.map(a=>[a.path,a]));
const files=[];
for(const f of window.BLOG_RESOURCES||[]){
 const parts=f.path?.split('/');
 if(!parts||parts.some(s=>!s||s==='.'||s==='..'||/[\\\u0000-\u001f]/.test(s)))continue;
 const name=f.name||parts.at(-1), art=plateByPath.get(f.path);
 const key=art?'art':/\.mp4$/i.test(f.path)?'movie':f.type==='document'?'doc':'box';
 files.push({...f,name,key,art,url:'资料/'+parts.map(encodeURIComponent).join('/')});
}
for(const el of all('[data-resource-count]'))el.textContent=files.length+' 份资料';
const size=n=>n>1048575?(n/1048576).toFixed(1)+' MB':Math.round(n/1024)+' KB';
const field=$('#query');
const folderURL=k=>'#resources?folder='+k;
$('#total').textContent='共 '+files.length+' 份资料';
const groupby=key=>files.filter(f=>f.key===key);
$('#folders').innerHTML=Object.entries(groups).map(([k,s])=>`<a class="drawer ${k}" href="${folderURL(k)}"><div class="folder-graphic"><div class="cover"></div><div class="sheets">${k==='art'?[15,6,12].map(i=>thumb(plates[i-1])).join(''):'<b></b><b></b><b></b>'}</div><div class="front">${k==='art'?'<em>水浒</em>':ico(k==='doc'?'file':k)}</div></div><div><h2>${s}</h2><small>${groupby(k).length} ${k==='art'?'幅原画':'份资料'}</small></div></a>`).join('');
let page=1;
function draw(){
 const q=field.value.trim(),key=Object.keys(groups).find(k=>k===folder), art=key==='art';
 all('.drawer').forEach(a=>a.toggleAttribute('aria-current',a.hash===folderURL(key)));
 field.placeholder=key?'在「'+groups[key]+'」中搜索':'搜索文件、人物或章回';
 let filtered=files.filter(f=>key?f.key===key:q||!f.art).filter(f=>!q||(f.art?(matchPlate(f.art,q)||normalize(f.path).includes(normalize(q))):normalize([f.name,f.path,f.description].join(' ')).includes(normalize(q))));
 const order=$('#sort').value;
 if(order==='name')filtered.sort((a,b)=>a.name.localeCompare(b.name,'zh-CN',{numeric:true}));
 if(order==='size')filtered.sort((a,b)=>b.size-a.size);
 $('#crumb').innerHTML=(key?`<a href="#resources">全部目录</a>${ico('right')}${groups[key]}`:q?'搜索结果':'文件列表')+`<small>${filtered.length} ${art?'幅':'份'}</small>`;
 $('#openGraph').hidden=$('#readAlbum').hidden=!!key&&!art;
 const count=Math.max(1,Math.ceil(filtered.length/12));page=Math.min(page,count);
 const slice=filtered.slice((page-1)*12,page*12);
 const picture=f=>`<a href="${albumLink(f.art)}" class="gallery-item">${thumb(f.art,f.name)}<span>${esc(f.name.replace(/\.jpe?g$/i,''))}</span><small>${caption(f.art)}</small></a>`;
 const row=f=>{
 const url=f.art?albumLink(f.art):f.url;
 const ext=f.name.split('.').pop().toUpperCase();
 const title=f.art?f.name:f.name.replace(/\.[a-z0-9]+$/i,'').replace(/——+万不言/,'').replace(/^[a-zA-Z0-9-]+(?=靶场)/,a=>a.toUpperCase());
 return `<div class="file-row"><a class="filename ${f.key}" href="${url}" ${f.art?'':'target="_blank" rel="noopener"'}>${ico(f.art?'book':f.key==='doc'?'file':f.key)}<span title="${esc(f.name)}">${esc(title)}</span></a><span>${esc(ext)}</span><span>${size(f.size)}</span><a class="download" aria-label="下载 ${esc(f.name)}" href="${f.url}" download="${esc(f.name)}">${ico('download')}下载</a></div>`};
 $('#results').innerHTML=!slice.length?'<p class="empty">未找到匹配的资料</p>':art?`<div class="gallery">${slice.map(picture).join('')}</div>`:`<div class="file-row labels"><span>文件名称</span><span>格式</span><span>大小</span><span>操作</span></div>${slice.map(row).join('')}`;
 $('#pagination').innerHTML=count<2?'':`<button data-dir="-1" ${page===1?'disabled':''}>上一页</button><span>${page} / ${count}</span><button data-dir="1" ${page===count?'disabled':''}>下一页</button>`;
}
field.oninput=()=>{page=1;draw()};
$('#sort').onchange=()=>{page=1;draw()};
$('#pagination').onclick=e=>{if(e.target.dataset.dir){page+=Number(e.target.dataset.dir);draw();$('.inventory').scrollIntoView()}};
let folder;
function openDirectory(){
 const route=BlogPosts.parseRoute(location.hash);
 if(route.page!=='resources')return;
 folder=route.params.get('folder');
 page=1;
 field.value='';
 draw();
}
window.addEventListener('hashchange',openDirectory);
openDirectory();
})();
