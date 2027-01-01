// 右手座標，板頭 -Z，胸口 +X。靴底固定，依重心和髖寬各自解兩隻腳。
function alpineRider(){
  const root=new THREE.Group(),fig=new THREE.Group(),deck=new THREE.Group();
  rider.add(root);root.add(fig,deck);
  const paint=(color,shininess=10,specular=0x20242b)=>new THREE.MeshPhongMaterial({color,shininess,specular});
  const ember=paint(0xff5c1b), orange=paint(0xff8026),shell=paint(0xe84610),ink=paint(0x112137),pants=paint(0x24324c),
    black=paint(0x101627),hem=paint(0x374661),ice=paint(0xd7e7ec),aqua=paint(0x45e5dc),rubber=paint(0x172134),
    glass=paint(0x00728f,70,0xb1edff),lid=paint(0xf1f3ea,34,0x858da0),metal=paint(0x7293a3,30);
  const sphere=new THREE.SphereGeometry(1,20,14),box=new THREE.BoxGeometry(1,1,1);
  function group(parent){const g=new THREE.Group();parent.add(g);return g;}
  function add(g,geo,m,x=0,y=0,z=0,w=1,h=1,d=1){
    const a=new THREE.Mesh(geo,m);a.position.set(x,y,z);a.scale.set(w,h,d);a.castShadow=true;g.add(a);return a;}
  const oval=(g,m,...q)=>add(g,sphere,m,...q), block=(g,m,...q)=>add(g,box,m,...q);
  // 起翹的板頭與板尾、內收腰線、金屬板刃和分色板面
  const path=[[-.814,.008,.084],[-.80,.071,.071],[-.765,.123,.048],[-.713,.152,.022],[-.62,.157,.003],[-.36,.144,0],[0,.128,0],[.36,.144,0],[.62,.157,.003],[.713,.152,.022],[.765,.123,.048],[.8,.071,.071],[.814,.008,.084]];
  const xyz=[],rgb=[],idx=[];
  for(let i=0;i<path.length;i++){
    const [z,w,y]=path[i],k=4*i;
    for(const [x,h] of [[-w,0],[w,0],[-w,.024],[w,.024]]){
      xyz.push(x,y+h,z);
      const c=new THREE.Color(h?(i>8?0x02b8ac:i===8?0xeffff4:i<4?0xff5b1c:0x123047):0x071a34);
      rgb.push(c.r,c.g,c.b);}
    if(i)for(const [a,b] of [[2,3],[1,0],[0,2],[3,1]])idx.push(k+a-4,k+a,k+b,k+a-4,k+b,k+b-4);
  }
  const plank=new THREE.BufferGeometry();
  plank.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));plank.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));plank.setIndex(idx);plank.computeVertexNormals();
  add(deck,plank,new THREE.MeshPhongMaterial({vertexColors:true,side:THREE.DoubleSide}));
  const snowboardBoots=[];
  for(const side of [-1,1]){
    const curve=new THREE.CatmullRomCurve3(path.map(([z,w,y])=>V3(w*side,y+.009,z)));
    add(deck,new THREE.TubeGeometry(curve,44,.005,5,false),metal);
    const boot=group(fig);snowboardBoots.push(boot);boot.position.set(0,.025,side*.275);boot.rotation.y=-side*.25;
    block(boot,rubber,0,.029,0,.312,.047,.146);
    oval(boot,black,.044,.092,0,.146,.072,.073);
    oval(boot,ink,-.045,.155,0,.093,.143,.079);
    block(boot,hem,-.126,.14,0,.032,.211,.131).rotation.z=-.13;
    oval(boot,aqua,.084,.128,0,.021,.027,.081);
    oval(boot,metal,.022,.171,0,.038,.039,.086);
  }
  // 截面沿布料長度變化，褲膝及袖口局部堆褶
  function garment(parent,m,profile,crease=.022){
    const pos=[],ix=[],n=24;
    for(let j=0;j<profile.length;j++){
      const [y,a,b=a,off=0]=profile[j];
      for(let i=0;i<n;i++){
        const t=2*Math.PI*i/n,c=Math.cos(t),s=Math.sin(t);
        const l=1+crease*(Math.sin(t*5+j*1.5)*.65+Math.sin(t*3-j*.7));
        pos.push(off+c*a*l,y+crease*.31*Math.sin(t*2+j*.85),s*b*l);
        if(j){const k=j*n+i,h=j*n+(i+1)%n;ix.push(k-n,k,h,h,h-n,k-n);}
      }
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();
    return add(parent,g,m);
  }
  const torso=group(fig);
  garment(torso,ember,[[-.078,0,0],[-.073,.154,.204],[-.041,.175,.224],[.01,.165,.212],[.042,.182,.219],[.07,.162,.212],[.118,.158,.202],[.21,.158,.196],[.29,.164,.212],[.397,.169,.237],[.458,.15,.233],[.505,.095,.175],[.53,.003,.003]],.027);
  garment(torso,shell,[[-.076,.159,.21],[-.062,.181,.22],[-.039,.175,.23]],.012);
  garment(torso,ink,[[.369,.174,.242],[.432,.174,.251],[.475,.146,.232],[.529,.107,.145],[.544,.004,.004]],.012);
  oval(torso,orange,-.123,.421,0,.125,.169,.202).rotation.z=.4;
  oval(torso,shell,-.111,.511,0,.132,.07,.182);
  oval(torso,black,0,.548,0,.135,.115,.148);
  oval(torso,ember,.025,.508,0,.154,.075,.17);
  // 背部輕量雪崩包、滾邊與反光拉鏈
  oval(torso,ink,-.171,.23,0,.098,.24,.164);
  oval(torso,hem,-.224,.236,0,.06,.187,.148);
  oval(torso,ink,-.244,.208,0,.051,.137,.131);
  block(torso,orange,-.285,.132,0,.015,.028,.124);
  block(torso,metal,-.275,.345,.037,.018,.041,.019);
  block(torso,black,-.266,.31,0,.012,.017,.185);
  block(torso,metal,-.259,.31,.072,.034,.027,.028);
  for(const s of [-1,1]){
    block(torso,aqua,-.285,.234,.028*s,.012,.077,.012).rotation.x=-s*.55;
    block(torso,ink,.13,.319,.125*s,.035,.24,.043).rotation.z=-.14;
  }
  block(torso,black,.171,.295,0,.014,.388,.011);
  const helmet=group(fig);
  oval(helmet,black,0,-.025,0,.119,.146,.123);
  oval(helmet,lid,0,.038,.012,.143,.126,.155);
  oval(helmet,ink,0,.019,.004,.149,.037,.158);
  oval(helmet,glass,0,.007,-.115,.141,.066,.079);
  oval(helmet,aqua,-.025,.034,-.164,.093,.011,.02);
  oval(helmet,black,0,.059,-.116,.149,.016,.083);
  for(const s of [-1,1]){
    oval(helmet,ink,.114*s,-.037,.007,.026,.063,.054);
    oval(helmet,rubber,.046*s,.153,.013,.012,.007,.046);
    block(helmet,orange,.146*s,.022,.002,.008,.025,.053);
  }
  const shoulder=V3(),Y=V3(0,1,0),delta=V3(),tmp=V3();
  function bone(a,b,obj){
    delta.subVectors(b,a);obj.scale.y=delta.length();
    obj.quaternion.setFromUnitVectors(Y,delta.normalize());obj.position.copy(a);
  }
  const legs=[],arms=[];
  const cloth=(m,r)=>garment(fig,m,[[-.14,.008],[-.08,r*.78],[.02,r],[.15,r*1.05],[.29,r*.97],[.38,r],[.45,r*.95],[.54,r*1.09],[.59,r],[.8,r*1.12],[.95,r*1.14],[1.075,r*.92],[1.14,.004]],.036);
  for(const s of [-1,1]){
    const l=cloth(pants,.094),u=cloth(pants,.105);
    oval(l,ink,0,.14,0,.105,.138,.105);
    legs.push({s,l,u,knee:oval(fig,pants,0,0,0,.102,.107,.105),ankle:V3(-.036,.188,.275*s),hip:V3(),k:V3()});
    const sleeve=cloth(ember,.078),fore=cloth(shell,.070);
    oval(sleeve,ink,0,.79,0,.095,.37,.096);
    oval(sleeve,orange,0,.485,0,.089,.077,.09);
    oval(fore,ink,0,.125,0,.078,.18,.078);
    const mitt=group(fig);
    oval(mitt,black,0,-.052,0,.059,.105,.052);
    oval(mitt,rubber,.046,-.046,-.014*s,.034,.061,.031);
    arms.push({s,sleeve,fore,mitt,elbow:oval(fig,ember,0,0,0,.079,.084,.083),e:V3(),w:V3()});
  }
  // 雙板有獨立腰線、板尖、後跟固定器和雪杖。座標為腳底水平的局部空間。
  const skis=group(root);
  const profile=[[-.934,.008,.109],[-.907,.048,.059],[-.847,.066,.019],[-.755,.067,.004],
    [-.47,.059,.001],[0,.046,.002],[.48,.054,.001],[.70,.059,.005],[.772,.055,.018],[.789,.042,.03]];
  const strip=[],indices=[],colours=[];
  profile.forEach(([z,w,y],j)=>{
    for(const [x,dy] of [[-w,0],[w,0],[-w,.022],[w,.022]]){
      strip.push(x,y+dy,z);
      const col=new THREE.Color(!dy?0x152f48:j<3?0xff6726:j===3||j===7?0xebfbff:j>7?0x18c4b6:0x102c43);
      colours.push(col.r,col.g,col.b);
    }
    if(j)for(const [a,b] of [[2,3],[1,0],[0,2],[3,1]]){
      const k=j*4;indices.push(k+a-4,k+a,k+b,k+a-4,k+b,k+b-4);
    }
  });
  const shape=new THREE.BufferGeometry();
  shape.setAttribute('position',new THREE.Float32BufferAttribute(strip,3));
  shape.setAttribute('color',new THREE.Float32BufferAttribute(colours,3));
  shape.setIndex(indices);shape.computeVertexNormals();
  const skiMat=new THREE.MeshPhongMaterial({vertexColors:true,side:THREE.DoubleSide});
  const pipe=new THREE.CylinderGeometry(1,1,1,10);
  for(const l of legs){
    const b=l.blade=group(skis);
    add(b,shape,skiMat);
    for(const side of [-1,1]){
      const edge=new THREE.CatmullRomCurve3(profile.map(([z,w,y])=>V3(side*w,.008+y,z)));
      add(b,new THREE.TubeGeometry(edge,24,.003,4,false),metal);
    }
    block(b,black,0,.045,0,.095,.042,.432);
    block(b,hem,0,.074,.158,.084,.106,.069);
    block(b,metal,0,.061,-.175,.087,.053,.084);
    block(b,rubber,0,.078,-.014,.118,.052,.296);
    oval(b,ink,0,.126,-.038,.067,.072,.144);
    oval(b,ice,0,.189,.021,.072,.119,.098).rotation.x=-.21;
    oval(b,aqua,0,.152,-.074,.073,.018,.064);
    for(const h of [.208,.254])oval(b,black,0,h,.016,.076,.021,.106);
    block(b,aqua,0,.028,.597,.03,.005,.176);
  }
  for(const a of arms){
    const p=a.pole=group(fig);
    add(p,pipe,ink,0,-.51,0,.009,1.04,.009);
    add(p,pipe,orange,0,-.21,0,.011,.25,.011);
    add(p,pipe,black,0,-.02,0,.021,.20,.021);
    add(p,pipe,metal,0,-1.033,0,.006,.082,.006);
    add(p,pipe,aqua,0,-.992,0,.044,.009,.044);
  }
  const poleAxis=V3(0,-1,0),toward=V3();
  const motion=snowMotion(),P0=motion.pose,L=motion.lengths;
  // 以同一比例縮放 Booca 各節骨長，留出雪鞋和安全帽的高度。
  const ratio=.966,thigh=L.thigh*ratio,shin=L.shin*ratio,upper=L.upper*ratio,fore=L.fore*ratio;
  const pelvis=V3(),waist=V3(),wide=V3(),up=V3(),front=V3(),axis=V3(),bend=V3(),goal=V3();
  const spine=[pelvis,V3(),V3(),V3(),V3(),V3()],orientation=new THREE.Matrix4();
  const fold=new THREE.Quaternion(),hipHand=new THREE.Quaternion(),hipRot=new THREE.Quaternion(),toLocal=new THREE.Quaternion(),joint=V3(),off=V3(),dir=V3();
  const seat=oval(fig,pants,0,0,0,.144,.113,.177);
  const neck=group(fig);oval(neck,black,0,.5,0,.085,.82,.084);
  // 外套下襬貼骨盆，上半身和背包跟胸椎走。只更新腰部網格。
  const seams=torso.children.slice(0,2).map(o=>{
    const attr=o.geometry.attributes.position;
    return {attr,rest:attr.array.slice()};
  });
  const notes={action:'',source:'',knees:[0,0],reach:0,lock:0};
  const rail=V3(),target=V3(),wristOffset=V3(),down=V3(0,-1,0);
  const legsRig=legs.map((l,i)=>{
    l.boot=snowboardBoots[i];l.offset=V3();
    l.boot.name='單板雪鞋'+i;l.blade.name='雙板雪鞋'+i;
    const a=arms[i];a.mitt.name='手套'+i;a.base=V3();a.last=V3();
    return [l.hip,l.k,l.ankle,a.base,a.e,a.w];
  });
  const joints=spine.concat(...legsRig);
  const pairs=[[0,1],[1,2],[2,3],[3,4],[4,5],[0,6],[6,7],[7,8],[3,9],[9,10],[10,11],[0,12],[12,13],[13,14],[3,15],[15,16],[16,17],[6,12],[9,15]];
  const overlay=group(fig);overlay.visible=false;
  const lines=new THREE.BufferGeometry(),dots=new THREE.BufferGeometry();
  const pa=new THREE.Float32BufferAttribute(new Float32Array(pairs.length*6),3);
  const pb=new THREE.Float32BufferAttribute(new Float32Array(joints.length*3),3);
  lines.setAttribute('position',pa);dots.setAttribute('position',pb);
  const colors=[0xfffcde,0x4cffe7,0xffbb50].map(c=>new THREE.Color(c));
  function color(i){return colors[i<6?0:i<12?1:2].toArray();}
  lines.setAttribute('color',new THREE.Float32BufferAttribute(pairs.flatMap(([i,j])=>[...color(i),...color(j)]),3));
  dots.setAttribute('color',new THREE.Float32BufferAttribute(joints.flatMap((_,i)=>color(i)),3));
  const floating={depthTest:false,depthWrite:false,transparent:true};
  const wire=new THREE.LineSegments(lines,new THREE.LineBasicMaterial({...floating,vertexColors:true}));
  const pins=new THREE.Points(dots,new THREE.PointsMaterial({...floating,size:4,sizeAttenuation:false,vertexColors:true}));
  for(const o of [wire,pins]){o.frustumCulled=false;o.renderOrder=900+(o===pins);overlay.add(o);}
  function skeleton(on){
    overlay.visible=on;
    if(!on)return;
    for(let i=0;i<joints.length;i++)joints[i].toArray(pb.array,i*3);
    for(let i=0;i<pairs.length;i++){
      joints[pairs[i][0]].toArray(pa.array,i*6);
      joints[pairs[i][1]].toArray(pa.array,i*6+3);
    }
    pa.needsUpdate=pb.needsUpdate=true;
  }
  // 兩連桿的交圓。端點可及性已在骨盆、手部處處理，肘膝只在圓上選方向。
  function solve(a,b,r,s,pole,out){
    axis.subVectors(b,a);const d=axis.length();axis.multiplyScalar(1/d);
    const h=(r*r-s*s+d*d)/(2*d);
    pole.addScaledVector(axis,-axis.dot(pole));
    if(pole.lengthSq()<1e-7){
      pole.set(1,0,0);if(Math.abs(axis.x)>.9)pole.set(0,0,1);
      pole.addScaledVector(axis,-axis.dot(pole));
    }
    out.copy(a).addScaledVector(axis,h).addScaledVector(pole.normalize(),Math.sqrt(Math.max(0,r*r-h*h)));
  }
  function fitJacket(){
    toLocal.copy(torso.quaternion).invert();
    off.subVectors(pelvis,torso.position).applyQuaternion(toLocal);
    toLocal.multiply(hipRot);
    for(const seam of seams){
      const {attr,rest}=seam;
      for(let k=0;k<rest.length&&rest[k+1]<.29;k+=3){
        const t=1-sstep(.025,.27,rest[k+1]);
        joint.fromArray(rest,k).applyQuaternion(toLocal).add(off);
        for(let j=0;j<3;j++)attr.array[k+j]=lerp(rest[k+j],joint.getComponent(j),t);
      }
      attr.needsUpdate=true;
    }
  }
  let previous=null;
  function resetRig(){previous=null;motion.reset();}
  // 褲管、護膝、雪鞋需要空間。限制收腿後的髖踝最小距離。
  const minLeg=Math.sqrt(thigh**2+shin**2+2*thigh*shin*Math.cos(144*Math.PI/180));
  function limitHeight(){
    for(const l of legs){
      tmp.subVectors(l.ankle,l.offset);
      const d2=(pelvis.x-tmp.x)**2+(pelvis.z-tmp.z)**2;
      pelvis.y=clamp(pelvis.y,tmp.y+Math.sqrt(Math.max(.0004,minLeg**2-d2)),
                     tmp.y+Math.sqrt(Math.max(.002,(thigh+shin-.005)**2-d2)));
    }
  }
  function update(dt,leanVis,crouchVis,armVis,grabVis,faceVis,skidVis,plow,push,shift,poling=0){
    if(dt===0&&previous===SKI)return;
    const active=R.mode!=='crash'&&!R.air,tilt=active?leanVis:0;
    const side=SKI?1:(goofy?-1:1)*(R.sw?-1:1);
    const info=motion.step(dt,SKI,R,tilt*side,crouchVis,armVis,grabVis,faceVis,skidVis,plow,push,poling);
    const {edge,grip,balance}=info;
    notes.action=info.action;notes.source=info.source;
    notes.reach=notes.lock=0;notes.contact=null;
    // 立刃支點在雪面。抓板時板與人一起側轉，旋轉中心靠近髖部。
    root.rotation.z=SKI?tilt:-side*.88*grip;
    const dh=active?.006+Math.abs(Math.sin(tilt))*(SKI?.054:.152)-shift:0;
    const rollPivot=SKI?0:.46*grip;
    root.position.set(-Math.sin(tilt)*dh+rollPivot*Math.sin(root.rotation.z),Math.cos(tilt)*dh+rollPivot*(1-Math.cos(root.rotation.z)),0);
    deck.visible=!SKI;skis.visible=SKI;
    // 反腳時把上身轉向板尾，右腳在前時左右鏡射。雙板始終面向板尖。
    fig.rotation.y=!SKI&&R.sw?Math.PI:0;fig.scale.x=!SKI&&goofy?-1:1;
    waist.set(0,0,0);
    for(let i=0;i<2;i++){
      const l=legs[i],s=l.s,b=l.blade;
      l.boot.visible=!SKI;arms[i].pole.visible=SKI;
      if(SKI){
        b.position.set(s*(.135+.113*plow),0,-s*edge*.083);
        b.rotation.set(0,s*.216*plow,-tilt*.92+s*.09*plow,'YXZ');
        l.ankle.set(0,.209,.013).applyQuaternion(b.quaternion).add(b.position);
      }else l.ankle.set(-.037,.163,0).applyQuaternion(l.boot.quaternion).add(l.boot.position);
      waist.addScaledVector(l.ankle,.5);
    }
    pelvis.copy(P0[0]).multiplyScalar(ratio).add(waist);
    pelvis.y-=info.flex;
    if(SKI){
      pelvis.x=lerp(pelvis.x,Math.sin(tilt)*.50,.24);
      pelvis.z+=info.flex*.48;
    }else{
      pelvis.x-=.048+.04*crouchVis;
      pelvis.z-=.024;
    }
    wide.subVectors(P0[15],P0[9]).normalize();
    if(SKI)wide.lerp(tmp.set(1,0,-.16*edge),.34);
    else wide.lerp(tmp.set(.15,0,1),.37);
    wide.normalize();
    front.crossVectors(Y,wide).normalize();up.crossVectors(wide,front);
    hipRot.setFromRotationMatrix(orientation.makeBasis(front,up,wide));
    // 任一腿過伸時降低整個骨盆。不得拉長小腿、把鞋從固定器抽走。
    for(const l of legs)l.offset.copy(wide).multiplyScalar(l.s*L.width*ratio*.5);
    limitHeight();
    // 脊柱逐節還原，胸口朝向由肩線和上背共同決定，骨盆另有自己的朝向。
    for(let i=1;i<=5;i++){
      dir.subVectors(P0[i],P0[i-1]).normalize();
      if(i===5)dir.lerp(Y,.32);
      else if(SKI)dir.lerp(tmp.set(.22*edge,.8,-.5),.12);
      else dir.lerp(tmp.set(.34,.89,-.22),.13);
      spine[i].copy(spine[i-1]).addScaledVector(dir.normalize(),ratio*(i===5?L.neck:L.back[i-1]));
    }
    up.subVectors(spine[4],spine[2]).normalize();
    wide.subVectors(P0[12],P0[6]).normalize();
    front.crossVectors(up,wide).normalize();wide.crossVectors(front,up).normalize();
    // 從抓板手到板刃預留半個手套，超出臂展的距離由收髖、收腿補償。
    // 此時雪鞋與板的位置已固定，先解胸肩和骨盆，再算肘膝。
    const grabbing=SKI?1:-1;
    if(SKI)rail.set(.046,.009,-.197).applyQuaternion(legs[1].blade.quaternion).add(legs[1].blade.position);
    else rail.set(-.133,.018,-.112);
    const reachGrip=sstep(.5,.92,grip);
    fold.identity();
    if(reachGrip>0){
      shoulder.subVectors(P0[SKI?12:6],P0[4]).multiplyScalar(ratio).add(spine[4]);
      target.copy(spine[4]).addScaledVector(wide,.199*grabbing).addScaledVector(up,-.087).lerp(shoulder,.52);
      tmp.subVectors(rail,target);
      const gap=tmp.length()-(upper+fore+.039);
      if(gap>0){
        off.copy(pelvis);
        pelvis.addScaledVector(tmp.normalize(),gap*reachGrip);
        limitHeight();
        off.subVectors(pelvis,off);
        for(let i=1;i<spine.length;i++)spine[i].add(off);
        target.add(off);
      }
      // 收髖到極限後從髖折疊上身，讓肩膀落入手臂能摸到板刃的範圍。
      axis.subVectors(target,pelvis);
      bend.subVectors(rail,pelvis);
      const r=axis.length(),d=bend.length();
      const angle=Math.acos(clamp((r*r+d*d-(upper+fore+.046)**2)/(2*r*d),-1,1));
      const delta=clamp(axis.angleTo(bend)-angle,0,.97)*reachGrip;
      if(delta>0){
        fold.setFromAxisAngle(axis.cross(bend).normalize(),delta);
        for(let i=1;i<spine.length;i++)spine[i].sub(pelvis).applyQuaternion(fold).add(pelvis);
        for(const v of [up,wide,front,dir])v.applyQuaternion(fold);
      }
    }
    seat.position.copy(pelvis);seat.quaternion.copy(hipRot);
    for(let i=0;i<2;i++){
      const l=legs[i],s=l.s,idx=9+6*i;
      l.hip.addVectors(pelvis,l.offset);
      bend.subVectors(P0[idx+1],P0[idx+2]).normalize();
      if(SKI)tmp.set(.32*edge-s*plow*.27,.08,-1);
      else tmp.set(1,.07,.42*s-.13*edge);
      bend.lerp(tmp.normalize(),.58);
      solve(l.hip,l.ankle,thigh,shin,bend,l.k);
      l.knee.position.copy(l.k);bone(l.ankle,l.k,l.l);bone(l.k,l.hip,l.u);
      const d=l.hip.distanceTo(l.ankle);
      notes.knees[i]=Math.round(Math.acos(clamp((d*d-thigh*thigh-shin*shin)/(2*thigh*shin),-1,1))*180/Math.PI);
      notes.reach=Math.max(notes.reach,Math.abs(l.k.distanceTo(l.ankle)-shin),Math.abs(l.k.distanceTo(l.hip)-thigh));
      if(SKI)tmp.set(0,.209,.013).applyQuaternion(l.blade.quaternion).add(l.blade.position);
      else tmp.set(-.037,.163,0).applyQuaternion(l.boot.quaternion).add(l.boot.position);
      notes.lock=Math.max(notes.lock,tmp.distanceTo(l.ankle));
    }
    torso.quaternion.setFromRotationMatrix(orientation.makeBasis(front,up,wide));
    torso.position.copy(spine[4]).addScaledVector(up,-.522);
    fitJacket();
    helmet.position.copy(spine[5]).addScaledVector(dir,.033);
    helmet.rotation.set(-.04-.12*crouchVis,SKI?-.23*edge-.92*faceVis:-.37-.17*edge-.82*faceVis+(R.sw?2.55:0),
                        clamp(-.44*up.x,-.38,.38)+(SKI?0:.36*leanVis*side),'YXZ');
    bone(spine[4],helmet.position,neck);
    for(let i=0;i<2;i++){
      const a=arms[i],s=a.s,j=6+i*6;
      // 肩胛可前移。以肩為原點重建腕部，再用手肘參考方向解出骨長固定的雙臂。
      shoulder.copy(P0[j]).sub(P0[4]).applyQuaternion(fold).multiplyScalar(ratio).add(spine[4]);
      a.base.copy(spine[4]).addScaledVector(wide,s*.199).addScaledVector(up,-.087).lerp(shoulder,.52);
      bend.subVectors(P0[j+1],P0[j]).normalize();
      goal.subVectors(P0[j+2],P0[j]).multiplyScalar(ratio);
      goal.addScaledVector(wide,s*.15*balance);goal.y+=.205*balance;
      goal.add(a.base);
      if(grip>0&&s===grabbing){
        wristOffset.subVectors(a.base,rail).setLength(.064);
        goal.lerp(target.copy(rail).add(wristOffset),sstep(0,.92,grip));
      }
      if(previous===SKI)goal.copy(tmp.subVectors(goal,a.last).clampLength(0,7*dt)).add(a.last);
      dir.subVectors(goal,a.base);
      const d=clamp(dir.length(),Math.abs(upper-fore)+.055,upper+fore-.007);
      if(dir.lengthSq()<1e-8)dir.set(0,-1,0);
      a.w.copy(a.base).addScaledVector(dir.normalize(),d);
      a.last.copy(a.w);
      bend.addScaledVector(wide,.11*s).addScaledVector(front,-.13);bend.y-=.09;
      solve(a.base,a.w,upper,fore,bend,a.e);
      a.elbow.position.copy(a.e);bone(a.e,a.base,a.sleeve);bone(a.w,a.e,a.fore);
      a.mitt.position.copy(a.w);a.mitt.quaternion.copy(a.fore.quaternion);
      if(s===grabbing&&reachGrip>0){
        wristOffset.subVectors(rail,a.w).normalize();
        // 延續前臂的旋轉，手套向板刃最多再轉 32°，不套用原檔手腕扭轉。
        tmp.copy(down).applyQuaternion(a.fore.quaternion);
        hipHand.setFromUnitVectors(tmp,wristOffset).multiply(a.fore.quaternion);
        a.mitt.quaternion.rotateTowards(hipHand,reachGrip*32*Math.PI/180);
        notes.contact=tmp.copy(down).multiplyScalar(.064).applyQuaternion(a.mitt.quaternion).add(a.w).distanceTo(rail);
      }
      notes.reach=Math.max(notes.reach,Math.abs(a.e.distanceTo(a.base)-upper),Math.abs(a.w.distanceTo(a.e)-fore));
      if(SKI){
        const tuck=clamp((.43-up.y)*2,0,1);
        const drop=clamp(.7-.47*tuck-.22*balance+.26*push-.08*s*edge,.01,clamp((a.w.y-.024)/1.08,.012,.99));
        toward.set(s*(.14+.12*Math.abs(edge)),0,1).normalize().multiplyScalar(Math.sqrt(1-drop*drop));
        toward.y=-drop;a.pole.position.copy(a.w);a.pole.quaternion.setFromUnitVectors(poleAxis,toward);
      }
    }
    previous=SKI;
    if(overlay.visible)skeleton(true);
  }
  return {root,update,helmet,skis,deck,get poles(){return arms.every(a=>a.pole.visible);},notes,joints,pairs,skeleton,reset:resetRig};
}
