// 使用遊戲內的同一份 three 和滑手程式，不啟動瀏覽器。
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
global.window=global;
for(const f of ['three-r170','booca-data','motion','rider'])vm.runInThisContext(fs.readFileSync(__dirname+'/畫面/'+f+'.js','utf8'),{filename:f});
Object.assign(global,{rider:new THREE.Group(),V3:(...v)=>new THREE.Vector3(...v),SKI:false,goofy:false,R:{mode:'ride',air:false,sw:false,charge:0},clamp:THREE.MathUtils.clamp,lerp:THREE.MathUtils.lerp,sstep:(a,b,x)=>THREE.MathUtils.smoothstep(x,a,b)});
const p=alpineRider(),seen=new Set(),j=p.joints;
const dist=(i,k)=>j[i].distanceTo(j[k]);
let count=0,error=0,min=9,worst=0;
const traces={};let gap=0;
for(const ski of [false,true])for(const gf of [false,true])for(const sw of [false,true]){
  if(ski&&(gf||sw))continue;
  SKI=ski;goofy=gf;R.sw=sw;
  p.reset();let last;
  for(let k=0;k<15;k++)for(let i=0;i<60;i++){
    const t=i/59;
    R.charge=k===7?t:0;R.air=k===8||k===9||k===13||k===14;R.yawTot=k===13?6.28*t:0;R.pitchTot=k===14?6.28*t:0;R.mode=k===11?'crash':'ride';
    const tilt=k===1?.85*Math.sin(Math.PI*t):k===2?-.85*Math.sin(Math.PI*t):k===3?.82*Math.sin(3*Math.PI*t):0;
    const args=[tilt,k===4?.82:.18+.35*Math.abs(tilt)+.5*R.charge,R.air?.8:.08,k===9?Math.sin(t*Math.PI):0,0,k===5?1:0,k===6?1:0,k===12?Math.sin(t*7):0,0,k===12?1:0];
    p.update(1/60,...args);
    assert.equal(p.deck.visible,!ski);
    assert.equal(p.skis.visible,ski);
    assert.equal(p.poles,ski);
    const fig=p.root.getObjectByName('手套0').parent;
    assert.equal(fig.scale.x,gf?-1:1);
    assert.equal(fig.rotation.y,sw?Math.PI:0);
    const {source,action,reach,lock,knees}=p.notes;
    p.root.updateMatrixWorld(true);
    for(let side=0;side<2;side++){
      const boot=p.root.getObjectByName((ski?'雙板雪鞋':'單板雪鞋')+side);
      const ankle=boot.localToWorld(ski?V3(0,.209,.013):V3(-.037,.163,0));
      const joint=j[8+side*6].clone().applyMatrix4(boot.parent.matrixWorld);
      assert(ankle.distanceTo(joint)<1e-6);
    }
    seen.add(source);count++;error=Math.max(error,reach,lock);
    assert(j.every(v=>Number.isFinite(v.x+v.y+v.z)));
    assert(reach<1e-6&&lock<1e-6,JSON.stringify({k,i,reach,lock}));
    for(const base of [6,12]){
      assert(Math.abs(dist(base,base+1)-.966*ClubMotion.lengths.thigh)<1e-6);
      assert(Math.abs(dist(base+1,base+2)-.966*ClubMotion.lengths.shin)<1e-6);
      assert(Math.abs(dist(base+3,base+4)-.966*ClubMotion.lengths.upper)<1e-6);
      assert(Math.abs(dist(base+4,base+5)-.966*ClubMotion.lengths.fore)<1e-6);
    }
    if(!R.air&&R.mode==='ride')min=Math.min(min,...j.map(v=>v.y));
    if(last)worst=Math.max(worst,...last.map((v,i)=>v.distanceTo(j[i])));
    last=j.map(v=>v.clone());
    if(k===9&&i>=28&&i<=32)gap=Math.max(gap,p.notes.contact??Infinity);
    if(i===30&&!sw&&!gf)traces[(ski?'ski':'sb')+k]=[action,source,...knees,...j[4].toArray().map(x=>+x.toFixed(2))];
    if(i===30){p.skeleton(true);p.update(0,...args);assert(j.every((v,i)=>v.equals(last[i])));p.skeleton(false);}
  }
}
console.log({count,error,min,worst,gap,seen:[...seen]});console.log(traces);
assert.deepEqual([...seen].sort(),Object.keys(ClubMotion.tracks).sort());assert(min>0);assert(gap<.01);

// 在不同畫格率跟轉體進度抓板。檢查實際手套上抓點到板刃的距離。
R.mode='ride';goofy=R.sw=false;
for(let ski of [false,true]){
 SKI=ski;let mx=0,ang=0,at='',count=0,gaps=0;
 for(let hz of [30,60,90])for(let late of [0,.25,.5])for(let k of [0,1,2]){
   const dt=1/hz;p.reset();
   for(let i=0;i<2*hz;i++){
     let elapsed=i*dt-.35;
     R.air=elapsed>0&&elapsed<1.3;R.yawTot=k===1?6*elapsed:0;R.pitchTot=k===2?5*elapsed:0;
     const grip=R.air&&elapsed>late?1-Math.exp(-12*(elapsed-late)):0;
     p.update(dt,0,.18+.77*grip,R.air?.8:0,grip,0,0,0,0,0);
     if(grip>=.99){count++;
       p.root.updateMatrixWorld(true);
       const glove=p.root.getObjectByName(ski?'手套1':'手套0');
       const tip=glove.localToWorld(V3(0,-.064,0));
       const rail=(ski?p.root.getObjectByName('雙板雪鞋1'):p.deck).localToWorld(ski?V3(.046,.009,-.197):V3(-.133,.018,-.112));
       assert(tip.distanceTo(rail)<.01);mx=Math.max(mx,p.notes.contact);if(p.notes.contact>.01)gaps++;}
     if(Math.max(...p.notes.knees)>ang){ang=Math.max(...p.notes.knees);at=[hz,k,late,elapsed];}
     if(p.notes.reach>1e-5)throw Error('length');
   }
 }
 assert(ang<=144&&gaps===0&&count>0);console.log(ski,{mx,ang,at,count,gaps});
}
