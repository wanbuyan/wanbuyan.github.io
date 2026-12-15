(() => {
  'use strict';
  const {lanes,modes,skills,cards,create,blank,commit,restore,outcome}=Ferry;
  const motion=window.FerryMotion;
  const {people,portrait}=Shuihu;
  const $=sel=>document.querySelector(sel);
  const sheet=$('#sheet'),body=$('#sheet-body');
  const key='wby.ferry.v1',statsKey=key+'.stats';
  const el=(tag,cls='',text='')=>{
    const node=document.createElement(tag);node.className=cls;node.textContent=text;return node;
  };
  const btn=(cls,text,fn)=>{const b=el('button',cls,text);b.onclick=fn;return b};
  const label=(node,text)=>{node.setAttribute('aria-label',text);return node};
  const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
  const write=(k,data)=>{try{localStorage.setItem(k,JSON.stringify(data));return true}catch{return false}};
  const sound=window.FerryAudio;
  let waiting=true;
  const newMatch=mode=>create(Math.floor(Math.random()*4294967296),mode);
  let state,line=blank(),boat=-1,selected=null,target=-1,review=false,ordering=false;
  let stats=read(statsKey);
  if(!stats||!Number.isInteger(stats.matches)||!Number.isInteger(stats.wins))stats={matches:0,wins:0};
  function save(){
    const moves=state.history.map(({line,boat})=>({line,boat}));
    const ok=write(key,{seed:state.seed,mode:state.mode,moves,line,boat,review});
    $('#record').textContent=ok?stats.matches+' 局 · '+stats.wins+' 胜　已存于本机':'存储不可用 · 本局仅在此页保留';
  }
  function init(){
    // Restore silently. The board and sound both wait for a deliberate action.
    const data=read(key);
    let existing=false;
    try{
      state=restore(data);
      review=state.round===3||Boolean(data.review&&state.round);
      if(review){
        const last=state.history.at(-1);
        line=last.line.slice();boat=last.boat;
      }else{
        const placed=data.line.filter(Boolean);
        if(data.line.length!==3||!placed.every(n=>state.hand.includes(n))||placed.length!==new Set(placed).size)throw Error();
        line=data.line.map(n=>n||null);
        if(!state.used&&Number.isInteger(data.boat)&&line[data.boat])boat=data.boat;
      }
      existing=state.round>0||line.some(Boolean);
    }catch{
      state=newMatch(0);line=blank();boat=-1;review=false;
    }
    for(const [name,index] of [['花荣',-2],['扈三娘',2],['鲁智深',-1],['武松',1],['林冲',0]]){
      const p=people.get(name),card=el('div','panel-card'+(Math.abs(index)===2?' far':''));
      card.style.setProperty('--offset',index);
      card.append(portrait(p,'art'),el('b','',name),el('span','seal',p.nick));
      $('#fan').append(card);
    }
    $('#begin').textContent=state.round===3?'查看战报':existing?'继续对局':'开始对局';
    $('#choose').textContent=existing?'另开一局':modes[state.mode]+'　·　选择难度';
    $('#begin').onclick=()=>enter(existing);
    $('#choose').onclick=restart;
  }
  function enter(resume=false){
    waiting=false;sound.unlock();
    $('#opening').hidden=true;
    document.body.classList.remove('waiting');
    $('main').inert=false;
    draw();
    if(review)summary();
    else if(!resume)motion.deal();
    else sound.play('pick');
  }
  function modal(title,cls=''){
    $('#sheet-title').textContent=title;body.replaceChildren();sheet.className=cls;
    if(!sheet.open)sheet.showModal();sheet.scrollTop=0;
  }
  $('#close').onclick=()=>sheet.close();
  function rules(){
    modal('梁山争渡 · 玩法');
    const text=[
      ['三轮夺旗','每轮从六张手牌中派出三人，一路一人。先点一张牌，再点空位。点已上阵的牌可收回。交锋后，留下三张手牌，另补三张。'],
      ['胜负','各路战力高者得一旗，平手不计。本轮金色争夺点值两旗，三轮后总旗数多者胜。对手先亮牌，交锋前可反复调整。'],
      ['战力','牌角数字是底力。派去擅长的地形加 2，指定同伴站在相邻两路时双方各加 2。再加上各自的特技。点对手或战力数字可查明细。'],
      ['援舟','每局可用一次。点「援舟」再点已上阵的位置，该路加 2。交锋前可改派或撤回。争渡、鏖战难度下，对手第三轮也会派出援舟。'],
      ['快捷键','数字 1 至 6 选牌，Q、W、E 布置三路，空格交锋，Esc 取消选择。']
    ];
    for(const [title,desc] of text)body.append(el('h3','',title),el('p','',desc));
    const source=el('details','log');
    source.append(el('summary','','音效来源 · CC0'));
    for(const [title,url] of [
      ['Kenney · Casino Audio','https://kenney.nl/assets/casino-audio'],
      ['Kenney · RPG Audio','https://kenney.nl/assets/rpg-audio'],
      ['Marwan Antonios · Cinematic percussion loop','https://opengameart.org/content/cinematic-percussion-loop'],
      ['PWL · Bell dings/chimes','https://opengameart.org/content/bell-dingschimes'],
      ['Peludo · Water Splash and sand footsteps','https://opengameart.org/content/water-splash-and-sand-footsteps'],
      ['Peludo · itch.io','https://rnan.itch.io/']
    ]){
      const link=el('a','',title);link.href=url;link.target='_blank';link.rel='noopener noreferrer';
      source.append(link,el('br'));
    }
    body.append(source,btn('primary',waiting?'返回':'返回战局',()=>sheet.close()));
  }
  function book(){
    modal('牌谱 · 十二对同伴','catalog');
    body.append(el('p','intro','同伴分守相邻两路，双方各加 2。点击姓名查看人物图谱。'));
    const seen=new Set();
    for(const c of Object.values(cards)){
      if(seen.has(c.name))continue;
      const row=el('section','twins');
      for(const hero of [c,cards[c.mate]]){
        seen.add(hero.name);
        const a=el('a','profile');a.href='index.html#'+encodeURIComponent(hero.name);
        const text=el('span');
        text.append(el('b','',hero.name+'　'+hero.base),el('small','terrain-text',lanes[hero.lane]),el('small','',hero.skill+' · '+skills[hero.skill]));
        a.append(portrait(people.get(hero.name)),text);row.append(a);
      }
      body.append(row);
    }
  }
  function restart(){
    modal('另开一局');
    body.append(el('p','intro',state.round===3?'选择下一局的难度。':'选定后将替换当前进度。关闭可继续本局。'));
    const descriptions=['固定起手，对方不派援舟','随机分配同伴，对手逐轮加强','随机分配同伴，对手全力争旗'];
    modes.forEach((mode,i)=>{
      const pick=btn('difficulty','',()=>{
        sheet.close();state=newMatch(i);review=false;clear();enter();
      });
      pick.append(el('b','',mode),el('span','',descriptions[i]));body.append(pick);
    });
  }
  function inspect(i){
    const result=current(),my=review?result.line:line,op=review?result.enemy:state.enemy;
    modal(lanes[i]+' · 战力明细');
    for(const [side,name,power] of [['对手',op[i],result.theirs[i]],['我方',my[i],result.mine[i]]]){
      if(!name){body.append(el('p','intro','我方尚未布阵'));continue}
      const c=cards[name],entry=el('div','info');
      const info=el('div');info.append(el('h3','',side+' · '+name+'　'+power.total),
        el('p','',lanes[c.lane]+'擅长　同伴 '+c.mate),el('p','',c.skill+' · '+skills[c.skill]));
      entry.append(portrait(people.get(name)),info);
      const values=power.parts.map(([k,v],i)=>k+' '+(i?'+':'')+v).join('　');
      body.append(entry,el('p','parts',values));
    }
    body.append(btn('primary','返回战局',()=>sheet.close()));
  }
  function summary(){
    const r=state.history.at(-1),end=state.round===3;
    const result=state.score[0]-state.score[1];
    modal(end?(result>0?'争渡告捷':result<0?'惜败':'平分秋色'):'第'+digits[state.round-1]+'轮 · 战报');
    sheet.className='report '+(end?'final':'');
    if(end)$('#sheet-title').dataset.verdict=result>0?'胜':result<0?'负':'平';
    body.append(el('p','tally','我方 '+state.score[0]+'　∶　'+state.score[1]+' 对手'));
    state.history.forEach((round,j)=>{
      const row=el('details','log');row.open=j===state.round-1;
      row.append(el('summary','','第'+digits[j]+'轮　得旗 '+round.score[0]+' ∶ '+round.score[1]));
      round.results.forEach((v,i)=>{
        const pair=el('div','result');
        pair.append(el('b','',lanes[i]),el('span','',round.line[i]+' '+round.mine[i].total),
          el('strong',v===1?'win':v===-1?'loss':'',v===1?'胜':v===-1?'负':'平'),
          el('span','',round.theirs[i].total+' '+round.enemy[i]),el('b','',v===0?'—':(state.tides[j]===i?'二旗':'一旗')));
        row.append(pair);
      });body.append(row);
    });
    body.append(btn('primary',end?'再来一局':'下一轮',()=>{end?restart():nextRound()}));
    if(end)body.append(btn('secondary','查看战局',()=>sheet.close()));
  }
  function nextRound(){
    const before=motion.capture();
    sheet.close();review=false;clear();draw();motion.deal(before);
  }
  function clear(){
    line=blank();boat=-1;deselect();
  }
  function deselect(){
    selected=null;target=-1;ordering=false;
  }
  function pick(name){
    if(review)return;
    if(target>=0){selected=name;place(target);return}
    if(line.includes(name)){placeRecall(line.indexOf(name));return}
    selected=selected===name?null:name;ordering=false;sound.play('pick');draw();
  }
  function placeRecall(i){
    line[i]=null;if(boat===i)boat=-1;deselect();sound.play('undo');draw(true);
  }
  function place(i){
    if(review){inspect(i);return}
    if(ordering){
      if(!line[i])return;
      boat=boat===i?-1:i;
    }else if(selected){
      const before=line.indexOf(selected);
      if(before!==-1)line[before]=line[i];
      line[i]=selected;
    }else if(line[i]){placeRecall(i);return}
    else{target=target===i?-1:i;draw();return}
    if(ordering)sound.play(boat===i?'boat':'undo',i);
    else{
      sound.play('place',i);
      if([line[i-1],line[i+1]].includes(cards[line[i]].mate))sound.play('pair');
    }
    deselect();draw(true);
  }
  function play(){
    if(motion.busy){motion.skip();return}
    if(review){if(state.round===3)summary();else nextRound();return}
    if(line.includes(null))return;
    commit(state,line,boat);
    if(state.round===3){
      stats.matches++;if(state.score[0]>state.score[1])stats.wins++;
      write(statsKey,stats);
    }
    review=true;deselect();draw();
    motion.clash(current(),state.tides[state.round-1],state.score,sound.play,()=>{
      summary();
      const [a,b]=state.round===3?state.score:current().score;
      sound.play(a>b?'win':a===b?'draw':'loss');
    });
  }
  function current(){return review?state.history.at(-1):outcome(state,line,boat)}
  $('#book').onclick=book;$('#rules').onclick=rules;$('#restart').onclick=restart;
  $('#play').onclick=play;$('#reset').onclick=()=>{clear();draw(true)};
  $('#boat').onclick=()=>{
    const order=!ordering;
    deselect();ordering=order;draw();
  };
  const digits=['一','二','三'];
  function draw(changed=false){
    const before=changed?motion.capture():null;
    const r=current(),round=review?state.round-1:state.round;
    const tide=state.tides[round],enemy=review?r.enemy:state.enemy;
    $('#mine').textContent=state.score[0];$('#theirs').textContent=state.score[1];
    $('#round').textContent=modes[state.mode]+' · 第'+digits[round]+'轮';
    $('#tides').replaceChildren(...state.tides.map((i,j)=>el('span',j===round?'active':'',lanes[i])));
    const field=$('#field');field.replaceChildren();
    lanes.forEach((lane,i)=>{
      const col=el('div','lane'+(i===tide?' prized':''));
      const sign=r.results[i],status=sign===1?'ahead':sign<0?'behind':'even';
      const top=btn('troop enemy','',()=>inspect(i)),opp=cards[enemy[i]];
      const text=el('span','unit'),extra=(review?r.enemyBoat:state.enemyBoat)===i?' · 舟':'';
      text.append(el('b','',opp.name),el('small','',opp.skill+' · '+lanes[opp.lane]+extra));
      top.append(portrait(people.get(opp.name)),text,el('strong','',r.theirs[i].total));
      top.title=skills[opp.skill]+'，点击查看战力';
      const flag=el('div','flag');
      flag.append(el('i','terrain t'+i),el('b','',lane),el('span','',i===tide?'二旗':'一旗'));
      const slot=el('div','slot'+(line[i]?' filled '+status:'')+(selected||ordering&&line[i]?' ready':'')+(target===i?' target':''));
      const bottom=btn('troop ally','',()=>place(i));
      if(line[i]){
        const my=cards[line[i]],info=el('span','unit');
        const hasBoat=(review?r.boat:boat)===i;
        slot.dataset.name=my.name;
        slot.classList.toggle('paired',r.mine[i].parts.some(([k])=>k==='同伴'));
        slot.classList.toggle('ferried',hasBoat);
        info.append(el('b','',my.name),el('small','',[(hasBoat?'舟':''),r.mine[i].parts.some(([k])=>k==='同伴')?'同伴':'',sign>0?'胜':sign<0?'负':'平'].filter(Boolean).join(' · ')));
        bottom.append(portrait(people.get(my.name)),info);
        label(bottom,lane+' · '+my.name+(review?' · 明细':' · 撤回或换将'));
        const total=btn('value',''+r.mine[i].total,()=>inspect(i));
        label(total,lane+'战力 '+r.mine[i].total+'，查看明细');slot.append(bottom,total);
      }else{
        let mark='＋',note=target===i?'请选择手牌':'布阵';
        if(selected){
          const trial=line.slice();trial[i]=selected;
          const test=outcome(state,trial,boat);
          mark=test.mine[i].total;note=test.results[i]>0?'可胜':test.results[i]<0?'落后':'持平';
        }
        bottom.append(el('strong','',mark),el('span','',note));
        label(bottom,'我方'+lane+'，'+note);slot.append(bottom);
      }
      col.append(top,flag,slot);field.append(col);
    });
    // 选牌和预览只切换牌面状态，保留原节点，避免重播发牌或闪图。
    const hand=$('#hand'),shown=review?r.hand:state.hand;
    const rebuild=shown.some((name,i)=>hand.children[i]?.dataset.name!==name);
    if(rebuild)hand.replaceChildren();
    shown.forEach((name,index)=>{
      const c=cards[name],i=line.indexOf(name),active=selected===name;
      const card=hand.children[index]||btn('card','',()=>pick(name));
      card.classList.toggle('selected',active);
      card.classList.toggle('used',i>=0);
      card.classList.toggle('match',cards[selected]?.mate===name);
      card.disabled=review;card.setAttribute('aria-pressed',active);
      if(rebuild){
        card.dataset.name=name;
        card.title=name+' · '+c.skill+'  '+skills[c.skill]+' · 同伴 '+c.mate;
        card.append(portrait(people.get(name),'art'),el('strong','base',c.base),el('span','home',lanes[c.lane]),el('b','hero',name),
          el('small','skill',c.skill+' · '+skills[c.skill].replaceAll(' ','')),el('small','mate','同伴 · '+c.mate));
        hand.append(card);
      }
      const stamp=card.querySelector('.stamp');
      if(i<0)stamp?.remove();
      else if(!stamp)card.append(el('span','stamp',lanes[i]));
      else stamp.textContent=lanes[i];
    });
    const full=!line.includes(null),count=line.filter(Boolean).length;
    $('#reset').disabled=review||(!count&&!selected&&target===-1);
    $('#boat').disabled=review||state.used||!count;
    $('#boat').setAttribute('aria-pressed',ordering||boat!==-1);
    $('#boat').textContent=state.used?'援舟已用':boat===-1?'援舟 +2':'移舟 · '+lanes[boat];
    $('#play').disabled=!review&&!full;
    $('#play').textContent=review?(state.round===3?'战报':'下一轮'):'交锋';
    $('#hint').textContent=review?'本轮得旗 '+r.score[0]+' ∶ '+r.score[1]:
      ordering?'点已上阵的人物派舟，再点原处撤回':
      selected?selected+' · '+skills[cards[selected].skill]+'，选择一路':
      target>=0?'为'+lanes[target]+'选择一张手牌':
      full?'预计得旗 '+r.score[0]+' ∶ '+r.score[1]+'　点击上阵人物可收回':
      count?'已布阵 '+count+' / 3　同伴相邻，各加 2':'选手牌，再点空位。擅长地形加 2';
    save();
    if(before)motion.move(before,r);
  }
  document.addEventListener('keydown',e=>{
    if(sheet.open||e.altKey||e.ctrlKey||e.metaKey||e.repeat)return;
    if(waiting){
      if((e.code==='Enter'||e.code==='Space')&&document.activeElement===document.body){e.preventDefault();$('#begin').click()}
      return;
    }
    if(motion.busy){
      if(['Escape','Enter','Space'].includes(e.code)){e.preventDefault();motion.skip()}
      return;
    }
    if(e.key==='Escape'){deselect();draw()}
    if(e.code==='Space'&&document.activeElement.tagName!=='BUTTON'){e.preventDefault();play();return}
    if(review)return;
    if(/^[1-6]$/.test(e.key))pick(state.hand[Number(e.key)-1]);
    const i=['KeyQ','KeyW','KeyE'].indexOf(e.code);
    if(i!==-1)place(i);
  });
  init();
  window.BlogPageTransition?.ready();
})();
