window.createRiverMap=()=>{
  'use strict';
  const {people,edges,portrait}=Shuihu;
  const $=q=>document.querySelector(q),view=$('#viewport'),stage=$('#stars'),svg=$('#threads'),panel=$('#person-panel');
  const types=['亲缘','交游','恩怨','同场','群像'];
  const nodes=new Map(),links=[],search=$('#seek'),results=$('#matches'),positions=window.RiverMapPositions;
  const el=(tag,cls,text='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=text;return n};
  function button(cls,text,action){const n=el('button',cls,text);n.onclick=action;return n}
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  let focus='',filter='',depth=1,zoom=1,scale=1,tx=0,ty=0,W,H,portraitMode,frame,timer;
  let lit=new Set(),drag=false;
  for(const p of people.values()){
    const [u,v,r]=positions[p.name]||[650,325,9];
    const n=button('star','',()=>{if(!drag)select(p.name)});
    const name=el('b','',p.name);
    n.setAttribute('aria-label',p.name+'，'+p.links.length+' 个关联');n.title=[p.name,p.nick].filter(Boolean).join(' · ');
    n.append(name);stage.append(n);
    const record={p,n,u,v,r,name};
    nodes.set(p.name,record);
    n.onpointerenter=e=>{if(!drag&&e.pointerType==='mouse')highlight(p.name)};
    n.onpointerleave=()=>highlight('');
    n.onfocus=()=>{if(n.matches(':focus-visible')){center(record,zoom);highlight(p.name)}};
    n.onblur=()=>highlight('');
  }
  for(const edge of edges.values()){
    const line=document.createElementNS(svg.namespaceURI,'path');
    line.dataset.type=edge.facts[0].type;
    svg.append(line);links.push({edge,line,a:nodes.get(edge.a),b:nodes.get(edge.b)});
  }
  for(const type of types){
    const b=button('key',type,()=>{
      filter=filter===type?'':type;
      update();
      if(focus)inspect();
      labels();
    });
    b.dataset.type=type;$('#legend').append(b);
  }
  $('#scale-info').textContent=people.size+' 个图目 · '+links.length+' 组关联';
  function layout(){
    W=view.clientWidth;H=view.clientHeight;if(!W||!H)return;
    portraitMode=W/H<.97;
    const w=portraitMode?650:1300,h=portraitMode?1300:650;
    scale=Math.min((W-16)/w,(H-20)/h);
    stage.style.width=w+'px';stage.style.height=h+'px';
    for(const item of nodes.values()){
      const spread=portraitMode?Math.min(1.65,(W-18)/scale/650):1;
      item.x=portraitMode?325+(item.v-325)*spread:item.u;item.y=portraitMode?item.u:item.v;
      item.n.style.left=item.x+'px';item.n.style.top=item.y+'px';
    }
    for(const {a,b,line} of links){
      const scale=(a.p.name.charCodeAt(0)%3-1)*.047;
      const x=(a.x+b.x)/2+(a.y-b.y)*scale,y=(a.y+b.y)/2+(b.x-a.x)*scale;
      line.setAttribute('d','M'+a.x+' '+a.y+'Q'+x+' '+y+' '+b.x+' '+b.y);
    }
    center(nodes.get(focus),zoom,false);
  }
  function center(node,value,animate=true){
    zoom=value;
    tx=W/2-(node?.x??(portraitMode?325:650))*zoom*scale;
    ty=H/2-(node?.y??(portraitMode?650:325))*zoom*scale;
    paint(animate);labels();
  }
  function paint(animate=false){
    const k=zoom*scale,sw=k*(portraitMode?650:1300),sh=k*(portraitMode?1300:650);
    tx=clamp(tx,W*.4-sw,W*.6);ty=clamp(ty,H*.4-sh,H*.6);
    stage.classList.toggle('glide',!!animate);
    stage.style.transform='translate3d('+tx+'px,'+ty+'px,0) scale('+k+')';
    $('#fit').textContent=Math.round(zoom*100)+'%';
    $('#zoom-in').disabled=zoom>=6;$('#zoom-out').disabled=zoom<=1;
  }
  function zoomAt(x,y,amount){
    const z=clamp(zoom*amount,1,6);
    tx=x-(x-tx)*z/zoom;ty=y-(y-ty)*z/zoom;zoom=z;
    if(z===1&&!focus)center(null,1,false);
    else{paint();labels()}
  }
  const accepts=edge=>!filter||edge.facts.some(f=>f.type===filter);
  function highlight(name){
    const over=nodes.get(name)?.p,near=new Set(over?.links.filter(l=>accepts(l.edge)).map(l=>l.name));
    for(const {n,p} of nodes.values()){
      n.classList.toggle('over',p.name===name);
      n.classList.toggle('neighbor',near.has(p.name));
    }
    for(const {edge,line} of links)line.classList.toggle('traced',(edge.a===name||edge.b===name)&&accepts(edge));
  }
  function update(){
    lit=new Set(focus?[focus]:[]);
    for(let i=0;i<depth;i++){
      for(const p of [...lit])for(const l of people.get(p).links)if(accepts(l.edge))lit.add(l.name);
    }
    let count=0;
    for(const {edge,line} of links){
      const on=accepts(edge)&&(!focus||lit.has(edge.a)&&lit.has(edge.b));
      line.classList.toggle('direct',on&&(edge.a===focus||edge.b===focus));
      line.classList.toggle('mute',!on);
      line.dataset.type=filter&&on?filter:edge.facts[0].type;
      if(on)count++;
    }
    for(const {p,n} of nodes.values()){
      n.classList.toggle('chosen',focus===p.name);
      n.classList.toggle('mute',focus?!lit.has(p.name):!!filter&&!p.links.some(l=>accepts(l.edge)));
    }
    for(const b of $('#legend').children)b.setAttribute('aria-pressed',b.dataset.type===filter);
    $('#trace').textContent=focus?focus+' · '+(depth===1?'直接关联':'两层关联')+' '+(lit.size-1)+' 个':filter?filter+' · '+count+' 组':'点选人物，沿连线展开';
    highlight('');
  }
  // At each zoom, place the most important names first. Never move the underlying map.
  function labels(){
    const k=scale*zoom;
    const items=[...nodes.values()];
    const reserved=[];
    for(const item of items){
      const {p,n,r}=item,main=focus===p.name,near=lit.has(p.name),dim=n.classList.contains('mute');
      const photo=main||near||r>=13||zoom>=1.8;
      const radius=main?(portraitMode?26:36):near?clamp(r*k,14,27):
        photo?clamp(r*Math.pow(k,.66),r>=18?12:7,32):clamp(r*k,2.65,7);
      if(photo&&!item.photo){item.photo=portrait(p);n.prepend(item.photo)}
      if(item.photo)item.photo.hidden=!photo;
      n.classList.toggle('dot',!photo);n.classList.toggle('major',r>=18);
      n.style.width=n.style.height=radius*2+'px';
      n.style.transform='translate(-50%,-50%) scale('+1/k+')';
      item.priority=(main?500:near?180:0)+(dim?-300:0)+r;
      item.cx=item.x*k;item.cy=item.y*k;item.rad=radius;
      if(!dim&&photo)reserved.push([item.cx-radius,item.cy-radius,item.cx+radius,item.cy+radius]);
    }
    for(const item of items.sort((a,b)=>b.priority-a.priority)){
      const {p,n,name,cx,cy,rad,priority}=item;
      const w=5+p.name.length*(portraitMode?6:7.6);
      const priorityLabel=priority>100||priority>=18||zoom>1.6;
      const y=cy+rad+1;
      const show=priority>0&&priorityLabel&&(priority>480||!reserved.some(([a,b,c,d])=>a<cx+w&&c>cx-w&&b<y+(portraitMode?15:21)&&d>y));
      if(show)reserved.push([cx-w,y,cx+w,y+21]);
      name.classList.toggle('quiet',!show);
      n.style.zIndex=String(Math.max(1,Math.round(priority)+(show?24:0)));
    }
  }
  function inspect(){
    const p=people.get(focus);panel.replaceChildren();panel.hidden=!p;
    if(!p)return;
    const head=el('div','person-head'),copy=el('div','person-title');
    copy.append(el('h2','',p.name),el('span','',p.nick||p.art.length+' 幅原画'));
    const exit=button('dismiss','×',reset);exit.setAttribute('aria-label','关闭人物详情');
    head.append(portrait(p),copy,exit);
    const actions=el('div','person-actions');
    const more=button('','查看人物图谱 ›',()=>{location.hash=encodeURIComponent(focus);window.scrollTo(0,0)});
    const toggle=button('',depth===1?'延伸两层':'仅看一层',()=>{depth=3-depth;update();inspect();center(nodes.get(focus),depth===1?(portraitMode?3.25:1.75):1.14)});
    actions.append(more,toggle);
    const list=el('div','nearby');
    for(const l of p.links){
      if(!accepts(l.edge))continue;
      const b=button('','',()=>select(l.name));
      const fact=l.edge.facts.find(f=>!filter||f.type===filter);
      const label=el('span','',fact.label);label.dataset.type=fact.type;
      b.append(el('b','',l.name),label);list.append(b);
      b.onpointerenter=()=>highlight(l.name);b.onpointerleave=()=>highlight('');
    }
    if(!list.children.length)list.append(el('p','','当前类型无直接关联'));
    panel.append(head,actions,list);
  }
  function url(){
    try{history.replaceState(null,'',location.href.split('#')[0]+(focus?'#全图/'+encodeURIComponent(focus):''))}catch{}
  }
  function select(name,write=true){
    if(!people.has(name))return;
    focus=name;depth=1;
    if(filter&&!people.get(name).links.some(l=>accepts(l.edge)))filter='';
    results.hidden=true;search.value='';search.blur();
    inspect();update();
    if(W!==view.clientWidth||H!==view.clientHeight)layout();
    center(nodes.get(name),Math.max(portraitMode?3.25:1.68,Math.min(zoom,3)));
    if(write)url();
  }
  function reset(write=true){
    focus='';depth=1;filter='';zoom=1;results.hidden=true;search.value='';
    inspect();update();layout();
    if(write)url();
  }
  search.oninput=()=>{
    const q=search.value.trim().toLowerCase();
    results.replaceChildren();results.hidden=!q;if(!q)return;
    const matches=[...people.values()].filter(p=>[p.name,p.nick,p.other].some(s=>s.toLowerCase().includes(q)));
    matches.sort((a,b)=>Number(b.name===q)-Number(a.name===q));
    for(const p of matches.slice(0,10)){
      const buttonNode=button('','',()=>select(p.name));
      buttonNode.append(portrait(p),el('b','',p.name),el('span','',p.nick));results.append(buttonNode);
    }
    if(!matches.length)results.append(el('p','','未找到相关人物'));
  };
  search.onfocus=search.oninput;
  search.onkeydown=e=>{
    if(e.isComposing)return;
    if(e.key==='Enter'&&!results.hidden)results.querySelector('button')?.click();
    if(e.key==='ArrowDown')results.querySelector('button')?.focus();
    if(e.key==='Escape')results.hidden=true;
  };
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('.locate'))results.hidden=true});
  $('#zoom-in').onclick=()=>zoomAt(W/2,H/2,1.32);
  $('#zoom-out').onclick=()=>zoomAt(W/2,H/2,1/1.32);
  $('#fit').onclick=$('#restore').onclick=()=>reset();
  view.onwheel=e=>{
    if(e.ctrlKey||e.metaKey)return;
    e.preventDefault();const r=view.getBoundingClientRect();
    zoomAt(e.clientX-r.left,e.clientY-r.top,Math.exp(clamp(-e.deltaY*.0018,-.5,.5)));
  };
  view.onkeydown=e=>{
    if(e.key==='Escape')reset();
    if(e.key==='+'||e.key==='=')$('#zoom-in').click();
    if(e.key==='-')$('#zoom-out').click();
    if(e.key.startsWith('Arrow')){
      tx+=e.key==='ArrowLeft'?60:e.key==='ArrowRight'?-60:0;
      ty+=e.key==='ArrowUp'?60:e.key==='ArrowDown'?-60:0;
      paint();e.preventDefault();
    }
  };
  const pointers=new Map();
  const pair=()=>{const [a,b]=pointers.values();return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}};
  view.onpointerdown=e=>{
    if(e.target.closest('.zoom-pad')||e.button!==0)return;
    if(!pointers.size)drag=false;
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  };
  view.onpointermove=e=>{
    const before=pointers.get(e.pointerId);if(!before)return;
    const dx=e.clientX-before.x,dy=e.clientY-before.y;
    if(!drag&&pointers.size===1&&Math.hypot(dx,dy)<4)return;
    const old=pointers.size===2?pair():null;
    drag=true;view.classList.add('grabbed');view.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(old){
      const now=pair(),r=view.getBoundingClientRect();
      tx+=now.x-old.x;ty+=now.y-old.y;
      zoomAt(now.x-r.left,now.y-r.top,now.d/Math.max(old.d,1));
    }else{
      tx+=dx;ty+=dy;
      cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>paint());
    }
  };
  const release=e=>{
    pointers.delete(e.pointerId);
    if(!pointers.size){
      view.classList.remove('grabbed');
      clearTimeout(timer);timer=setTimeout(()=>drag=false,80);
    }
  };
  window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release);
  new ResizeObserver(()=>{if(view.clientWidth!==W||view.clientHeight!==H)layout()}).observe(view);
  function open(name){
    if(name&&name===focus){layout();return}
    if(people.has(name))select(name,false);
    else reset(false);
  }
  return {open,focus:select,get selected(){return focus}};
};
