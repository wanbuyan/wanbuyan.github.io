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
if($('.site-header')){
 const links=[['home','首页'],['resources','资料仓库'],['games','自制游戏'],['posts','帖子'],['notes','随笔'],['about','关于']];
 $('.site-header').innerHTML=`<a class="brand" href="/index.html#home">万不言的博客</a><nav class="site-nav">${links.map(([id,n])=>`<a href="/index.html#${id}">${n}</a>`).join('')}</nav><button class="site-search-toggle" id="find">${ico('search')}搜索 <kbd>Ctrl K</kbd></button><button id="compact" aria-label="导航">${ico('menu')}</button>`;
 $('#compact').onclick=()=>$('.site-nav').classList.toggle('is-open');
}
all('[data-i]').forEach(i=>i.outerHTML=ico(i.dataset.i));

$('#find').onclick=()=>location.assign('/index.html#home?search=1');
document.addEventListener('keydown',e=>{
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();$('#find').click()}
});
})();
