// ================= 室內滑雪機（第六座）=================
// 網頁/打包.py 把這個檔貼進 頁面.html 的 /*__滑雪機__*/。用同一個 #stage、同一套按鍵。
// /*＋滑雪者＋*/ /*＋板子＋*/ /*＋體感＋*/ 三段是打包時從 頁面.html 原樣抄過來的：人、換板手感、體感永遠跟其他雪場一樣。
async function machine(D,SIG){
const on=(t,f,o)=>addEventListener(t,f,Object.assign({signal:SIG},o||{}));
const prog=(p,t)=>{$('loadb').style.width=p+'%';if(t)$('loadt').textContent=t;return new Promise(r=>setTimeout(r,0));};
await prog(8,'正在組裝滑雪機…');
let THREE,GLTFLoader,Reflector;
THREE=window.THREE;
if(!THREE||!window.AUC3D){fail('3D 引擎未載入，請重新開啟完整的遊戲檔案。');return;}
({GLTFLoader,Reflector}=window.AUC3D);
if(SIG.aborted)return;
const CFG=D.cfg,TEX=D.tex,I=D.info||{},KN=CFG['查到'],TG=CFG['推定'],AS=CFG['假設'],T_=CFG['台灣'];
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,sstep=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);},V3=(x,y,z)=>new THREE.Vector3(x,y,z),wrapPi=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a;};
const G=9.81,RAD=Math.PI/180,HY=KN['前平台'][2],LS=KN['總長']-KN['前平台'][1],RR=AS['滾筒半徑'],SB=TG['下滾筒到鉸鏈'],TOP=SB+KN['可滑長'],HB=KN['可滑寬']/2,SEN=AS['感測器'],LOOP=2*KN['可滑長']+2*Math.PI*RR,BARS=.95;
// ---- 版面：沿用雪場的，只加遙控器、改幾個字 ----
stage.classList.add('mc');
{const d=document.createElement('div');d.id='rc';d.innerHTML='<div class="g"><button id="a0" aria-label="坡度減">−<small>1</small></button><div>坡度<b id="av"></b></div><button id="a1" aria-label="坡度加">＋<small>2</small></button></div><div class="g"><button id="v0" aria-label="雪毯減速">−<small>3</small></button><div>雪毯<b id="vv"></b></div><button id="v1" aria-label="雪毯加速">＋<small>4</small></button></div><button id="rcgo"></button>';stage.insertBefore(d,$('panel'));
 $('bmap').innerHTML='看整台<kbd>M</kbd>';$('bmap').title='看整台機器和介紹';$('breset').innerHTML='重新開始<kbd>R</kbd>';
 $('labels').innerHTML='<svg id="lsvg"></svg>';$('mini').width=224;$('mini').height=300;$('thint').textContent='左半邊拖曳：轉彎／上推加速／下拉煞車';
 const body=$('helpbody').outerHTML.replace(/蹲低＝加速、往上跳＝跳；[^。]*。/,'蹲低＝加速、往上跳＝跳。沒看到你的時候機器會先停住等。');
 $('help').querySelector('ul').innerHTML='<li><span class="k">E</span>　開機／停機（停著的時候按 <span class="k">空白鍵</span> 也會開機）</li><li><span class="k">A</span><span class="k">D</span> 或 <span class="k">←</span><span class="k">→</span>　轉彎：彎轉得越大，往下越慢</li><li><span class="k">W</span> 或 <span class="k">↑</span>　蹲低加速　<span class="k">S</span> 或 <span class="k">↓</span>　煞車（會被雪毯往上帶）</li><li><span class="k">空白鍵</span>　滑的時候：按住蓄力、放開起跳</li><li><span class="k">1</span><span class="k">2</span> 坡度　<span class="k">3</span><span class="k">4</span> 雪毯速度，滑到一半也能調</li><li>滑過後面的感測器、滑出雪毯、撞到扶桿，機器就停</li><li><span class="k">B</span>　換板：單板 ⇄ 雙板</li>'+body+'<li><span class="k">M</span>　看整台 ⇄ 滑雪　<span class="k">X</span>　看構造（外殼拿掉）</li><li><span class="k">R</span> 重新開始　<span class="k">C</span> 視角　<span class="k">P</span> 自動示範　<span class="k">N</span> 聲音　<span class="k">?</span> 說明<span id="helphome" hidden>　<span class="k">H</span> 回首頁</span></li>';}
// ================= 場景 =================
const canvas=$('c'),renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
let AC=null;
SIG.addEventListener('abort',()=>{try{refl.dispose();}catch(e){}try{renderer.dispose();renderer.forceContextLoss();}catch(e){}try{if(AC){const a=AC;AC=null;a.close().catch(()=>{});}}catch(e){}if(window.__g&&window.__g.renderer===renderer)window.__g=null;});
let PR=Math.min(window.devicePixelRatio||1,2);renderer.setPixelRatio(PR);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();scene.background=new THREE.Color(0xc3d3e4);
const camera=new THREE.PerspectiveCamera(50,1,.08,80);camera.layers.enable(1);   // 圖層 1＝人（第一人稱時主鏡頭不畫，鏡子照樣看得到）
scene.add(new THREE.HemisphereLight(0xf4f8ff,0xb9b2a8,2.0));
const sun=new THREE.DirectionalLight(0xfff4e6,2.1);sun.position.set(-3.5,9,-1.5);sun.target.position.set(0,1.2,3.6);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);Object.assign(sun.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:1,far:18});sun.shadow.bias=-.0006;sun.shadow.normalBias=.02;scene.add(sun,sun.target);
await prog(35);
// 貼圖全部讀完、解開才往下走：不等的話 Safari 會先把雪毯畫成黑的
const TL=new THREE.TextureLoader(),TXS={};
await Promise.all(Object.keys(TEX).map(async n=>{const t=await TL.loadAsync(TEX[n]);if(t.image.decode)await t.image.decode().catch(()=>{});t.colorSpace=THREE.SRGBColorSpace;t.flipY=false;t.anisotropy=8;TXS[n]=t;}));
const bin=Uint8Array.from(atob(D.glb),c=>c.charCodeAt(0)).buffer;
const gltf=await new Promise((ok,no)=>new GLTFLoader().parse(bin,'',ok,no));
if(SIG.aborted)return;
await prog(70);
scene.add(gltf.scene);
const N={};gltf.scene.traverse(o=>{N[o.name]=o;});
const bt=TXS['雪毯.jpg'];bt.wrapS=bt.wrapT=THREE.RepeatWrapping;
const mats={};gltf.scene.traverse(o=>{if(!o.isMesh)return;const s=o.material,n=s.name;
  if(!mats[n]){const m=new THREE.MeshLambertMaterial({color:s.color.clone(),name:n});
    if(n==='雪毯'){m.map=bt;m.color.set(0xffffff);m.side=THREE.DoubleSide;}
    if(n==='壁畫'){m.map=TXS['壁畫.jpg'];m.color.set(0xffffff);}
    if(n==='後牆板'){m.map=TXS['後牆.jpg'];m.color.set(0xffffff);}
    if(n==='圍欄透明板'){m.transparent=true;m.opacity=.2;m.depthWrite=false;}
    if(n==='側裙布')m.side=THREE.DoubleSide;
    if(n==='燈')m.emissive.set(0xfff6e8);if(n==='螢幕')m.emissive.set(0x1c8f86);
    mats[n]=m;}
  o.material=mats[n];const room=/^(floor|wall_|ceiling)/.test(o.name);o.receiveShadow=true;o.castShadow=!room&&!['belt','rail_glass','lamps','mirror','mirror_back'].includes(o.name);});
