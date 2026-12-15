/* 所有位移只作用于画面。布阵及得旗结果由 engine.js 提供。 */
window.FerryMotion=(()=>{
  'use strict';
  const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
  const layer=$('#effects'),lake=$('#lake');
  const enabled=()=>ShuihuMotion.enabled&&typeof layer.animate==='function'&&!document.hidden;
  const ease='cubic-bezier(.17,.74,.23,1)',rush='cubic-bezier(.26,.09,.35,1)';
  const point=node=>{
    const r=node.getBoundingClientRect();
    return {x:r.left+r.width/2+scrollX,y:r.top+r.height/2+scrollY,w:r.width,h:r.height};
  };
  const place=(n,p)=>{
    n.style.left=p.x+'px';n.style.top=p.y+'px';
  };
  const mark=(cls,p,text='')=>{
    const n=document.createElement('span');n.className='fx '+cls;n.textContent=text;
    place(n,p);layer.append(n);return n;
  };
  function run(node,frames,duration,delay=0,easing=ease){
    const a=node.animate(frames,{duration,delay,easing,fill:node.parentNode===layer?'both':'backwards'});
    if(node.parentNode===layer)a.onfinish=()=>node.remove();
    return a;
  }
  function clear(){
    layer.replaceChildren();
  }
  function burst(p,delay,count=10){
    for(let i=0;i<count;i++){
      const angle=(i+.3)*Math.PI*2/count;
      const step=24+((i*43)%55);
      const x=Math.cos(angle)*step,y=Math.sin(angle)*step*.7;
      const dot=mark('fleck',p);
      const turn='rotate('+Math.round(angle*57.3)+'deg)';
      run(dot,[
        {transform:'scale(.35)',opacity:0},
        {transform:'translate('+x*.45+'px,'+y*.45+'px) '+turn,opacity:1,offset:.35},
        {transform:'translate('+x+'px,'+(y+16)+'px) '+turn+' scale(.3)',opacity:0}
      ],410+i%3*54,delay,'cubic-bezier(.09,.58,.25,1)');
    }
  }
  function travel(node,to,duration,delay=0,scale=.35,lift=30){
    const start=point(node),dx=to.x-start.x,dy=to.y-start.y;
    const turn=dx>0?9:-9;
    return run(node,[
      {transform:'translate(0,0)',opacity:0},
      {opacity:1,offset:.12},
      {transform:'translate('+dx*.48+'px,'+(dy*.48-lift)+'px) rotate('+turn+'deg) scale('+(.6+scale*.4)+')',offset:.48},
      {opacity:1,offset:.81},
      {transform:'translate('+dx+'px,'+dy+'px) rotate(0deg) scale('+scale+')',opacity:0}
    ],duration,delay,rush);
  }
  function flight(card,seat,returning){
    const start=point(returning?seat:card),end=point(returning?card:seat);
    const clone=card.cloneNode(true);
    clone.className='fx card flying';clone.querySelector('.stamp')?.remove();clone.disabled=false;
    clone.style.width=(returning?end.w:start.w)+'px';
    clone.style.paddingBottom=getComputedStyle(card).paddingBottom;
    place(clone,start);layer.append(clone);
    if(returning){
      run(clone,[
        {transform:'scale(.3) rotate(-7deg)',opacity:0},
        {opacity:1,offset:.22},
        {transform:'translate('+(end.x-start.x)+'px,'+(end.y-start.y)+'px) scale(.98)',opacity:0}
      ],280,0,rush);
    }else{
      travel(clone,end,320,0,Math.min(.54,end.w/start.w),18);
      burst(end,222,7);
      run(seat,[{transform:'scale(.52)',opacity:0},{transform:'scale(1.14)',opacity:1,offset:.62},{transform:'scale(1)',opacity:1}],260,178);
      const stamp=card.querySelector('.stamp');
      if(stamp)run(stamp,[{scale:1.7,opacity:0},{scale:.92,opacity:1,offset:.76},{scale:1,opacity:1}],226,145);
    }
  }
  function bond(left,right){
    const a=point(left),b=point(right);
    const mid={x:(a.x+b.x)/2,y:a.y-a.h*.46};
    const cord=mark('cord',mid);
    cord.style.width=(b.x-a.x)+'px';
    run(cord,[{opacity:0,scale:'0 1'},{opacity:1,scale:'1 1',offset:.47},{opacity:1,offset:.74},{opacity:0}],780,208);
    const knot=mark('knot',mid);
    run(knot,[{transform:'scale(0) rotate(-90deg)',opacity:0},{transform:'scale(1.3)',opacity:1,offset:.4},{opacity:1,offset:.74},{transform:'scale(.8)',opacity:0}],730,280);
    burst(mid,365,8);
  }
  function launch(from,slot){
    const dest=point(slot);
    const dock={x:dest.x-dest.w*.45+23,y:dest.y+dest.h*.5-6};
    if(matchMedia('(max-width:570px)').matches)dock.x=dest.x-dest.w*.5+9;
    const target={x:dest.x-dest.w*.17,y:dest.y+dest.h*.42};
    slot.classList.add('docking');
    const boat=mark('skiff',from);
    const dx=target.x-from.x,dy=target.y-from.y;
    if(dx<0)boat.classList.add('west');
    run(boat,[
      {transform:'scale(.44)',opacity:0},
      {transform:'translate('+dx*.27+'px,'+(dy*.6-12)+'px) rotate(-8deg)',opacity:1,offset:.27},
      {transform:'translate('+dx+'px,'+dy+'px) rotate(3deg)',opacity:1,offset:.62},
      {transform:'translate('+dx+'px,'+(dy-6)+'px)',opacity:1,offset:.77},
      {transform:'translate('+(dock.x-from.x)+'px,'+(dock.y-from.y)+'px) scale(.34)',opacity:0}
    ],940,0,'ease-in-out');
    for(const delay of [360,490]){
      const ring=mark('wake',{x:target.x,y:target.y+13});
      run(ring,[{transform:'scale(.3)',opacity:0},{opacity:1,offset:.34},{transform:'scale(1.65)',opacity:0}],560,delay);
    }
    burst(target,570,8);
  }
  function gain(seat,text,delay){
    const p=point(seat);
    const n=mark('gain',{x:p.x,y:p.y-p.h*.405},text);
    run(n,[
      {opacity:0,transform:'scale(.65) translateY(5px)'},
      {opacity:1,transform:'scale(1.09) translateY(-7px)',offset:.23},
      {opacity:1,transform:'translateY(-13px)',offset:.68},
      {opacity:0,transform:'translateY(-29px)'}
    ],800,delay);
    run(seat.querySelector('.value'),[{scale:1},{scale:1.36,color:'#fff6c4',offset:.39},{scale:1}],386,delay);
  }
  function capture(){
    const old=new Map();
    for(const n of all('#hand .card'))old.set(n.dataset.name,point(n));
    const seats=all('.slot').map(slot=>({
      name:slot.dataset.name,paired:slot.classList.contains('paired'),boat:slot.classList.contains('ferried'),
      power:Number(slot.querySelector('.value')?.textContent||0)
    }));
    return {old,seats};
  }
  function move(previous,result){
    if(!enabled())return;
    clear();
    const cards=new Map(all('#hand .card').map(n=>[n.dataset.name,n]));
    const slots=all('.slot'),last=previous.seats;
    slots.forEach((seat,i)=>{
      const prior=last[i],name=seat.dataset.name,old=prior.name;
      if(name!==old){
        if(old)flight(cards.get(old),seat,true);
        if(name)flight(cards.get(name),seat.querySelector('.portrait'),false);
      }
      if(!name)return;
      const paired=seat.classList.contains('paired'),ferried=seat.classList.contains('ferried');
      const newPair=paired&&(!prior.paired||name!==old);
      const newBoat=ferried&&!prior.boat;
      if(newBoat)launch(point($('#boat')),seat);
      if(newPair&&slots[i+1]?.classList.contains('paired'))bond(seat,slots[i+1]);
      let title='',delay=260;
      if(newBoat){title='援舟 +2';delay=615}
      else if(newPair){
        const sum=result.mine[i].parts.filter(([k])=>k==='同伴'||k.endsWith('谋')).reduce((a,[,v])=>a+v,0);
        title='同伴 +'+sum;delay=394;
      }else if(name!==old){
        const add=result.mine[i].parts.slice(1).find(([k])=>k!=='援舟');
        if(add)title=add[0]+' +'+add[1];
      }else if(result.mine[i].total!==prior.power){
        const delta=result.mine[i].total-prior.power;
        title=delta>0?'战力 +'+delta:'战力 '+delta;
      }
      if(title)gain(seat,title,delay);
    });
  }
  // Announce the double-flag location before revealing either hand.
  function deal(previous){
    if(finish)return;
    clear();
    const full=enabled(),sound=window.FerryAudio;
    const ceremony=$('#ceremony'),scene=$('#gold-scene'),lane=$('.prized'),deck=all('#hand .card');
    const laneIndex=all('.lane').indexOf(lane);
    const timers=[],actions=[],backs=[];
    const later=(fn,t)=>timers.push(setTimeout(fn,t));
    const animate=(...args)=>{if(full)actions.push(run(...args))};
    const unlock=()=>{
      if(finish!==unlock)return;
      finish=null;
      timers.forEach(clearTimeout);actions.forEach(a=>a.cancel());
      for(const back of backs)back.remove();
      deck.forEach(n=>{n.classList.remove('incoming');n.style.visibility=''});
      lane.classList.remove('announced');
      document.body.classList.remove('showing-prize','dealing');
      $('#hand').inert=false;$('main').inert=false;$('header nav').inert=false;
      ceremony.hidden=true;scene.hidden=false;
      if(document.activeElement===$('#skip-opening'))document.activeElement.blur();
    };
    finish=unlock;
    $('#skip-opening').onclick=skip;
    try{
      window.scrollTo(0,0);
      sound.stop();sound.play('begin');
      document.body.classList.add('showing-prize','dealing');
      $('main').inert=true;$('header nav').inert=true;
      scene.dataset.lane=laneIndex;
      $('#gold-name').textContent=Ferry.lanes[laneIndex];
      $('#stage-round').textContent=$('#round').textContent;
      scene.hidden=false;ceremony.hidden=false;
      $('#skip-opening').focus({preventScroll:true});
      later(()=>sound.play('prize',laneIndex),255);
      const announce=full?1690:1340;
      if(full){
        const p=point(scene),q=point(lane.querySelector('.flag'));
        animate(scene,[
            {transform:'scale(.88) translateY(15px)',opacity:0,easing:ease},
            {transform:'none',opacity:1,offset:.37},
            {transform:'none',opacity:1,offset:.74,easing:'ease-in-out'},
            {transform:'translate('+(q.x-p.x)+'px,'+(q.y-p.y)+'px) scale(.17)',opacity:0}
          ],announce,0,'linear');
      }
      later(()=>{
        scene.hidden=true;
        document.body.classList.remove('showing-prize');
          for(const n of [$('header'),$('main')])animate(n,[{opacity:0},{opacity:1}],380);
        lane.classList.add('announced');
        animate(lane.querySelector('.flag span'),[{scale:1.95,opacity:0},{scale:.92,opacity:1,offset:.72},{scale:1}],430);
        all('.enemy').forEach((n,i)=>animate(n,[{opacity:0,transform:'translateY(-23px)'},{opacity:1,transform:'none'}],372,90+i*95));
        sound.play('foes');
        const area=point($('#hand'));
        let index=0;
        for(const card of deck){
          const was=previous?.old.get(card.dataset.name);
          const p=point(card);
          if(was){
            animate(card,[{transform:'translate('+(was.x-p.x)+'px,'+(was.y-p.y)+'px)'},{transform:'none'}],485);
            continue;
          }
          const turn=index++,delay=full?480+turn*370:260+turn*250;
          if(!full){
            card.style.visibility='hidden';
            later(()=>{card.style.visibility='';sound.play('deal',turn)},delay);
            continue;
          }
          const back=document.createElement('span');back.className='back';back.setAttribute('aria-hidden','true');
          card.classList.add('incoming');card.append(back);backs.push(back);
          const x=area.x-p.x,y=area.y-p.y+area.h*.22;
          const roll=turn%2?-6:6;
          const pose=(dx,dy,spin,flip,s)=>'perspective(930px) translate('+dx+'px,'+dy+'px) rotate('+spin+'deg) rotateY('+flip+'deg) scale('+s+')';
          animate(card,[
            {opacity:0,transform:pose(x,y,0,180,.64)},
            {opacity:1,transform:pose(x*.94,y*.96-6,roll,180,.72),offset:.14},
            {opacity:1,transform:pose(x*.45,y*.46-p.h*.22,roll,90,1.01),offset:.46},
            {opacity:1,transform:pose(x*.13,-p.h*.13,roll*.42,20,1.05),offset:.7},
            {opacity:1,transform:pose(0,3,0,0,.985),offset:.9},
            {opacity:1,transform:pose(0,0,0,0,1)}
          ],865,delay,'linear');
          animate(back,[{opacity:1},{opacity:1,offset:.45},{opacity:0,offset:.465},{opacity:0}],865,delay,'linear');
          later(()=>sound.play('deal',turn),delay+563);
          later(()=>{back.remove();card.classList.remove('incoming')},delay+845);
        }
        later(unlock,full?480+Math.max(0,index-1)*370+895:300+index*250);
      },announce);
    }catch(err){unlock();console.warn('发牌演出中止',err)}
  }
  let finish=null;
  function clash(result,tide,totals,sound,report){
    if(!enabled()){report();return}
    clear();
    const lanes=all('.lane'),scores=[$('#mine'),$('#theirs')];
    const active=scores.map((n,i)=>totals[i]-result.score[i]);
    const orders=$('#play'),controls=[$('#field'),$('#hand'),$('header nav')];
    const timers=[];
    const later=(fn,ms)=>timers.push(setTimeout(fn,ms));
    const motions=[];
    // 本轮已保存。动画中的数字只是各路揭晓的过程。
    const restoreText=orders.textContent;
    function end(){
      if(!finish)return;
      finish=null;
      timers.forEach(clearTimeout);
      for(const a of motions)a.cancel();
      clear();document.body.classList.remove('resolving');
      controls.forEach(n=>n.inert=false);
      scores.forEach((n,i)=>n.textContent=totals[i]);
      orders.textContent=restoreText;
      report();
    }
    finish=end;
    try{
      if($('#field').getBoundingClientRect().top<0)window.scrollTo(0,0);
      scores.forEach((n,i)=>n.textContent=active[i]);
      orders.textContent='看战报';
      controls.forEach(n=>n.inert=true);
      document.body.classList.add('resolving');
      lanes.forEach((lane,i)=>{
        const sign=result.results[i],side=sign>0?0:1;
        const start=65+i*325,hit=start+196;
        const flag=lane.querySelector('.flag'),p=point(flag);
        const distance=p.h*.34;
        for(const [j,who] of ['.slot','.enemy'].entries()){
          const n=lane.querySelector(who),d=j?1:-1;
          const lose=sign!==0&&j!==side;
          motions.push(run(n,[
            {transform:'none'},
            {transform:'translateY('+(-6*d)+'px)',offset:.14},
            {transform:'translateY('+(d*distance)+'px) scale(1.025)',offset:.38},
            {transform:'translateY('+(-d*(lose?11:4))+'px) rotate('+(lose?-1.8:.5)+'deg)',offset:.59},
            {transform:'none'}
          ],514,start,'ease-in-out'));
          if(lose)motions.push(run(n,[{opacity:1},{opacity:.5,offset:.26},{opacity:.77}],1090,hit));
        }
        motions.push(run(flag,[{opacity:1},{opacity:0,offset:.08},{opacity:0,offset:.91},{opacity:1}],1740-i*325,hit-85,'linear'));
        for(const dir of [-1,1]){
          const brush=mark('brush',p);
          brush.style.rotate=dir*13+'deg';
          if(dir<0)brush.classList.add('reverse');
          run(brush,[{scale:'0 1',opacity:0},{scale:'1.12 1',opacity:1,offset:.3},{scale:'1 1',opacity:0}],440,hit-55);
        }
        burst(p,hit,16);
        const seal=mark('verdict '+(sign>0?'victory':sign<0?'defeat':'drawn'),p,sign>0?'胜':sign<0?'负':'平');
        run(seal,[
          {opacity:0,transform:'scale(2.25) rotate(13deg)'},
          {opacity:1,transform:'scale(.9) rotate(-11deg)',offset:.14},
          {transform:'scale(1) rotate(-7deg)',offset:.21},
          {opacity:1,offset:.89},{opacity:0,transform:'scale(.96) rotate(-7deg)'}
        ],1590-i*325,hit+35,'linear');
        later(()=>sound('hit',i),hit);
        if(sign===0)return;
        const count=i===tide?2:1;
        const target=point(scores[side]);
        for(let j=0;j<count;j++){
          const delay=hit+244+j*95;
          const pennant=mark('pennant '+(side?'blue':'red'),{x:p.x+(side?25:-25),y:p.y});
          travel(pennant,target,519,delay,.63,48);
          later(()=>{
            scores[side].textContent=++active[side];
            motions.push(run(scores[side],[{scale:1},{scale:1.43,color:'#fff9b5',offset:.32},{scale:1}],315));
            burst(target,0,8);
          },delay+459);
        }
      });
      later(end,2010);
    }catch(error){
      end();console.warn('交锋动效中止',error);
    }
  }
  const skip=()=>{
    if(document.body.classList.contains('dealing'))window.FerryAudio.stop();
    finish?.();
  };
  function stop(){
    if(finish)skip();
    else clear();
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  window.addEventListener('resize',stop);
  window.addEventListener('shuihu:motion',()=>{
    stop();
    if(!enabled())for(const n of [$('#hand'),$('#field'),$('.scores')])n.getAnimations?.({subtree:true}).forEach(a=>a.cancel());
  });
  for(let i=0;i<14;i++){
    const light=document.createElement('i');
    light.style.left=(i*37%99)+'%';light.style.top=(29+i*23%59)+'%';
    light.style.animationDelay=-(i*1.7)+'s';
    light.style.animationDuration=(7+i%6)+'s';lake.append(light);
  }
  return {capture,move,clear,deal,clash,skip,get busy(){return !!finish}};
})();
