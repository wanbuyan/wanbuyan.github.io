/* 一场使用二十四张不同的牌。对方只根据本方手牌和本轮渡口排阵。 */
(function(root){
  'use strict';
  const lanes=['山道','沙洲','水寨'],modes=['初游','争渡','鏖战'];
  const skills={
    援:'相邻友军各 +1',锋:'在争夺点 +2',隐:'非争夺点 +1',
    奇:'对位底力更高时 +3',守:'两翼 +1',谋:'相邻同伴再 +2'
  };
  // 姓名、底力、擅长地形、特技。每一行是图谱中的一对人物。
  const pairs=[
    [['林冲',5,0,'锋'],['鲁智深',5,1,'守']],
    [['宋江',4,1,'援'],['花荣',5,0,'隐']],
    [['阮小五',4,2,'奇'],['阮小七',5,2,'锋']],
    [['晁盖',5,1,'锋'],['吴用',4,0,'谋']],
    [['卢俊义',6,0,'隐'],['燕青',4,1,'奇']],
    [['武松',5,0,'守'],['孙二娘',4,1,'谋']],
    [['李逵',5,0,'锋'],['戴宗',4,2,'援']],
    [['杨雄',5,2,'隐'],['石秀',5,1,'锋']],
    [['刘唐',5,0,'守'],['公孙胜',4,2,'援']],
    [['扈三娘',5,1,'隐'],['王英',4,2,'奇']],
    [['李俊',5,2,'守'],['张顺',5,2,'锋']],
    [['杨志',5,1,'守'],['徐宁',5,0,'隐']]
  ];
  const cards={};
  for(const pair of pairs)pair.forEach(([name,base,lane,skill],i)=>{
    cards[name]={name,base,lane,skill,mate:pair[1-i][0]};
  });
  const blank=()=>[null,null,null];
  function power(line,rival,tide,boat=-1){
    return line.map((name,i)=>{
      if(!name)return {total:0,parts:[]};
      const c=cards[name],parts=[['底力',c.base]];
      const bonus=(what,n)=>parts.push([what,n]);
      if(c.lane===i)bonus(lanes[i],2);
      if(c.skill==='锋'&&i===tide)bonus('锋',2);
      if(c.skill==='隐'&&i!==tide)bonus('隐',1);
      if(c.skill==='守'&&i!==1)bonus('守',1);
      if(c.skill==='奇'&&cards[rival[i]]?.base>c.base)bonus('奇',3);
      for(const adj of [i-1,i+1]){
        const ally=cards[line[adj]];
        if(!ally)continue;
        if(ally.skill==='援')bonus(ally.name+'援',1);
        if(c.mate===ally.name){
          bonus('同伴',2);
          if(ally.skill==='谋')bonus(ally.name+'谋',2);
        }
      }
      if(boat===i)bonus('援舟',2);
      return {parts,total:parts.reduce((s,[,n])=>s+n,0)};
    });
  }
  function outcome(state,line,boat=-1){
    const tide=state.tides[state.round];
    const mine=power(line,state.enemy,tide,boat);
    const theirs=power(state.enemy,line,tide,state.enemyBoat);
    const score=[0,0];
    const results=mine.map((p,i)=>{
      const sign=Math.sign(p.total-theirs[i].total);
      if(sign)score[sign>0?0:1]+=i===tide?2:1;
      return sign;
    });
    return {mine,theirs,results,score};
  }
  function choices(hand){
    const lines=[];
    for(const a of hand)for(const b of hand)if(a!==b)for(const c of hand)if(c!==a&&c!==b)lines.push([a,b,c]);
    return lines;
  }
  function deploy(s){
    const tide=s.tides[s.round];
    const rank=line=>power(line,blank(),tide).reduce((v,p,i)=>{
      // 优先照顾争夺点，保留其他两路的竞争力。
      const value=Math.min(p.total,9)+(p.total-9>0?(p.total-9)*.3:0);
      return v+value*(i===tide?1.8:1);
    },0);
    const formations=choices(s.rival).map(line=>({line,value:rank(line)})).sort((a,b)=>b.value-a.value);
    const pick=s.mode===0?[68,18,7][s.round]:s.mode===1?[9,4,1][s.round]:0;
    s.enemy=formations[pick].line;
    s.enemyBoat=s.mode>0&&s.round===2?tide:-1;
  }
  function create(seed,mode=0){
    let x=seed>>>0;
    function shuffle(list){
      const arr=list.slice();
      for(let i=arr.length-1;i>0;i--){
        x=(Math.imul(1664525,x)+1013904223)>>>0;
        const j=Math.floor((x/4294967296)*(i+1));
        [arr[i],arr[j]]=[arr[j],arr[i]];
      }
      return arr;
    }
    const deck=shuffle(pairs).map(pair=>pair.map(c=>c[0]));
    let a=shuffle(deck.slice(0,6).flat()),b=shuffle(deck.slice(6).flat());
    let tides=shuffle([0,1,2]);
    if(mode===0){
      a=['林冲','鲁智深','吴用','张顺','花荣','阮小五'];
      b=['卢俊义','扈三娘','李俊','公孙胜','石秀','徐宁'];
      const rest=shuffle(Object.keys(cards).filter(n=>!a.includes(n)&&!b.includes(n)));
      a.push(...rest.slice(0,6));b.push(...rest.slice(6));tides=[1,2,0];
    }
    const s={seed,mode,tides,round:0,score:[0,0],hand:a.splice(0,6),rival:b.splice(0,6),stock:a,other:b,used:false,history:[]};
    deploy(s);return s;
  }
  function commit(s,line,boat=-1){
    if(s.round>=3||!Array.isArray(line)||line.length!==3||new Set(line).size!==3||!line.every(n=>s.hand.includes(n)))throw Error('请在三路各派一人');
    if(!Number.isInteger(boat)||boat< -1||boat>2||s.used&&boat!==-1)throw Error('援舟不可用');
    const result=outcome(s,line,boat);
    s.history.push({line:[...line],hand:s.hand,boat,enemy:s.enemy,enemyBoat:s.enemyBoat,...result});
    s.score=s.score.map((v,i)=>v+result.score[i]);
    if(boat!==-1)s.used=true;
    s.round++;
    if(s.round<3){
      s.hand=s.hand.filter(n=>!line.includes(n)).concat(s.stock.splice(0,3));
      s.rival=s.rival.filter(n=>!s.enemy.includes(n)).concat(s.other.splice(0,3));
      deploy(s);
    }
    return result;
  }
  function restore(data){
    if(!Number.isInteger(data.seed)||!Number.isInteger(data.mode)||!modes[data.mode]||!Array.isArray(data.moves))throw Error('存档格式错误');
    const s=create(data.seed,data.mode);
    for(const move of data.moves)commit(s,move.line,move.boat);
    return s;
  }
  const api={cards,lanes,modes,skills,create,blank,choices,outcome,commit,restore};
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.Ferry=api;
})(globalThis);