const tilt=N.tilt;
N.mirror.visible=false;   // 鏡子：真的反射
const refl=new Reflector(new THREE.PlaneGeometry(TG['鏡子'][0],TG['鏡子'][1]),{textureWidth:1024,textureHeight:Math.round(1024*TG['鏡子'][1]/TG['鏡子'][0]*1.4),clipBias:.002,color:0xe4ecf2});
refl.position.set(0,TG['鏡子'][1]/2,-.008);N.mirror_g.add(refl);refl.camera.layers.enable(1);
const skP=N.skirt.geometry.attributes.position,sk0=skP.array.slice();   // 側裙：上緣跟著坡轉
let ang=12,angT=12;
function rot(y,z){const a=ang*RAD;return[HY+y*Math.cos(a)+z*Math.sin(a),-y*Math.sin(a)+z*Math.cos(a)];}
function setAngle(){tilt.rotation.x=-ang*RAD;
  for(let i=0;i<skP.count;i++){const y=sk0[i*3+1];if(y>.01){const r=rot(y-HY,sk0[i*3+2]);skP.array[i*3+1]=r[0];skP.array[i*3+2]=r[1];}}
  skP.needsUpdate=true;N.skirt.geometry.computeVertexNormals();
  const b=AS['油壓缸底座'],t=AS['油壓缸上端'],r=rot(t[1],t[2]),dy=r[0]-b[1],dz=r[1]-b[2],a=Math.atan2(dz,dy);
  for(const s of['L','R']){N['cyl_body_'+s].rotation.set(a,0,0);const q=N['cyl_rod_'+s];q.position.y=r[0];q.position.z=r[1];q.rotation.set(a+Math.PI,0,0);}}
/*＋滑雪者＋*/
const neck=limb(RM.dark,.12,.12);tilt.add(rider);
rider.traverse(o=>{o.layers.set(1);if(o.isMesh)o.castShadow=true;});sun.shadow.camera.layers.enable(1);
// ---- 水花（雪毯是濕的）、板痕（跟著雪毯走）----
const NP=400,pPos=new Float32Array(NP*3).fill(-1e5),pVel=new Float32Array(NP*3),pLife=new Float32Array(NP);let pNext=0;
const pGeo=new THREE.BufferGeometry();pGeo.setAttribute('position',new THREE.BufferAttribute(pPos,3));
{const px=new Uint8Array(32*32*4);for(let y=0;y<32;y++)for(let x=0;x<32;x++){const d=Math.hypot(x-15.5,y-15.5)/15.5,o=(y*32+x)*4;px[o]=px[o+1]=px[o+2]=255;px[o+3]=255*clamp(1.25-d*1.25,0,1);}
 const t=new THREE.DataTexture(px,32,32);t.needsUpdate=true;const p=new THREE.Points(pGeo,new THREE.PointsMaterial({size:.07,map:t,transparent:true,depthWrite:false,opacity:.85}));p.frustumCulled=false;tilt.add(p);}
