// 室內外共用控制列。切換外觀不動相機、時間或板子。
function makeControls({machine=false,tour=null}={}){
  let hd=clubHD,held=false,last='';
  const mark=$('alpine').querySelector('strong'),track=$('progress');
  mark.textContent=D.name;
  $('rideDock').insertBefore($('bgear'),$('manual'));
  $('bgear').querySelector('kbd').hidden=true;
  const lesson=document.createElement('button');
  lesson.id='demoGo';lesson.textContent='看示範';lesson.className='alt';
  $('act').insertBefore(lesson,$('go').nextSibling);
  const tip=document.createElement('li');
  tip.innerHTML='<span class="k">K</span> 暫停　<span class="k">V</span> 原版／新版　<span class="k">J</span> 重來';
  $('help').querySelector('ul').append(tip);
  const active=()=>auto.on||!!tour?.active;
  function sync(){
    const demo=active(),tag=[hd,held,SKI,demo,look,!!tour?.active].join();
    if(tour?.active)track.style.width=(tour.progress*100)+'%';
    if(tag===last)return;
    last=tag;
    $('alps').setAttribute('aria-pressed',hd);$('legacy').setAttribute('aria-pressed',!hd);
    $('manual').textContent=demo?'自己滑':'看示範';
    $('hold').textContent=held?'繼續':'暫停';
    $('again').textContent=demo?'重播':'重來';
    $('trailMode').textContent=held?'暫停比較':(SKI?'雙板':'單板')+(demo?(tour?.active||machine?'連續彎':'自動示範'):'自由滑行');
    track.parentElement.hidden=!tour?.active;
    stage.classList.toggle('demo',demo);
    stage.classList.toggle('held',held);
  }
  function menu(v){$('bar').classList.toggle('open',v);$('tools').setAttribute('aria-expanded',v);}
  function quality(v){hd=clubHD=v;sync();}
  function freeze(v){
    held=v;syncPause();sync();
    if(v){for(const k in keys)keys[k]=false;touch.id=-1;touch.steer=0;touch.tuck=touch.brake=tBrake=tJump=false;}
  }
  function release(){
    if(tour?.active)tour.stop();
    if(auto.on)toggleAuto();
    if(held)freeze(false);
    sync();
  }
  function manual(){
    if(active()){release();toast(matchMedia('(pointer:coarse)').matches?'拖曳左側轉彎':'← → 轉彎　↑ 加速　↓ 煞車',1350);return;}
    startDemo();
  }
  function startDemo(){
    if(BD.on||BD.busy){BD.gen++;BD.busy=false;bodyStop();}
    if(held)freeze(false);
    initAudio();menu(false);
    if(machine){if(look)setLook(false);started=true;if(!auto.on)toggleAuto();if(!M.on)start();}
    else if(look&&sel>=0){primary();if(!auto.on)toggleAuto();}
    else if(tour){if(auto.on)toggleAuto();tour.restart();}
    else{if(look)primary();if(!auto.on)toggleAuto();}
    sync();
  }
  function restart(){
    if(held)freeze(false);
    if(machine)start();
    else if(tour?.active)tour.restart();
    else doReset();
    sync();
  }
  function hotkey(code){
    if(code==='KeyV'){quality(!hd);return true;}
    if(code==='KeyK'){freeze(!held);return true;}
    if(code==='KeyJ'){restart();return true;}
    if(code==='Escape'){if(held)freeze(false);menu(false);return true;}
    if(['KeyA','KeyD','KeyS','KeyW','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'].includes(code))release();
    return false;
  }
  function close(){menu(false);if(held)freeze(false);}
  for(const [id,cb] of Object.entries({alps:()=>quality(true),legacy:()=>quality(false),hold:()=>freeze(!held),again:restart,
      manual,demoGo:startDemo,tools:()=>menu(!$('bar').classList.contains('open'))})){
    $(id).onclick=()=>{if(id!=='tools')menu(false);cb();canvas.focus({preventScroll:true});};
  }
  $('bar').addEventListener('click',()=>menu(false));
  canvas.addEventListener('pointerdown',()=>menu(false));
  $('bgear').addEventListener('click',()=>menu(false));
  return {get held(){return held;},get hd(){return hd;},sync,quality,freeze,release,close,hotkey,startDemo,restart};
}
