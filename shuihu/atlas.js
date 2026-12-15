(() => {
  'use strict';
  const {people,edges,path,portrait}=Shuihu;
  const $=s=>document.querySelector(s);
  const make=(tag,cls='',text='')=>{
    const el=document.createElement(tag);
    el.className=cls;el.textContent=text;return el;
  };
  const button=(cls,text,fn)=>{
    const el=make('button',cls,text);el.onclick=fn;return el;
  };
  const narrow=matchMedia('(max-width: 660px)');
  function animate(node,frames,duration,delay=0){
    if(ShuihuMotion.enabled&&node.animate&&!document.hidden)
      node.animate(frames,{duration,delay,easing:'cubic-bezier(.22,.7,.21,1)',fill:'backwards'});
  }
  window.addEventListener('shuihu:motion',()=>{
    if(!ShuihuMotion.enabled)document.getAnimations?.().forEach(a=>a.cancel());
    else if(current)draw();
  });
  const sheet=$('#sheet'),body=$('#sheet-body');
  const persons=[...people.values()];
  let current,filter,page,version;
  function open(title,mode=''){
    sheet.className=mode;$('#sheet-title').textContent=title;body.replaceChildren();
    if(!sheet.open)sheet.showModal();
    sheet.scrollTop=0;
  }
  $('#close').onclick=()=>sheet.close();
  sheet.onclick=e=>{if(e.target===sheet&&e.clientX!==0){
    const r=sheet.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)sheet.close();
  }};
  function visit(name){
    sheet.close();
    if(!current){net.focus(name);return}
    if(current.name!==name)location.hash=encodeURIComponent(name);
    else reset();
    window.scrollTo(0,0);
  }
  function item(p,action=()=>visit(p.name)){
    const el=button('entry','',action),text=make('span');
    text.append(make('b','',p.name),make('small','',p.nick||(p.group?'群像':'画作 '+p.art.length+' 幅')));
    el.append(portrait(p),text);return el;
  }
  function picker(from=null,chooseFirst=false){
    open(from?'从「'+from.name+'」查到…':chooseFirst?'查两人关系 · 选择第一人':'人物索引','picker');
    const field=make('input'),results=make('div','entries');
    field.type='search';field.placeholder='搜索姓名、绰号、别名或故事';field.setAttribute('aria-label',field.placeholder);
    const count=make('p','count');count.setAttribute('aria-live','polite');body.append(field,count,results);
    function search(){
      const q=field.value.trim().toLowerCase();
      const options=persons.filter(p=>p!==from&&[p.name,p.nick,p.other,...p.links.flatMap(l=>l.edge.facts.map(f=>f.label))].some(s=>s.toLowerCase().includes(q)));
      if(q)options.sort((a,b)=>Number(b.name===q)-Number(a.name===q));
      results.replaceChildren();count.textContent=options.length?'共 '+options.length+' 个图目':'未找到匹配图目';
      for(const p of options){
        const el=item(p,chooseFirst?()=>picker(p):from?()=>route(from,p):undefined);
        el.querySelector('img').loading='lazy';results.append(el);
      }
    }
    field.oninput=search;
    field.onkeydown=e=>{if(!e.isComposing&&e.key==='Enter')results.firstChild?.click()};
    search();field.focus();
  }
  function route(from,to){
    const steps=path(from.name,to.name);
    open(from.name+' 与 '+to.name);
    if(!steps)body.append(make('p','','现有图目中尚未收录能连接两人的关系。'));
    else{
      body.append(make('p','count','最短路径 · '+(steps.length-1)+' 段关联'));
      steps.forEach((step,i)=>{
        if(step.edge){
          const edge=make('div','connector',step.edge.facts.map(f=>f.type+' · '+f.label).join(' / '));
          body.append(edge);
          animate(edge,[{clipPath:'inset(0 0 100% 0)'},{clipPath:'inset(0 0 0% 0)'}],230,i*120-86);
        }
        const person=item(people.get(step.name));
        body.append(person);
        animate(person,[{opacity:0,translate:'0 -9px'},{opacity:1,translate:'0 0'}],245,i*120);
      });
    }
    body.append(button('again','另选一人',()=>picker(from)));
  }
  function explain(link){
    open(current.name+' 与 '+link.name);
    const cards=make('div','pair');cards.append(item(current),item(people.get(link.name)));body.append(cards);
    for(const f of link.edge.facts){
      const row=make('section','story');
      row.dataset.type=f.type;
      row.append(make('h3','',f.type+' · '+f.label));
      if(f.story)row.append(make('p','',f.story));
      if(f.chapter){
        const a=make('a','','《水浒传》第 '+f.chapter+' 回 ↗');
        a.target='_blank';a.rel='noopener noreferrer';
        a.href='https://zh.wikisource.org/wiki/水滸傳_(120回本)/第'+String(f.chapter).padStart(3,'0')+'回';
        row.append(a);
      }
      body.append(row);
    }
    body.append(button('again','查看'+link.name+'的图谱',()=>visit(link.name)));
  }
  function showArt(){
    const art=current.art[version];
    const painting=$('#painting'),copy=$('#inscription');
    for(const n of [painting,copy])n.getAnimations?.().forEach(a=>a.cancel());
    painting.onload=()=>{
      animate(painting,[
        {opacity:.15,clipPath:'inset(0 0 80% 0)'},
        {opacity:1,clipPath:'inset(0 0 0% 0)'}
      ],460);
    };
    painting.src='../'+art.src;painting.alt=art.character+' · 戴敦邦绘';
    copy.textContent=art.description;
    animate(copy,[{opacity:0,translate:'0 5px'},{opacity:1,translate:'0 0'}],315,100);
    $('#versions').replaceChildren();
    if(current.art.length>1)current.art.forEach((a,i)=>{
      const pick=button('version',i+1,()=>{version=i;showArt()});
      pick.setAttribute('aria-label','第 '+(i+1)+' 幅');pick.setAttribute('aria-pressed',version===i);
      $('#versions').append(pick);
    });
  }
  $('#full').onclick=()=>{
    open(current.name+' · '+(version+1)+' / '+current.art.length,'large');
    const img=$('#painting').cloneNode();img.removeAttribute('id');
    body.append(img,make('p','',$('#inscription').textContent));
  };
  $('#index').onclick=()=>picker();
  $('#find').onclick=()=>{
    const from=current||people.get(net.selected);
    picker(from,!from);
  };
  $('#back-map').onclick=()=>{
    if(current)location.hash='全图/'+encodeURIComponent(current.name);
  };
  $('#single-view').onclick=()=>{
    if(!current)location.hash=encodeURIComponent(net.selected||'林冲');
  };
  const matching=edge=>edge.facts.find(f=>filter==='全部'||filter===f.type);
  const pos=(el,x,y)=>{el.style.left=x+'%';el.style.top=y+'%'};
  function node(p,center=false){
    const el=button('node'+(center?' focus':''),'',()=>center?$('#full').click():visit(p.name));
    el.dataset.person=p.name;
    el.setAttribute('aria-label',center?'查看'+p.name+'原画':'查看'+p.name+'的图谱');
    el.append(portrait(p),make('b',p.name.length>4?'long':'',p.name));return el;
  }
  function lightBranch(node,tag,line){
    const elements=[node,tag,line];
    function update(){
      const focus=[node,tag].some(n=>n.matches(':focus-visible')||
        (matchMedia('(hover:hover)').matches&&n.matches(':hover')));
      for(const n of elements)n.classList.toggle('accent',focus);
    }
    for(const n of [node,tag]){
      for(const event of ['pointerenter','pointerleave','focus','blur'])n.addEventListener(event,update);
    }
  }
  function expand(web,origin,oldName){
    const focus=web.querySelector('.focus'),moving=origin&&oldName!==current.name;
    if(moving){
      const dest=focus.getBoundingClientRect();
      const dx=origin.left+origin.width/2-dest.left-dest.width/2;
      const dy=origin.top+origin.height/2-dest.top-dest.height/2;
      animate(focus,[{translate:dx+'px '+dy+'px',scale:origin.width/dest.width},{translate:'0 0',scale:1}],395);
    }else if(oldName!==current.name){
      animate(focus,[{opacity:.2,scale:.83},{opacity:1,scale:1}],340);
    }
    const lines=web.querySelectorAll('line'),labels=web.querySelectorAll('.label');
    web.querySelectorAll('.node:not(.focus)').forEach((person,i)=>{
      const wait=(moving?170:0)+i*24;
      const x=(50-parseFloat(person.style.left))*.55,y=(49-parseFloat(person.style.top))*.55;
      animate(lines[i],[{strokeDashoffset:1},{strokeDashoffset:0}],365,wait);
      animate(person,[{opacity:0,translate:x+'px '+y+'px',scale:.84},{opacity:1,translate:'0 0',scale:1}],277,wait+130);
      animate(labels[i],[{opacity:0,translate:'0 3px'},{opacity:1,translate:'0 0'}],205,wait+153);
    });
  }
  function draw(){
    const links=current.links.filter(l=>matching(l.edge));
    const size=narrow.matches?4:8;
    const pages=Math.ceil(links.length/size);
    page=(page+pages)%pages;
    const web=$('#web'),visible=links.slice(page*size,page*size+size);
    const oldName=web.querySelector('.focus')?.dataset.person;
    const origin=[...web.querySelectorAll('.node')].find(n=>n.dataset.person===current.name)?.getBoundingClientRect();
    const ns='http://www.w3.org/2000/svg',lines=document.createElementNS(ns,'svg');
    lines.setAttribute('aria-hidden','true');web.replaceChildren(lines);
    const center=node(current,true);pos(center,50,49);web.append(center);
    visible.forEach((l,i)=>{
      const n=visible.length;
      const angle=narrow.matches ? (n===4?[225,315,45,135]:n===3?[270,45,135]:[270,90])[i] :
        (n<=2?[180,0][i]:270+i*360/n);
      const t=angle*Math.PI/180;
      const dx=(narrow.matches?43:40)*Math.cos(t);
      const dy=narrow.matches?Math.sign(Math.sin(t))*37:37*Math.sin(t);
      const f=matching(l.edge),p=people.get(l.name);
      const line=document.createElementNS(ns,'line');line.dataset.type=f.type;
      line.setAttribute('pathLength','1');
      for(const [k,v] of Object.entries({x1:50,y1:49,x2:50+dx,y2:49+dy}))line.setAttribute(k,v+'%');
      lines.append(line);
      const el=node(p);pos(el,50+dx,49+dy);web.append(el);
      const short=brief[f.label]||f.label.split('：')[0];
      const label=button('label',short,()=>explain(l));
      label.dataset.type=f.type;label.title=f.label;
      label.setAttribute('aria-label',l.name+' · '+f.label);
      pos(label,50+dx*.55,49+dy*(dy<0 ? .51 : .58));web.append(label);
      lightBranch(el,label,line);
    });
    $('#prev').disabled=$('#next').disabled=pages<2;
    $('#position').textContent=links.length+' 位关联　'+(page+1)+' / '+pages;
    $('#related').textContent=current.name+' · '+(filter==='全部'?'关联图目':filter);
    $('#list').replaceChildren();
    for(const l of links){
      const row=make('div','row');
      const f=matching(l.edge);
      const detail=button('detail',f.label+'　›',()=>explain(l));detail.dataset.type=f.type;
      row.append(button('who',l.name,()=>visit(l.name)),detail);
      $('#list').append(row);
    }
    expand(web,origin,oldName);
  }
  function reset(){
    let name;
    try{name=decodeURIComponent(location.hash.slice(1))}catch{}
    sheet.close();current=people.get(BLOG_ARTWORK_RELATIONS.aliases[name]||name);
    $('#overview').hidden=!!current;
    $('#back-map').setAttribute('aria-pressed',!current);
    $('#single-view').setAttribute('aria-pressed',!!current);
    $('#single').hidden=$('#ledger').hidden=!current;
    if(!current){
      document.title='水浒人物关系图谱 · 万不言的博客';
      net.open(name?.startsWith('全图/')?name.slice(3):'');
      return;
    }
    version=current.art.indexOf(current.pic);filter='全部';page=0;
    $('#name').textContent=current.name;$('#nick').textContent=current.nick||(current.group?'群像':'');
    document.title=current.name+' · 水浒人物关系图谱';
    $('#filters').replaceChildren();
    for(const type of ['全部','亲缘','交游','恩怨','同场','群像']){
      if(type!=='全部'&&!current.links.some(l=>l.edge.facts.some(f=>f.type===type)))continue;
      const tab=button('tab',type,()=>{
        filter=type;page=0;
        for(const el of $('#filters').children)el.setAttribute('aria-pressed',el===tab);
        draw();
      });
      tab.dataset.type=type;tab.setAttribute('aria-pressed',type===filter);$('#filters').append(tab);
    }
    showArt();draw();
  }
  $('#prev').onclick=()=>{page--;draw()};$('#next').onclick=()=>{page++;draw()};
  const brief={'揭阳岭与浔阳江相遇':'揭阳相遇','梁山走报机密头领':'走报机密','大名府卢俊义案':'卢俊义案',
    '资助五台山出家':'资助出家','借李师师联络招安':'联络招安','店铺中的掌柜与伙计':'掌柜伙计',
    '郓城县两位都头':'郓城都头','梁山马军八骠骑':'马军八骠骑','朝中权臣与梁山':'朝中权臣'};
  const net=window.createRiverMap();
  narrow.addEventListener('change',()=>{page=0;if(current)draw()});window.addEventListener('hashchange',reset);
  $('#total').textContent=people.size+' 个图目 · '+BLOG_ARTWORKS.length+' 幅画 · '+edges.size+' 组关联';
  reset();
})();