function emit(x,y,z,vx,vy,vz,l){const i=pNext;pNext=(pNext+1)%NP;pPos.set([x,y,z],i*3);pVel.set([vx,vy,vz],i*3);pLife[i]=l;}
function updParticles(dt){for(let i=0;i<NP;i++){if(pLife[i]<=0)continue;pLife[i]-=dt;if(pLife[i]<=0||pPos[i*3+1]<0){pPos[i*3+1]=-1e5;pLife[i]=0;continue;}pVel[i*3+1]-=8*dt;pPos[i*3]+=pVel[i*3]*dt;pPos[i*3+1]+=pVel[i*3+1]*dt;pPos[i*3+2]+=pVel[i*3+2]*dt;}pGeo.attributes.position.needsUpdate=true;}
const TR=150,trMat=new THREE.MeshBasicMaterial({color:0x7f93b4,transparent:true,opacity:.34,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
function mkTrail(){const pos=new Float32Array(TR*6),geo=new THREE.BufferGeometry(),ix=[];for(let i=0;i<TR-1;i++){const a=i*2;ix.push(a,a+1,a+3,a,a+3,a+2);}
  geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setIndex(ix);const m=new THREE.Mesh(geo,trMat);m.frustumCulled=false;tilt.add(m);
  const pt=[];return{pt,add(x,s,bx,bs,cut){pt.unshift({x,s:s-trav,bx,bs,cut});if(pt.length>TR)pt.pop();},
    draw(){for(let i=0;i<TR;i++){const p=pt[i],o=i*6;let s=p?p.s+trav:0;if(!p||s>TOP-.06||s<0){pos.fill(0,o,o+6);if(i&&pt.length){const q=o-6;pos[o]=pos[o+3]=pos[q];pos[o+1]=pos[o+4]=pos[q+1];pos[o+2]=pos[o+5]=pos[q+2];}continue;}
      const w=p.cut?0:1;pos[o]=p.x-p.bx*w;pos[o+1]=.006;pos[o+2]=s-p.bs*w;pos[o+3]=p.x+p.bx*w;pos[o+4]=.006;pos[o+5]=s+p.bs*w;}geo.attributes.position.needsUpdate=true;}};}
let trav=0;const trA=mkTrail(),trB=mkTrail();let trS=1e9,trX=0,trCut=true;
// ================= 物理：都在坡面上算。x 左右、s 離鉸鏈多遠（往坡上為正）=================
/*＋板子＋*/
let goofy=false,muted=false,xray=false,look=true,helpOpen=false,started=false,paused=true,selP=-1;
const MU=.08,S0=3.6,IN={steer:0,tuck:false,brake:false,jump:false,face:false},auto={on:false,side:1};
const P={x:0,s:S0},U={x:0,s:0};                  // U＝人相對地面的速度
const M={on:false,v:0,set:12/3.6};               // 雪毯：現在的速度、設定的速度（公尺／秒）
const R={heading:0,steer:0,slip:0,rel:0,mode:'stand',crashT:0,sw:false,side:0,onBar:false,wait:false,face:false,air:false,y:0,vy:0,charge:0,jumpWas:false};   // mode：stand 站著等、ride 滑、crash 摔
const ST={t:0,dist:0,turns:0,top:0,best:0};
const V={length:()=>R.rel},lift=null,nearLift=()=>null,tryLift=()=>{};   // 體感那一段會用到的名字（這裡沒有纜車）
let pivotVis=0;
function reset(){P.x=0;P.s=S0;U.x=U.s=0;Object.assign(R,{heading:0,steer:0,slip:0,rel:0,mode:'stand',crashT:0,sw:false,side:0,onBar:false,wait:false,face:false,air:false,y:0,vy:0,charge:0,jumpWas:false});pivotVis=0;trCut=true;}
function start(){reset();if(!M.on)M.v=Math.min(M.v,.3);M.on=true;R.mode='ride';R.wait=true;ST.t=ST.dist=ST.turns=ST.top=0;toast(auto.on?'自動示範：開（再按 P 接手）':'雪毯會先把你往後帶，往下滑！',1800);remote();}
function stop(msg,fell){if(!M.on&&R.mode!=='ride')return;M.on=false;const was=R.mode==='ride';R.air=false;R.y=0;R.charge=0;R.jumpWas=false;
  if(fell){R.mode='crash';R.crashT=0;U.x*=.35;U.s*=.35;burst(26);thump(.9);}else{R.mode='stand';R.face=false;R.heading=0;}
  if(was){const nb=ST.t>ST.best+.05;if(nb)ST.best=ST.t;toast(msg+'\n撐了 '+ST.t.toFixed(1)+' 秒・'+ST.turns+' 個彎・滑了 '+Math.round(ST.dist)+' m'+(nb&&ST.t>5?'\n目前最久':''),5200,true);}remote();}
const spin=()=>look&&xray&&R.mode!=='ride';      // 看構造時沒有人在滑：雪毯空轉給你看
function belt(dt){const goal=M.on||spin()?M.set:0,acc=goal>0?1.3:3.2;M.v+=clamp(goal-M.v,-acc*dt,acc*dt);trav+=M.v*dt;if(ang!==angT)ang+=clamp(angT-ang,-1.5*dt,1.5*dt);}
function step(dt){
  const a=ang*RAD,onB=Math.abs(P.x)<HB&&P.s>SB-RR&&P.s<TOP+RR,vb=onB?M.v:0;
  if(R.mode==='stand'){if(!spin())P.s=Math.min(P.s+vb*dt,SEN-.1);R.rel=0;return;}
  if(R.mode==='crash'){R.crashT+=dt;U.x*=Math.exp(-5*dt);U.s+=(vb-U.s)*(1-Math.exp(-6*dt));P.x=clamp(P.x+U.x*dt,-3.1,3.1);P.s=clamp(P.s+U.s*dt,1.35,LS-.45);R.rel=0;return;}
  let rx=U.x,rs=U.s-vb,sp=Math.hypot(rx,rs);
  if(R.wait){if(Math.abs(IN.steer)>.1||IN.tuck||IN.face||M.v>=M.set*.7)R.wait=false;}
  if(R.wait){U.x=0;U.s=vb*.8;P.s+=U.s*dt;R.rel=vb*.2;ST.t+=dt;if(P.s>SEN)stop('滑過後面的感測器，機器自動停了',true);return;}
  rs-=G*Math.sin(a)*dt;
  if(R.air){R.vy-=G*Math.cos(a)*dt;R.y+=R.vy*dt;if(R.y<=0){R.y=0;R.air=false;burst(10);thump(clamp(-R.vy/6,.2,.8));}}
  else{
    if(IN.face!==R.face){R.face=IN.face;if(IN.face){if(R.sw){R.sw=false;R.heading=wrapPi(R.heading+Math.PI);}}else{pivotVis+=wrapPi(-R.heading);R.heading=0;}}
    if(R.face){R.heading=wrapPi(R.heading+wrapPi(Math.PI/2+((SKI?BD.lead!=='R':goofy)?0:Math.PI)-R.heading)*(1-Math.exp(-9*dt)));   // 體感：板子打橫煞車
      const k=sp>1e-5?Math.max(0,sp-5.5*dt)/sp:0;rx*=k;rs*=k;R.slip=sp;R.steer=0;}
    else{R.steer+=(IN.steer-R.steer)*(1-Math.exp(-K.resp*dt));
      R.heading=wrapPi(R.heading+R.steer*Math.min(K.turnMax,K.turnK/Math.max(sp,3))*(IN.brake?.75:1)*dt);
      let fx=Math.sin(R.heading),fs=-Math.cos(R.heading),sx=Math.cos(R.heading),ss=Math.sin(R.heading),vf=rx*fx+rs*fs,vs=rx*sx+rs*ss;
      if(vf<-1.2){R.heading=wrapPi(R.heading+Math.PI);fx=-fx;fs=-fs;sx=-sx;ss=-ss;vf=-vf;vs=-vs;if(SKI||(BD.ok&&BD.lead)){R.sw=false;pivotVis=vs<0?-Math.PI:Math.PI;}else R.sw=!R.sw;}
      const grip=IN.brake?3.2:K.grip,lim=(IN.brake?10:K.lim)*dt,d=clamp(-vs*(1-Math.exp(-grip*dt)),-lim,lim);
      rx+=sx*d;rs+=ss*d;R.slip=Math.abs(vs);sp=Math.hypot(rx,rs);
      const dec=(onB?MU:.55)*G*Math.cos(a)+(IN.tuck?K.kdT:K.kd)*sp*sp+(IN.brake?4.2:0),k=sp>1e-5?Math.max(0,sp-dec*dt)/sp:0;rx*=k;rs*=k;
      if(IN.tuck&&vf<K.pushV){rx+=fx*K.pushA*dt;rs+=fs*K.pushA*dt;}}
    if(IN.jump){R.charge=Math.min(1,R.charge+dt/.45);R.jumpWas=true;}else if(R.jumpWas){R.jumpWas=false;R.air=true;R.y=.001;R.vy=2+1.4*R.charge;R.charge=0;pop();}}
  U.x=rx;U.s=rs+vb;P.x+=U.x*dt;P.s+=U.s*dt;R.rel=Math.hypot(rx,rs);
  R.onBar=false;const front=BARS+.42;
  if(P.s<front){if(U.s<-3.0){P.s=front;stop('撞到前面的扶桿了！',true);return;}P.s=front;if(U.s<0)U.s=0;U.x*=Math.exp(-6*dt);R.onBar=true;}
  ST.t+=dt;ST.dist+=R.rel*dt;ST.top=Math.max(ST.top,R.rel*3.6);
  const sd=R.face?0:R.heading>.22?1:R.heading<-.22?-1:0;if(sd&&sd!==R.side){if(R.side)ST.turns++;R.side=sd;}
  if(P.s>SEN){stop('滑過後面的感測器，機器自動停了',true);return;}
  if(Math.abs(P.x)>HB+.12)stop('滑出雪毯，機器自動停了',true);
}
// 自動示範：左右連續轉彎；掉太下面就轉大一點，被帶太上面就轉小一點
function autoInput(){IN.jump=IN.face=false;if(R.mode!=='ride'){IN.steer=0;IN.tuck=IN.brake=false;return;}
  const e=(4.3-P.s)-U.s*.55,A=clamp(.62+e*.42,.12,1.25);
  if(P.x*auto.side>1.05-Math.abs(U.x)*.2&&U.x*auto.side>-.2)auto.side=-auto.side;
  IN.steer=clamp(wrapPi(auto.side*A-R.heading)*3.2,-1,1);IN.brake=P.s<2.6&&U.s<-.25;IN.tuck=P.s>5.9&&Math.abs(R.heading)<.6&&U.s>-.3;}
function burst(n){for(let i=0;i<n;i++){const a=Math.random()*6.283,r=.6+Math.random()*1.4;emit(P.x,.08,P.s,Math.cos(a)*r,.8+Math.random()*1.6,Math.sin(a)*r,.3+Math.random()*.4);}}
// ================= 人的動作 =================
let lean=0,cr=.15,skid=0,armV=0,plow=0,push=0,faceV=0,faceSg=-1,animT=0;const _q1=new THREE.Quaternion(),_q2=new THREE.Quaternion(),ZAX=V3(0,0,1);
function setNeck(){const t=LB.torso;_a.set(0,t.scale.y/2-.05,0).applyQuaternion(t.quaternion).add(t.position);setLimb(neck,_a.x,_a.y,_a.z,head.position.x,head.position.y-.04,head.position.z);}
function updateRider(dt){animT+=dt;const sp=R.rel;rider.visible=!spin();
  if(R.mode==='crash'){const k=Math.min(1,R.crashT*3.2);_q2.setFromAxisAngle(YAX,-R.heading+k*.9);_q1.setFromAxisAngle(ZAX,1.38*k*(SKI?-1:1));rider.quaternion.copy(_q2).multiply(_q1);rider.position.set(P.x,.10*k,P.s);SKI?poseSki(.5,.8,0,0,0,0):pose(.55,.8,0);setNeck();return;}
  const ride=R.mode==='ride',fc=ride&&R.face,idle=!ride||R.wait;if(fc)faceSg=SKI?(BD.lead==='R'?-1:1):(goofy?1:-1);
  const tr=R.steer*Math.min(K.turnMax,K.turnK/Math.max(sp,3)),brk=ride&&IN.brake;
  lean+=((!ride||R.air?0:fc?faceSg*(.14+Math.min(.14,sp*.03)):clamp(Math.atan(sp*tr/G)*.9,-.85,.85))-lean)*(1-Math.exp(-9*dt));
  const hock=SKI?sstep(5,8,sp):1,pol=SKI&&ride&&!R.air&&IN.tuck&&sp<K.pushV*.6;
  cr+=(clamp((R.air?.45:pol?.3:ride&&IN.tuck?.7:R.onBar?.1:.2)+R.charge*.5+Math.abs(lean)*.35+(brk||fc?.2:0),0,1)-cr)*(1-Math.exp(-10*dt));
  skid+=((fc?0:idle?(SKI?0:1.2):brk&&sp>.6?(SKI?hock:1.2):0)-skid)*(1-Math.exp(-7*dt));
  plow+=((SKI&&!fc&&(brk||idle)?1-(idle?0:hock):0)-plow)*(1-Math.exp(-8*dt));faceV+=((fc?1:0)-faceV)*(1-Math.exp(-8*dt));
  push+=((pol?1:0)-push)*(1-Math.exp(-8*dt));pivotVis*=Math.exp(-6*dt);armV+=((R.air?.8:R.onBar?.35:Math.min(.5,.12+R.slip*.08))-armV)*(1-Math.exp(-8*dt));
  _q2.setFromAxisAngle(YAX,-R.heading+skid+pivotVis);_q1.setFromAxisAngle(ZAX,-lean);rider.quaternion.copy(_q2).multiply(_q1);
  rider.position.set(P.x,.012+R.y+Math.abs(Math.sin(lean))*.1,P.s);
  if(SKI){bodyG.rotation.y=0;bodyG.scale.x=1;poseSki(cr,armV,0,plow,fc?0:clamp(lean/.6,-1,1),push*Math.sin(animT*7),-faceSg*faceV);}
  else{bodyG.rotation.y=R.sw?Math.PI:0;bodyG.scale.x=goofy?-1:1;pose(cr,armV,0,Math.max(faceV,clamp(skid/1.2,0,1)*(R.sw?0:1)));}
  setNeck();
  if(ride&&sp>1&&!R.air){let n=(R.slip*1.2+Math.abs(tr)*sp*.10+(brk?sp*.5:0))*dt*22;n=Math.min(8,(n|0)+(Math.random()<n%1?1:0));const c=Math.cos(R.heading),s=Math.sin(R.heading),sg=-Math.sign(R.steer)||1;
    for(let i=0;i<n;i++){const r=(Math.random()-.5)*1.1;emit(P.x+s*r+c*sg*.12,.05,P.s-c*r+s*sg*.12,U.x*.3+c*sg*(.6+Math.random()*1.4),.5+Math.random()*1.1,M.v*.6+s*sg*(.6+Math.random()*1.4),.2+Math.random()*.3);}}
  if(spin()||R.air)trCut=true;
  else if(M.v>.05&&Math.hypot(P.x-trX,P.s-trav-trS)>.13){const y=-R.heading+skid,c=Math.cos(y),s=-Math.sin(y),sw=Math.max(Math.abs(Math.sin(skid)),fc?Math.abs(Math.sin(R.heading)):0);   // 板子橫過來時痕跡就是整片板長
    if(SKI){for(const[t,g]of[[trA,-1],[trB,1]]){const o=g*(.125+.11*plow),w=.05+sw*.55;t.add(P.x+c*o*(1-sw),P.s+s*o*(1-sw),lerp(c*w,w,sw),lerp(s*w,0,sw),trCut);}}
    else{const w=.12+sw*.45;trA.add(P.x,P.s,lerp(c*w,w,sw),lerp(s*w,0,sw),trCut);trB.add(P.x,P.s,0,0,true);}
    trX=P.x;trS=P.s-trav;trCut=false;}}
// ================= 鏡頭 =================
let camMode=0,free=false,fov=50,snap=true;const VN=['跟拍視角（鏡子裡看得到自己）','從鏡子那邊看','側面','第一人稱'];
const HOMEV={yaw:2.45,pit:.36,dist:14.5,t:V3(0,1.3,3.2)},XV={yaw:-1.02,pit:.10,dist:13,t:V3(-.2,1.25,3.6)};
const ov={yaw:2.45,pit:.36,dist:14.5,t:V3(0,1.3,3.2)},cP=V3(0,0,0),cL=V3(0,0,0),_a=V3(0,0,0),_b=V3(0,0,0);
const slope=(x,y,s,o)=>{const r=rot(y,s);return o.set(x,r[0],r[1]);};
function setOv(v){ov.yaw=v.yaw;ov.pit=v.pit;ov.dist=v.dist;ov.t.copy(v.t);}
function updateCamera(dt){let tf=58,k;
  if(look||free){tf=48;const f=Math.max(1,1.35/camera.aspect),d=ov.dist*f,c=Math.cos(ov.pit);_a.set(ov.t.x+d*Math.sin(ov.yaw)*c,Math.max(.12,ov.t.y+d*Math.sin(ov.pit)),ov.t.z+d*Math.cos(ov.yaw)*c);_b.copy(ov.t);k=9;}
  else if(camMode===0){tf=57;slope(P.x*.75+(SKI?0:goofy?-.54:.54),1.92,Math.min(P.s+(camera.aspect<.77?3.7:3.13),LS-.15),_a);_a.y=Math.min(_a.y,5.12);slope(P.x*.8,.71,P.s-1.32,_b);k=7;}
  else if(camMode===1){tf=56;_a.set(P.x*.3+.4,2.55,-1.1);slope(P.x*.8,.7,P.s,_b);k=7;}
  else if(camMode===2){tf=60;_a.set(-6.1,2.9,2.6);slope(0,.5,3.9,_b);k=7;}
  else{tf=72;(panel.hd?person.helmet:head).getWorldPosition(_a);_a.y+=.06;const f=clamp(R.heading,-1.1,1.1)*.55;_b.set(_a.x+Math.sin(f)*3,_a.y-.95,_a.z-Math.cos(f)*3);k=30;}
  k=snap?1:1-Math.exp(-k*dt);cP.lerp(_a,k);cL.lerp(_b,k);camera.position.copy(cP);camera.lookAt(cL);
  if(!look&&!free&&camMode===3)camera.layers.disable(1);else camera.layers.enable(1);
  fov=snap?tf:fov+(tf-fov)*(1-Math.exp(-4*dt));if(Math.abs(camera.fov-fov)>.02){camera.fov=fov;camera.updateProjectionMatrix();}snap=false;}
// ================= 構造 =================
const HIDE=['ceiling','skirt','kick','rail_glass','strips','platform','platform_top'],DIA=Math.round(RR*200);
const LAB=[['雪毯','一圈 '+LOOP.toFixed(1)+' m',()=>slope(.4,0,5.6,_a)],['上滾筒','馬達帶的，直徑 '+DIA+' cm*',()=>slope(-2.5,-RR,TOP,_a)],['下滾筒','跟著轉',()=>slope(-2.5,-RR,SB,_a)],['馬達、減速機','位置自己定*',()=>slope(.8,-.4,8.76,_a)],['鏈條','馬達 → 上滾筒*',()=>slope(2.84,-.3,8.4,_a)],['底板','18 mm 夾板',()=>slope(-2.5,-.05,3.4,_a)],['托輪','撐住回程的雪毯*',()=>slope(-2.5,-.45,4.3,_a)],['油壓缸','調坡度*',()=>_a.set(-3,.9,5.5)],['鉸鏈','坡度從這裡轉',()=>_a.set(-3,HY-.09,0)],['扶桿','初學先扶著',()=>slope(1.6,.95,BARS,_a)],['鏡子','看自己的動作',()=>_a.set(1.4,2.2,-1.75)],['感測器','人滑過就停',()=>slope(3.2,.22,SEN,_a)],['急停鈕','4 個',()=>slope(3.15,.69,1.9,_a)],['灑水管','保持濕滑*',()=>slope(1.2,.16,8.62,_a)]].map((l,i)=>{const e=document.createElement('button');e.className='pt';e.textContent=l[0];e.onclick=()=>{pick_(i);canvas.focus({preventScroll:true});};$('labels').appendChild(e);const ns='http://www.w3.org/2000/svg',n=document.createElementNS(ns,'line'),d=document.createElementNS(ns,'circle');n.setAttribute('stroke','#fff');n.setAttribute('stroke-width','1.5');d.setAttribute('r','3.5');d.setAttribute('fill','#ff6a1f');d.setAttribute('stroke','#fff');$('lsvg').append(n,d);return{name:l[0],sub:l[1],at:l[2],e,n,d};});
function setX(v){xray=v;for(const n of HIDE)if(N[n])N[n].visible=!v;const m=mats['雪毯'];m.transparent=v;m.opacity=v?.42:1;m.depthWrite=!v;m.needsUpdate=true;
  $('bstr').classList.toggle('on',v);$('bstr').textContent=v?'裝回外殼 X':'看構造 X';if(!v&&selP>=0)pick_(selP);if(!v&&R.mode!=='ride')M.v=0;if(!v&&angX){if(angT===16)setA(angX-16);angX=0;}for(const l of LAB)l.e.style.visibility='hidden',l.n.style.display=l.d.style.display='none';}
let angX=0;   // 看構造時坡度先升到 16 度（底下才看得清楚），裝回外殼就回到原本的
function toggleX(){const v=!xray;setX(v);if(!look)setLook(true);if(v){setOv(XV);angX=0;if(angT<16&&R.mode!=='ride'){angX=angT;setA(16-angT);}toast('有 * 的是自己定的',1800);}else setOv(HOMEV);}
function pick_(i){selP=selP===i?-1:i;LAB.forEach((l,k)=>l.e.classList.toggle('sel',k===selP));document.querySelectorAll('#panel .row').forEach((e,k)=>e.classList.toggle('sel',k===selP));if(selP>=0&&!xray)toggleX();}
function updLabels(){if(!look||!xray)return;const W=canvas.clientWidth,H=canvas.clientHeight,a=[];
  for(const l of LAB){l.at();_a.project(camera);l.px=(_a.x+1)/2*W;l.py=(1-_a.y)/2*H;l.w=l.e.offsetWidth||80;l.h=l.e.offsetHeight||24;if(_a.z<1&&l.px>4&&l.px<W-4&&l.py>4&&l.py<H-70)a.push(l);else{l.e.style.visibility='hidden';l.n.style.display=l.d.style.display='none';}}
  for(const sd of[0,1]){const g=a.filter(l=>(l.px>W*.5)===!!sd).sort((p,q)=>p.py-q.py);let y=20;const lim=H-76;g.forEach((l,i)=>{let ty=Math.max(y,l.py-l.h/2-(sd?-10:10));ty=Math.max(Math.min(ty,lim-(g.length-i)*(l.h+7)),y);l.tx=sd?Math.min(W-10-l.w,Math.max(l.px+34,W*.62)):Math.max(10,Math.min(l.px-l.w-34,W*.32-l.w*.5));l.ty=ty;y=ty+l.h+7;});}
  for(const l of a){l.e.style.visibility='visible';l.e.style.transform='translate('+l.tx.toFixed(1)+'px,'+l.ty.toFixed(1)+'px)';l.n.style.display=l.d.style.display='';const x=l.px>l.tx+l.w/2?l.tx+l.w:l.tx;l.n.setAttribute('x1',x);l.n.setAttribute('y1',l.ty+l.h/2);l.n.setAttribute('x2',l.px);l.n.setAttribute('y2',l.py);l.d.setAttribute('cx',l.px);l.d.setAttribute('cy',l.py);}}
// ================= 聲音 =================
let wG,wF,cG,hG,hO,master;
function initAudio(){if(AC){if(AC.state==='suspended')AC.resume().catch(()=>{});return;}try{AC=new(window.AudioContext||window.webkitAudioContext)();const n=AC.sampleRate*2,b=AC.createBuffer(1,n,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
  master=AC.createGain();master.gain.value=muted?0:.9;master.connect(AC.destination);const src=()=>{const s=AC.createBufferSource();s.buffer=b;s.loop=true;s.start();return s;};
  wF=AC.createBiquadFilter();wF.type='lowpass';wF.frequency.value=300;wG=AC.createGain();wG.gain.value=0;src().connect(wF);wF.connect(wG);wG.connect(master);
  const cf=AC.createBiquadFilter();cf.type='bandpass';cf.frequency.value=2300;cf.Q.value=.7;cG=AC.createGain();cG.gain.value=0;src().connect(cf);cf.connect(cG);cG.connect(master);
  hO=AC.createOscillator();hO.type='sawtooth';hO.frequency.value=40;const hf=AC.createBiquadFilter();hf.type='lowpass';hf.frequency.value=170;hG=AC.createGain();hG.gain.value=0;hO.connect(hf);hf.connect(hG);hG.connect(master);hO.start();}catch(e){AC=null;}}
function tone(f0,f1,d,g0,ty){if(!AC)return;try{const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;o.type=ty;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+d*.7);g.gain.setValueAtTime(g0,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(master);o.start(t);o.stop(t+d+.01);}catch(e){}}
const thump=a=>tone(95,38,.25,.5*a,'sine'),pop=()=>tone(180,420,.12,.12,'triangle');
function updAudio(){if(!AC)return;const t=AC.currentTime,v=paused&&!spin()?0:M.v,r=R.mode==='ride'&&!paused&&!R.air;wG.gain.setTargetAtTime(Math.min(.3,v*.03),t,.12);wF.frequency.setTargetAtTime(240+v*70,t,.15);hG.gain.setTargetAtTime(v>.05?.05+Math.min(.05,v*.006):0,t,.1);hO.frequency.setTargetAtTime(34+v*9,t,.1);
  cG.gain.setTargetAtTime(r?clamp(R.slip*.05+Math.abs(R.steer)*R.rel*.008+(IN.brake?R.rel*.03:0)+R.rel*.004,0,.3):0,t,.06);}
// ================= 兩個狀態：看整台（look）和滑雪，跟雪場的「地圖 ⇄ 滑雪」同一套 =================
let toastT=0;function toast(s,d,card){const e=$('toast');e.textContent=s;e.classList.toggle('res',!!card);e.style.opacity=1;toastT=performance.now()+(d||1500);}
function syncPause(){paused=look||helpOpen||!!panel?.held;}
function setLook(v){if(v)panel?.close();look=v;stage.classList.toggle('look',v);free=false;syncPause();ptr.clear();clearKeys();if(v){setOv(xray?XV:HOMEV);$('toast').style.opacity=0;}else{if(xray)setX(false);snap=true;}$('go').textContent=goText();resize();canvas.focus({preventScroll:true});}
const goText=()=>R.mode==='ride'?'繼續滑':'開始滑';
function ride(){initAudio();const res=R.mode==='ride';started=true;setLook(false);if(!res)start();}
function toggleRun(){initAudio();if(M.on)stop('停機',false);else start();}
function remote(){$('av').innerHTML=angT+'<i>度</i>';$('vv').innerHTML=Math.round(M.set*3.6)+'<i>km/h</i>';const g=$('rcgo');g.innerHTML=(M.on?'停機':'開機')+'<small>E</small>';g.classList.toggle('stop',M.on);}
function setA(d){angT=clamp(Math.round(angT)+d,T_['坡度'][0],T_['坡度'][1]);remote();}
function setV(d){M.set=clamp(Math.round(M.set*3.6)+d,1,T_['時速'][1])/3.6;remote();}
function setGear(g,init){g=g==='ski'?'ski':'board';const ch=g!==gear;gear=g;K=GEAR[g];SKI=g==='ski';boardG.visible=!SKI;skiG.visible=poleL.visible=poleR.visible=SKI;LB.torso.userData.w=SKI?.42:.25;LB.torso.userData.d=SKI?.25:.42;if(SKI)R.sw=false;trCut=true;pivotVis=0;$('gearl').textContent=SKI?'換單板':'換雙板';$('bgear').title='現在是'+K.zh;
  if(ch&&!init){try{localStorage.setItem('ski-gear',g);}catch(e){}toast('換成'+K.zh,1100);}}
const toggleGear=()=>setGear(SKI?'board':'ski');
function toggleAuto(){auto.on=!auto.on;$('bauto').classList.toggle('on',auto.on);initAudio();if(auto.on){if(R.mode!=='ride')start();else toast('自動示範：開（再按 P 接手）',1500);}else{IN.steer=0;IN.tuck=IN.brake=false;toast('換你滑',1200);}}
function showHelp(v){helpOpen=v;$('help').style.display=v?'flex':'none';syncPause();if(v)$('helpx').focus();else canvas.focus();}
function toggleSound(){muted=!muted;if(master)master.gain.value=muted?0:.9;$('bsnd').classList.toggle('on',muted);toast(muted?'靜音':'聲音開',900);}
function nextCam(){if(free)free=false;else camMode=(camMode+1)%4;toast(VN[camMode],1000);snap=true;}
// 右欄：跟其他雪場同一個順序（名稱、開始滑、數字、介紹、清單、出處）
{const h=[],ul=a=>'<ul>'+a.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul>';
 h.push('<h1>'+esc(I['標題']||D.name)+'</h1><div class="og">'+esc([I['原名'],I['地點']].filter(Boolean).join('　'))+'</div><p class="tg">'+esc(I['標語']||'')+'</p>');
 h.push('<div id="act"><button class="go" id="go"></button><button class="alt" id="bstr"></button></div>');
 h.push('<p class="hint">看整台：拖曳轉視角・滾輪縮放<br>滑雪：<kbd>←</kbd><kbd>→</kbd> 轉彎　<kbd>↑</kbd> 加速　<kbd>↓</kbd> 煞車　<kbd>空白鍵</kbd> 跳　<kbd>E</kbd> 開機／停機<br><kbd>1</kbd><kbd>2</kbd> 坡度　<kbd>3</kbd><kbd>4</kbd> 雪毯速度　<kbd>M</kbd> 看整台 ⇄ 滑雪　<kbd>B</kbd> 換板　<kbd>?</kbd> 全部按鍵</p>');
 h.push('<div id="chips">'+(I['重點數字']||[]).map(s=>'<div><b>'+esc(s['值'])+'<i>'+esc(s['單位']||'')+'</i></b><span>'+esc(s['名'])+(s['出處']?'・'+esc(s['出處']):'')+'</span></div>').join('')+'</div>');
 h.push('<details><summary>介紹</summary>'+(I['簡介']||[]).map(s=>'<p>'+esc(s)+'</p>').join('')+'</details>');
 h.push('<h2>構造　'+LAB.length+' 個</h2><p class="fine">點一個：外殼拿掉，標出它在哪。有 * 的是自己定的。</p>'+LAB.map(l=>'<button class="row"><i style="background:#ff6a1f"></i>'+esc(l.name)+'<span>'+esc(l.sub)+'</span></button>').join(''));
 h.push('<details><summary>資料出處和假設</summary><h3>出處</h3>'+ul(I['出處']||[])+'<h3>假設和對不上的地方</h3>'+ul(I['假設']||[])+'</details><p class="fine" style="margin-top:14px">'+esc(I['聲明']||'')+'</p>');
 $('panel').innerHTML=h.join('');[...document.querySelectorAll('#panel .row')].forEach((e,i)=>e.onclick=()=>{pick_(i);canvas.focus({preventScroll:true});});
 $('go').onclick=ride;$('bstr').onclick=()=>{toggleX();};}
const clk=(id,f)=>{$(id).onclick=()=>{f();if(!SIG.aborted&&!helpOpen)canvas.focus({preventScroll:true});};};
clk('a0',()=>setA(-1));clk('a1',()=>setA(1));clk('v0',()=>setV(-1));clk('v1',()=>setV(1));clk('rcgo',toggleRun);clk('bgear',toggleGear);clk('bcam',nextCam);clk('breset',()=>start());clk('bmap',()=>setLook(true));clk('bauto',toggleAuto);clk('bsnd',toggleSound);clk('bbody',()=>toggleBody());clk('bhelp',()=>showHelp(true));$('helpx').onclick=()=>showHelp(false);
if(!ONE)$('helphome').hidden=false;$('bhome').hidden=ONE;$('bhome').onclick=leave;
// ================= 輸入（按鍵跟其他雪場一樣；E＝開機／停機）=================
const keys={},touch={id:-1,x0:0,y0:0,steer:0,tuck:false,brake:false},ptr=new Map();let tJump=false,tBrake=false,isTouch=false,pd=0;
function clearKeys(){for(const k in keys)keys[k]=false;touch.id=-1;touch.steer=0;touch.tuck=touch.brake=tJump=tBrake=false;}
on('keydown',e=>{const ae=document.activeElement,B=ae&&/^(BUTTON|SUMMARY|A)$/.test(ae.tagName);
  if(!look&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  const HK=e.code==='Slash'||e.key==='?';
  if(helpOpen){if(!e.repeat&&(HK||e.code==='Escape'))showHelp(false);return;}
  switch(e.code){case'Digit1':setA(-1);return;case'Digit2':setA(1);return;case'Digit3':setV(-1);return;case'Digit4':setV(1);return;}
  if(e.repeat)return;if(HK){showHelp(true);return;}
  if(look){switch(e.code){case'Enter':case'Space':if(!B){e.preventDefault();ride();}break;case'KeyE':case'KeyM':ride();break;case'Escape':if(xray)toggleX();else if(started)ride();break;case'KeyX':toggleX();break;case'KeyB':toggleGear();break;case'KeyH':if(!ONE)leave();break;}return;}
  if(e.code==='Space'&&!M.on){start();initAudio();return;}
  if(panel?.hotkey(e.code)){e.preventDefault();return;}
  keys[e.code]=true;
  switch(e.code){case'KeyM':setLook(true);break;case'KeyH':if(!ONE)leave();break;case'KeyR':start();break;case'KeyE':toggleRun();break;case'KeyC':nextCam();break;case'KeyX':toggleX();break;case'KeyP':toggleAuto();break;case'KeyN':toggleSound();break;case'KeyB':toggleGear();break;case'KeyT':if(bodyCan())toggleBody();break;}});
on('keyup',e=>{keys[e.code]=false;});on('blur',()=>{ptr.clear();clearKeys();});
canvas.addEventListener('pointerdown',e=>{canvas.focus({preventScroll:true});if(e.pointerType==='touch'&&!look){panel?.release();if(!isTouch){isTouch=true;$('touch').style.display='block';}
    if(touch.id<0&&R.mode==='ride'&&e.clientX<innerWidth*.6){touch.id=e.pointerId;touch.x0=e.clientX;touch.y0=e.clientY;return;}}
  ptr.set(e.pointerId,{x:e.clientX,y:e.clientY});pd=0;try{canvas.setPointerCapture(e.pointerId);}catch(_){}});
on('pointermove',e=>{if(e.pointerId===touch.id){touch.steer=clamp((e.clientX-touch.x0)/55,-1,1);const dy=e.clientY-touch.y0;touch.tuck=dy<-28;touch.brake=dy>28;return;}
  const p=ptr.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
  if(ptr.size===2){const a=[...ptr.values()],d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);if(pd&&d)ov.dist=clamp(ov.dist*pd/d,3,22);pd=d;return;}
  if(!look&&!free){if(Math.abs(dx)+Math.abs(dy)<2)return;_a.copy(camera.position).sub(ov.t.copy(HOMEV.t));ov.dist=clamp(_a.length()/Math.max(1,1.35/camera.aspect),3,22);ov.yaw=Math.atan2(_a.x,_a.z);ov.pit=Math.asin(clamp(_a.y/_a.length(),-1,1));free=true;}
  ov.yaw-=dx*.006;ov.pit=clamp(ov.pit+dy*.005,-.12,1.45);});
const tEnd=e=>{ptr.delete(e.pointerId);pd=0;if(e.pointerId===touch.id){touch.id=-1;touch.steer=0;touch.tuck=touch.brake=false;}};on('pointerup',tEnd);on('pointercancel',tEnd);
canvas.addEventListener('wheel',e=>{if(!look&&!free)return;e.preventDefault();ov.dist=clamp(ov.dist*Math.exp(clamp(e.deltaY,-240,240)*.0015),3,22);},{passive:false});
const hold=(el,set)=>{el.addEventListener('pointerdown',e=>{e.preventDefault();set(true);});['pointerup','pointercancel','pointerleave'].forEach(n=>el.addEventListener(n,()=>set(false)));};hold($('tj'),v=>tJump=v);hold($('tb'),v=>tBrake=v);
on('pointerdown',()=>{if(AC&&AC.state==='suspended')AC.resume().catch(()=>{});});
function readInput(){IN.face=false;if(auto.on){autoInput();return;}
  const b=BD.ok&&!R.air?BD:null;
  IN.steer=clamp((keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+touch.steer+(b?b.steer:0),-1,1);
  IN.tuck=!!(keys.KeyW||keys.ArrowUp||touch.tuck||(b&&b.tuck));IN.brake=!!(keys.KeyS||keys.ArrowDown||touch.brake||tBrake);IN.jump=!!(keys.Space||tJump||(b&&performance.now()<b.jumpT));
  IN.face=BD.ok&&(SKI?!BD.front:BD.front);if(IN.face)IN.steer=0;}
const bodyWait=()=>(BD.on||BD.busy)&&!BD.ok&&!auto.on;   // 體感開著但還沒看到人：整台先停住等，不然人會被帶到後面去
/*＋體感＋*/
$('bbody').hidden=$('helpbody').hidden=!bodyCan();
// ================= 畫面 =================
const pg=$('mini').getContext('2d');   // 右上角：從正上方看，人在雪毯的哪裡
function drawPos(){const W=224,H=300,sc=H/LS,x=v=>W/2+v*sc*.94,y=s=>H-s*sc;pg.fillStyle='#22407f';pg.fillRect(0,0,W,H);pg.fillStyle='#f3f6fa';pg.fillRect(x(-HB),y(TOP),x(HB)-x(-HB),y(SB)-y(TOP));
  pg.fillStyle='rgba(255,75,58,.28)';pg.fillRect(x(-HB),y(TOP),x(HB)-x(-HB),y(SEN)-y(TOP)+14);pg.strokeStyle='#ff4b3a';pg.lineWidth=4;pg.setLineDash([10,8]);pg.beginPath();pg.moveTo(x(-HB),y(SEN));pg.lineTo(x(HB),y(SEN));pg.stroke();pg.setLineDash([]);
  pg.strokeStyle='#c9d4e2';pg.lineWidth=3;const d=LOOP/4*sc,o=((trav+LOOP/8)*sc)%d;for(let q=y(SB)-o;q>y(TOP);q-=d){pg.beginPath();pg.moveTo(x(-HB),q);pg.lineTo(x(HB),q);pg.stroke();}
  pg.strokeStyle='#f5b91a';pg.lineWidth=7;pg.beginPath();pg.moveTo(x(-HB),y(BARS));pg.lineTo(x(HB),y(BARS));pg.stroke();
  pg.fillStyle='#fff';pg.font='600 19px -apple-system,"PingFang TC",sans-serif';pg.textAlign='center';pg.fillText('感測器',W/2,y(TOP)-10);pg.fillText('扶桿',W/2,H-4);
  pg.save();pg.translate(x(P.x),y(P.s));pg.rotate(Math.PI-R.heading);pg.fillStyle='#ff5a1f';pg.strokeStyle='#fff';pg.lineWidth=3;pg.beginPath();pg.moveTo(0,-17);pg.lineTo(11,12);pg.lineTo(0,6);pg.lineTo(-11,12);pg.closePath();pg.fill();pg.stroke();pg.restore();}
let hT=0;function hud(now){if(toastT&&now>toastT){$('toast').style.opacity=0;toastT=0;}const ce=$('charge');if(R.charge>.02&&R.mode==='ride'){ce.style.display='block';ce.firstChild.style.width=(R.charge*100)+'%';}else ce.style.display='none';if(now-hT<80)return;hT=now;
  $('spd').textContent=Math.round(R.rel*3.6);$('cdot').style.background=M.on?'#2ecc71':M.v>.05?'#ff4b3a':'#7d8aa0';
  $('cname').textContent=M.on?'雪毯 '+(M.v*3.6).toFixed(1)+' km/h・'+ang.toFixed(1)+' 度':M.v>.05?'停機減速中':'停機中・'+ang.toFixed(1)+' 度';
  $('stats').innerHTML='<em>撐了</em>'+ST.t.toFixed(1)+' 秒<br><em>彎</em>'+ST.turns+'　<em>滑了</em>'+Math.round(ST.dist)+' m'+(ST.best>0?'<br><em>最久</em>'+ST.best.toFixed(1)+' 秒':'');drawPos();}
function resize(){const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();const L=$('labels');$('lsvg').setAttribute('viewBox','0 0 '+(L.clientWidth||w)+' '+(L.clientHeight||h));}
on('resize',resize);
const PH=1/120;let last=performance.now(),acc=0,fA=16,fN=0,qL=0,lastA=-1;
function frame(now){if(SIG.aborted)return;requestAnimationFrame(frame);let dt=(now-last)/1000;last=now;dt=clamp(dt,.001,.1);
  if(panel.held)dt=0;
  if(!panel.held)bodyTick(now);
  const run=!paused&&!bodyWait();
  if(run)readInput();else if(R.mode!=='ride'||spin()){IN.steer=0;IN.tuck=IN.brake=IN.jump=IN.face=false;}
  acc+=dt;let n=0;while(acc>=PH&&n<14){if(run||spin())belt(PH);else if(ang!==angT)ang+=clamp(angT-ang,-1.5*PH,1.5*PH);if(run)step(PH);acc-=PH;n++;}if(n===14)acc=0;
  if(run)updParticles(dt);if(run||look)updateRider(run?dt:.0001);trA.draw();trB.draw();
  if(run&&auto.on&&R.mode==='crash'&&R.crashT>3.4)start();
  if(ang!==lastA){setAngle();lastA=ang;}
  bt.offset.y=(4*trav/LOOP)%1;N.roller_top.rotation.x=N.roller_bot.rotation.x=(trav/RR)%(2*Math.PI);
  updateStudio(dt);panel.sync();
  updateCamera(dt);N.lamps.visible=!xray&&camera.position.y<AS['天花板高'];renderer.render(scene,camera);updLabels();hud(now);updAudio();
  if(started&&!look&&!paused){fA+=(dt*1000-fA)*.05;fN++;if(fN>150&&fA>30&&qL<2){qL++;fN=0;fA=20;PR=qL===1?Math.min(PR,1.25):1;renderer.setPixelRatio(PR);resize();}}}
{let g='';try{g=localStorage.getItem('ski-gear')||'';}catch(e){}setGear(g,true);}
await prog(92,'準備開機…');
/*__STUDIO__*/
panel=makeControls({machine:true});
const updateStudio=makeStudio();
setAngle();setX(false);remote();setLook(true);
for(const n in TXS)renderer.initTexture(TXS[n]);
window.__g={panel,person,P,V,R,U,M,IN,ST,N,ov,auto,camera,renderer,scene,start,stop,step,reset,setGear,setLook,setX,toggleX,toggleAuto,toggleRun,setA,setV,ride,pick:pick_,LAB,trA,body:{BD,feed:bodyFeed,start:bodyStart,stop:bodyStop,toggle:toggleBody,can:bodyCan,get goofy(){return goofy;}},
  get gear(){return gear;},get look(){return look;},get started(){return started;},get paused(){return paused;},get ang(){return ang;},get trav(){return trav;},get xray(){return xray;},setCam(i){camMode=i;free=false;snap=true;},setAng(a){ang=angT=a;setAngle();remote();},
  sim(sec,inp){const n=Math.round(sec*120);for(let i=0;i<n;i++){if(inp)Object.assign(IN,typeof inp==='function'?inp(i/120):inp);else autoInput();belt(PH);step(PH);if(R.mode==='crash')break;}return{t:+ST.t.toFixed(2),mode:R.mode,x:+P.x.toFixed(2),s:+P.s.toFixed(2),rel:+(R.rel*3.6).toFixed(1),turns:ST.turns,dist:Math.round(ST.dist),msg:R.mode==='crash'?$('toast').textContent.split('\n')[0]:''};}};
await new Promise(r=>requestAnimationFrame(t=>{frame(t);requestAnimationFrame(r);}));
await prog(100);$('load').style.display='none';
}
