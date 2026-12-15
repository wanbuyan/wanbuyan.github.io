/* Sound is unlocked only by a user action. No runtime downloads or synthesis. */
window.FerryAudio=(()=>{
  'use strict';
  const button=document.querySelector('#sound'),key='wby.ferry.v1.audio';
  const Context=window.AudioContext||window.webkitAudioContext;
  const buffers=new Map(),voices=new Set();
  let enabled=true,ctx,bus;
  try{enabled=localStorage.getItem(key)!=='false'}catch{}
  function unlock(){
    if(!Context||!enabled)return;
    try{
      if(!ctx){
        ctx=new Context();
        bus=ctx.createGain();bus.gain.value=.68;
        const guard=ctx.createDynamicsCompressor();
        guard.threshold.value=-12;guard.knee.value=12;guard.ratio.value=4;
        bus.connect(guard).connect(ctx.destination);
      }
      if(ctx.state==='suspended')ctx.resume().catch(()=>{});
    }catch{button.hidden=true}
  }
  function buffer(id){
    if(!buffers.has(id)){
      const src=atob(window.FerrySamples[id]),buf=ctx.createBuffer(1,src.length/2,24000);
      const dst=buf.getChannelData(0);
      for(let i=0;i<dst.length;i++){
        const v=src.charCodeAt(2*i)+src.charCodeAt(2*i+1)*256;
        dst[i]=(v>=32768?v-65536:v)/32768;
      }
      buffers.set(id,buf);
    }
    return buffers.get(id);
  }
  function stop(){
    for(const v of voices){
      const t=ctx.currentTime;
      v.gain.gain.setTargetAtTime(0,t,.009);v.source.stop(t+.045);
    }
    voices.clear();
  }
  function sample(id,level,rate=1,delay=0,pan=0){
    if(!enabled||!bus||document.hidden)return;
    try{
      const source=ctx.createBufferSource(),gain=ctx.createGain(),voice={source,gain};
      source.buffer=buffer(id);source.playbackRate.value=rate;gain.gain.value=level;
      source.connect(gain);
      if(pan&&ctx.createStereoPanner){
        const stereo=ctx.createStereoPanner();stereo.pan.value=pan;gain.connect(stereo).connect(bus);
      }else gain.connect(bus);
      voices.add(voice);source.onended=()=>voices.delete(voice);
      source.start(ctx.currentTime+delay);
    }catch{/* 不可用的音频不阻断出牌。 */}
  }
  function play(cue,i=0){
    const pan=(i-1)*.24;
    switch(cue){
      case 'begin':sample('fan',.5,.94);break;
      case 'prize':sample('drum',.65,.84);sample('gong',.36,.63,.12,pan);break;
      case 'foes':sample('cloth',.39,.84);break;
      case 'deal':sample(i%2?'drop':'paper',.31,[1.04,.96,1.1,1,.98,1.06][i],0,(i-2.5)*.14);break;
      case 'pick':sample('turn',.29,1.28);break;
      case 'undo':sample('cloth',.41,1.14);break;
      case 'place':sample('paper',.5,.94,.056,pan);sample('wood',.38,.9,.22,pan);break;
      case 'pair':sample('bell',.36,.84,.23);sample('bell',.24,1.26,.39);break;
      case 'boat':sample('water',.61,.85,.05,pan);break;
      case 'hit':sample('drum',.64,[.89,1,.78][i],0,pan);sample('wood',.43,.78,.04,pan);break;
      case 'win':sample('roll',.46);sample('gong',.35,.8,.09);sample('bell',.32,.96,.43);break;
      case 'loss':sample('drum',.54,.64);sample('wood',.36,.78,.31);break;
      case 'draw':sample('wood',.53,.82);break;
    }
  }
  function sync(){
    button.hidden=!Context;
    button.setAttribute('aria-pressed',enabled);
    button.title=enabled?'关闭音效':'开启音效';
  }
  button.onclick=()=>{
    enabled=!enabled;sync();
    try{localStorage.setItem(key,String(enabled))}catch{}
    if(enabled){unlock();play('pick')}else stop();
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  window.addEventListener('pagehide',stop);
  sync();
  return {unlock,play,stop};
})();
