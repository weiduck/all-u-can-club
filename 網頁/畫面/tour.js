// 測試和實際遊玩使用同一套滑行物理。里程沿滑道中心線投影，玩家可隨時接手。
function makeTour(){
  const runs={
    zao:['ザンゲ坂コース',15,48,4.9,.108,0,16.1],
    mazawa:['上級コース',4,45,3.65,.124,-1.3,14.2],
    hehuan:['主滑雪道',10,32,3.45,.121,-2.5,15]
  };
  if(!runs[cur])return null;
  const [name,first,finish,wave,freq,bias,cap]=runs[cur],ci=courses.findIndex(c=>c.name===name&&!c.sub),c=courses[ci];
  if(!c||c.n<=finish)return null;
  let demo=false,lastRun=null,loops=0,segment,passes,meters,oldSign;
  function stop(){
    demo=false;
    IN.steer=0;IN.tuck=IN.brake=IN.jump=IN.face=false;
  }
  function restart(){
    if(sel>=0)select(sel);
    for(const k in keys)keys[k]=false;
    touch.id=-1;touch.steer=0;touch.tuck=touch.brake=tJump=tBrake=false;
    Object.assign(IN,{steer:0,jump:false,grab:false,tuck:false,brake:false,face:false});
    let h=Math.atan2(c.x[first+2]-c.x[first],c.z[first]-c.z[first+2]);
    spawnAt(c.x[first],c.z[first],h);
    V.copy(F).multiplyScalar(11.8);R.airT=0;R.onSnow=true;R.slip=R.hgt=0;R.surf=surfAt(P.x,P.z);
    ST.crashes=ST.score=0;$('score').style.display='none';
    leanVis=skidVis=grabVis=armVis=faceVis=pivotVis=plowVis=pushVis=0;crouchVis=.24;
    $('toast').style.opacity=0;toastT=0;
    segment=first;meters=c.cum[first];oldSign=passes=0;
    demo=true;started=true;camMode=0;fov=56;setLook(false);
  }
  function complete(){
    lastRun={finished:meters>=c.cum[finish],crashes:ST.crashes,turns:passes,t:ST.t,dist:ST.dist};
    loops++;restart();
  }
  function steer(dt){
    if(!demo)return;
    if(R.mode!=='ride'||R.stuck>2||ST.t>42){complete();return;}
    let best=1e10,here=meters;
    for(let j=Math.max(first,segment-1);j<=Math.min(finish,segment+3);j++){
      const ax=c.x[j],az=c.z[j],dx=c.x[j+1]-ax,dz=c.z[j+1]-az;
      const u=clamp(((P.x-ax)*dx+(P.z-az)*dz)/(dx*dx+dz*dz||1),0,1);
      const d=(ax+u*dx-P.x)**2+(az+u*dz-P.z)**2;
      if(d<best){best=d;here=lerp(c.cum[j],c.cum[j+1],u);}
    }
    meters=Math.max(meters,here);
    if(meters>=c.cum[finish]){complete();return;}
    while(segment<finish&&c.cum[segment+1]<meters)segment++;
    const speed=V.length();
    R.stuck=speed<1?R.stuck+dt:0;
    const target=meters+clamp(speed*.74,8,13);
    let k=segment;while(k<c.n-2&&c.cum[k+1]<target)k++;
    const d=c.cum[k+1]-c.cum[k]||1,f=clamp((target-c.cum[k])/d,0,1);
    // 遊戲跳台在約第 36 個節點，提早沿外側通過。
    const avoid=cur==='zao'?sstep(c.cum[30],c.cum[35],target)*(1-sstep(c.cum[38],c.cum[42],target)):0;
    const side=lerp(wave*Math.sin((target-c.cum[first])*freq)+bias,-8.6,avoid);
    const x=lerp(c.x[k],c.x[k+1],f)-(c.z[k+1]-c.z[k])*side/d;
    const z=lerp(c.z[k],c.z[k+1],f)+(c.x[k+1]-c.x[k])*side/d;
    const error=wrapPi(Math.atan2(x-P.x,P.z-z)-R.heading);
    IN.steer=R.air?0:clamp(error*3.28,-.88,.88);
    IN.brake=!R.air&&speed>cap;IN.tuck=!R.air&&speed<10.5;
    if(Math.abs(R.steer)>.24&&Math.sign(R.steer)!==oldSign){oldSign=Math.sign(R.steer);passes++;}
  }
  return {restart,stop,steer,get active(){return demo;},get lastRun(){return lastRun;},
    get loops(){return loops;},get progress(){return clamp((meters-c.cum[first])/(c.cum[finish]-c.cum[first]),0,1);}};
}
