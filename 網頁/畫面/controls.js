// 室內外共用控制列。切換外觀不動相機、時間或板子。
function makeControls({machine=false,tour=null}={}){
  let hd=clubHD,held=false,last='';
  let showBones=false;
  const monitor=poseMonitor();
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
  const credit=document.createElement('p');
  credit.className='dataCredit';
  credit.innerHTML='<b>G　骨架</b>　膝蓋伸直為 0°。角度來自遊戲模型。<br>動作及骨架取自 <a href="https://github.com/marcohildebrandmh-ops/booca-all-sports/tree/e373472cfe7cc2fc778bafc977fcfb6d501e31ff" target="_blank" rel="noopener noreferrer">Booca All Sports</a> © 2026 Booca, Inc. · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>，經取樣、縮放、混合與關節調整。';
  tip.parentNode.after(credit);
  const active=()=>auto.on||!!tour?.active;
  function sync(){
    monitor(hd&&showBones);
    const demo=active(),tag=[hd,held,showBones,SKI,demo,look,!!tour?.active].join();
    if(tour?.active)track.style.width=(tour.progress*100)+'%';
    if(tag===last)return;
    last=tag;
    $('rig').setAttribute('aria-pressed',hd&&showBones);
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
  function toggleRig(){showBones=!(showBones&&hd);quality(true);}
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
    person.reset();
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
    person.reset();
    if(held)freeze(false);
    if(machine)start();
    else if(tour?.active)tour.restart();
    else doReset();
    sync();
  }
  function hotkey(code){
    if(code==='KeyG'){toggleRig();return true;}
    if(code==='KeyV'){quality(!hd);return true;}
    if(code==='KeyK'){freeze(!held);return true;}
    if(code==='KeyJ'){restart();return true;}
    if(code==='Escape'){if(held)freeze(false);menu(false);return true;}
    if(['KeyA','KeyD','KeyS','KeyW','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'].includes(code))release();
    return false;
  }
  function close(){menu(false);if(held)freeze(false);}
  for(const [id,cb] of Object.entries({rig:toggleRig,alps:()=>quality(true),legacy:()=>quality(false),hold:()=>freeze(!held),again:restart,
      manual,demoGo:startDemo,tools:()=>menu(!$('bar').classList.contains('open'))})){
    $(id).onclick=()=>{if(id!=='tools')menu(false);cb();canvas.focus({preventScroll:true});};
  }
  $('bar').addEventListener('click',()=>menu(false));
  canvas.addEventListener('pointerdown',()=>menu(false));
  $('bgear').addEventListener('click',()=>menu(false));
  return {get held(){return held;},get hd(){return hd;},sync,quality,freeze,release,close,hotkey,startDemo,restart};
}

// 將即時三維骨架從側前方投影至放大視窗。所有位置均來自骨長與固定器約束後的姿勢。
function poseMonitor(){
  const card=$('formView'),cv=$('jointView'),ctx=cv.getContext('2d');
  const left=$('kneeA'),right=$('kneeB'),label=$('movement'),b=$('rig');
  const j=person.joints,points=j.map(()=>[0,0]);
  let clock=-100,shown=false;
  function draw(visible){
    const on=visible&&!look&&rider.visible;
    if(shown!==on){
      shown=on;clock=-100;person.skeleton(on);card.hidden=!on;
      stage.classList.toggle('showRig',on);
    }
    if(!on)return;
    const now=performance.now();
    if(now-clock<48)return;
    clock=now;
    const {action,knees}=person.notes;
    label.textContent=action;
    left.textContent=(SKI?'左膝':goofy?'右膝':'左膝')+' '+knees[0]+'°';
    right.textContent=(SKI?'右膝':goofy?'左膝':'右膝')+' '+knees[1]+'°';
    if(!cv.offsetWidth)return;
    const angle=SKI?1.06:.58,cs=Math.cos(angle),sn=Math.sin(angle);
    for(let i=0;i<j.length;i++){
      const p=j[i];points[i][0]=80+(p.x*cs+p.z*sn)*72;points[i][1]=141-p.y*72;
    }
    ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,160,147);
    ctx.lineCap='round';ctx.lineJoin='round';
    ctx.lineWidth=.6;ctx.strokeStyle='#9cc5ee38';
    for(let y=15;y<=141;y+=18){ctx.beginPath();ctx.moveTo(10,y);ctx.lineTo(150,y);ctx.stroke();}
    const tint=k=>k<6?'#fffce2':k<12?'#52efda':'#ffbe61';
    for(const [i,k] of person.pairs){
      ctx.beginPath();ctx.moveTo(...points[i]);ctx.lineTo(...points[k]);
      ctx.strokeStyle=tint(k);ctx.lineWidth=k<6?3.5:2.45;ctx.stroke();
    }
    for(let i=0;i<j.length;i++){
      ctx.beginPath();ctx.arc(...points[i],i===5?6:i===7||i===13?3.8:2.3,0,2*Math.PI);
      ctx.fillStyle=i===5?'#fffce2':'#102b43';ctx.fill();ctx.strokeStyle=tint(i);ctx.lineWidth=1.55;ctx.stroke();
    }
  }
  return draw;
}
