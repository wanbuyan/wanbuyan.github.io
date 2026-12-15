/* 首次访问跟随系统。显式预览只作用于当前地址，点开关才记住用户选择。 */
window.ShuihuMotion=(()=>{
  'use strict';
  const key='wby.shuihu.motion',toggle=document.querySelector('#motion');
  const system=matchMedia('(prefers-reduced-motion: reduce)');
  const url=new URL(location.href),options=['on','off'];
  let selection=url.searchParams.get('motion');
  if(!options.includes(selection)){
    try{selection=localStorage.getItem(key)}catch{selection=null}
  }
  let enabled;
  function sync(){
    enabled=options.includes(selection)?selection==='on':!system.matches;
    document.documentElement.classList.toggle('still',!enabled);
    toggle.setAttribute('aria-pressed',enabled);
    toggle.title=enabled?'关闭动效':'开启动效';
    window.dispatchEvent(new Event('shuihu:motion'));
  }
  toggle.onclick=()=>{
    selection=enabled?'off':'on';
    try{localStorage.setItem(key,selection)}catch{}
    const active=new URL(location.href);
    if(active.searchParams.has('motion')){
      active.searchParams.delete('motion');
      try{history.replaceState(history.state,'',active.href)}catch{}
    }
    sync();
  };
  system.addEventListener('change',()=>{if(!options.includes(selection))sync()});
  sync();
  return {get enabled(){return enabled}};
})();
