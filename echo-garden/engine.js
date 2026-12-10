/* 纯规则层：只有成功的一步会推进回声；所有状态可完整撤销。 */
(function(root){
  'use strict';
  const clone=value=>structuredClone(value);
  function parse(definition){
    const rows=definition.map,width=rows[0].length;
    if(rows.some(row=>row.length!==width||/[^#.*SEabAB]/.test(row)))throw Error('庭院地图格式错误');
    const cells=rows.join('').split(''),starts=[],exits=[],stars=[];
    cells.forEach((cell,i)=>{if(cell==='S')starts.push(i);if(cell==='E')exits.push(i);if(cell==='*')stars.push(i);});
    if(starts.length!==1||exits.length!==1||!stars.length)throw Error('庭院必须有一个起点、一个出口和光点');
    const obstacles=(definition.obstacles||[]).map((item,index)=>{
      if(!['fire','bridge','wind','gust'].includes(item.kind))throw Error('未知时序机关');
      const period=item.kind==='wind'?item.directions?.length:item.period;
      if(!Number.isInteger(period)||period<2||period>12)throw Error('机关周期需要为2至12');
      let positions;
      if(item.cells){positions=item.cells.map(([x,y])=>{if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||x>=width||y<0||y>=rows.length)throw Error('机关坐标越界');return y*width+x;});}
      else{
        if(!['row','column'].includes(item.axis)||!Number.isInteger(item.index)||item.index<0||item.index>=(item.axis==='row'?rows.length:width))throw Error('机关行列越界');
        positions=cells.flatMap((tile,pos)=>tile!=='#'&&(item.axis==='row'?Math.floor(pos/width):pos%width)===item.index?[pos]:[]);
      }
      if(!positions.length||positions.some(pos=>cells[pos]==='#'))throw Error('机关必须位于石板上');
      const active=item.active||[1];
      if(active.some(n=>!Number.isInteger(n)||n<0||n>=period))throw Error('机关触发回合错误');
      if(item.kind==='wind'&&item.directions.some(d=>!['up','down','left','right'].includes(d)))throw Error('风向错误');
      if(item.kind==='gust'){
        if(!['up','down','left','right'].includes(item.direction))throw Error('吹送风向错误');
        if(item.toColumn!==undefined&&(!Number.isInteger(item.toColumn)||item.toColumn<0||item.toColumn>=width))throw Error('吹送列越界');
        if(item.toRow!==undefined&&(!Number.isInteger(item.toRow)||item.toRow<0||item.toRow>=rows.length))throw Error('吹送行越界');
        if(item.toColumn===undefined&&item.toRow===undefined&&(!Number.isInteger(item.distance)||item.distance<1))throw Error('吹送距离错误');
      }
      return {...item,id:item.id||'obstacle-'+index,period,active,positions,offset:item.offset||0,label:item.label||{fire:'喷火器',bridge:'潮汐桥',wind:'风道',gust:'吹送风场'}[item.kind]};
    });
    const hold={A:1,B:1,...definition.hold};
    if(Object.values(hold).some(n=>!Number.isInteger(n)||n<1||n>6))throw Error('机关蓄力需要1至6回合');
    return {...definition,cells,width,height:rows.length,start:starts[0],exit:exits[0],stars,obstacles,hold};
  }
  function initial(level){return {player:level.start,collected:[],echo:null,recording:null,turns:0,tick:0,plateTicks:{A:0,B:0},echoes:0,won:false};}
  function echoPosition(state){return state.echo?state.echo.path[state.echo.index]:null;}
  function gates(level,state){
    const active=new Set();
    for(const pos of [state.player,echoPosition(state)])if(pos!==null&&/^[ab]$/.test(level.cells[pos])){
      const gate=level.cells[pos].toUpperCase();
      if(level.hold[gate]===1||(state.plateTicks?.[gate]||0)>=level.hold[gate])active.add(gate);
    }
    return active;
  }
  function hazards(level,state,turn=(state.tick||0)+1){
    return level.obstacles.map(item=>{const phase=((turn+item.offset)%item.period+item.period)%item.period;return {...item,turn,phase,active:item.kind==='wind'||item.active.includes(phase),direction:item.kind==='wind'?item.directions[phase]:item.direction};});
  }
  function gustLanding(level,item,pos){
    const [dx,dy]={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[item.direction];
    const x=item.toColumn??(pos%level.width+dx*(item.distance||0)),y=item.toRow??(Math.floor(pos/level.width)+dy*(item.distance||0));
    return x<0||x>=level.width||y<0||y>=level.height?null:y*level.width+x;
  }
  function act(level,previous,command){
    const reject=message=>({ok:false,state:previous,message,events:[]});
    if(previous.won)return reject('本关已完成。');
    const state=clone(previous),events=[];
    if(command==='record'){
      if(!state.recording){
        state.echo=null;
        state.recording={anchor:{player:state.player,collected:state.collected.slice(),tick:state.tick||0,plateTicks:clone(state.plateTicks)},path:[state.player]};
        return {ok:true,state,kind:'record',message:'录制中，再按 R 回放。',events};
      }
      if(state.recording.path.length<2)return reject('先走一步，或等待一步，再开始回放。');
      const recording=state.recording;
      state.player=recording.anchor.player;state.collected=recording.anchor.collected.slice();
      state.tick=recording.anchor.tick;state.plateTicks=clone(recording.anchor.plateTicks);
      state.echo={path:recording.path.slice(),index:0};state.recording=null;state.echoes++;
      return {ok:true,state,kind:'rewind',message:'已回到录制起点，时序一并复原。',events};
    }
    const direction={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0],wait:[0,0]}[command];
    if(!direction)return reject('未知操作。');
    if(state.recording&&state.recording.path.length-1>=level.capacity)return reject('记录已满，请先开始回放。');
    const x=state.player%level.width+direction[0],y=Math.floor(state.player/level.width)+direction[1];
    let target=y*level.width+x;
    if(x<0||y<0||x>=level.width||y>=level.height||level.cells[target]==='#')return reject('无法通过。');
    const nextTick=(state.tick||0)+1;
    const upcoming=hazards(level,state,nextTick),entry=target;
    function danger(pos){for(const obstacle of upcoming){
      if(!obstacle.active||!obstacle.positions.includes(pos))continue;
      if(obstacle.kind==='fire'||obstacle.kind==='bridge')return '第 '+nextTick+' 回合'+obstacle.label+(obstacle.kind==='fire'?'喷火，':'关闭，')+'该格不能落脚。换条路或在安全格等待。';
    }return '';}
    const warning=danger(target);if(warning)return reject(warning);
    for(const obstacle of upcoming){
      if(!obstacle.active||!obstacle.positions.includes(target))continue;
      if(obstacle.kind==='wind'){
        if(command!=='wait'&&command!==obstacle.direction)return reject('第 '+nextTick+' 回合风道朝'+{up:'上',down:'下',left:'左',right:'右'}[obstacle.direction]+'，只能顺着箭头进入。');
      }
    }
    const gust=upcoming.find(item=>item.kind==='gust'&&item.active&&item.positions.includes(target));
    if(gust){
      target=gustLanding(level,gust,target);
      if(target===null||level.cells[target]==='#')return reject('吹送落点被挡住，这一步不能执行。');
      const landingWarning=danger(target);if(landingWarning)return reject('吹送落点危险。'+landingWarning);
      events.push('gust');
    }
    if(state.echo)state.echo.index=Math.min(state.echo.index+1,state.echo.path.length-1);
    const tile=level.cells[target];
    // 同一步中先预演回声的位置，再判断门；撞墙或闭门时整步撤销。
    const positions=[target,echoPosition(state)];
    const charges={};
    for(const gate of ['A','B'])charges[gate]=positions.some(pos=>pos!==null&&level.cells[pos]===gate.toLowerCase())?Math.min(level.hold[gate],(state.plateTicks?.[gate]||0)+1):0;
    const open=positions.some(pos=>pos!==null&&level.cells[pos]===tile.toLowerCase())&&charges[tile]>=level.hold[tile];
    if(/^[AB]$/.test(tile)&&!open)return reject(tile+' 门关闭，需踩住机关 '+tile+'。');
    if(entry!==target&&/^[AB]$/.test(level.cells[entry])){
      const gate=level.cells[entry];if(!positions.some(pos=>pos!==null&&level.cells[pos]===gate.toLowerCase())||charges[gate]<level.hold[gate])return reject(gate+' 门关闭，无法进入风场。');
    }
    state.player=target;state.turns++;state.tick=nextTick;state.plateTicks=charges;
    for(const pos of new Set([entry,target]))if(level.cells[pos]==='*'&&!state.collected.includes(pos)){state.collected.push(pos);events.push('star');}
    if(state.recording)state.recording.path.push(target);
    if(target===level.exit&&state.collected.length===level.stars.length&&!state.recording){state.won=true;events.push('win');}
    let message=state.won?'本关完成。':command==='wait'?'等待一步。':'';
    if(target===level.exit&&!state.won)message=state.recording?'录制中不会完成关卡，先开始回放。':'还差 '+(level.stars.length-state.collected.length)+' 枚光点。';
    if(gust&&!message)message='借风越过庭院。';
    return {ok:true,state,kind:command==='wait'?'wait':'move',message,events,via:gust?entry:null};
  }
  const api={parse,initial,act,gates,hazards,gustLanding,echoPosition,clone};
  if(typeof module==='object'&&module.exports)module.exports=api;else root.EchoGardenEngine=api;
})(typeof window==='object'?window:globalThis);
