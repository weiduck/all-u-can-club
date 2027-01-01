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
  function updateSkis(tilt,c,arm,grab,face,plow,push){
    const edge=clamp(tilt/.85,-1,1),power=Math.abs(edge);
    const tuck=sstep(.47,.79,c)*(1-arm),sway=Math.sin(tilt)*.43;
    const rise=.925-.265*c-.132*power;
    const hz=.07+.115*c,hipX=sway*(1-.45*plow);
    torso.position.set(hipX,rise,hz);
    torso.rotation.set(-.21-.50*c,Math.PI/2+.18*edge,-.165*edge,'ZXY');
    helmet.position.set(.04,.657,0).applyQuaternion(torso.quaternion).add(torso.position);
    helmet.rotation.set(-.035-.09*c,-.23*edge-.92*face,-.10*edge,'YXZ');
    for(const a of legs){
      const s=a.s,b=a.blade;
      b.position.set(s*(.135+.113*plow),0,-s*edge*.083);
      b.rotation.set(0,s*.216*plow,-tilt*.92+s*.09*plow,'YXZ');
      a.ankle.set(0,.209,.013).applyQuaternion(b.quaternion).add(b.position);
      a.hip.set(hipX+.107*s,rise+.03*s*edge,hz-.034*s*edge);
      tmp.subVectors(a.hip,a.ankle);const len=tmp.length();tmp.normalize();
      a.k.set(.32*edge-s*plow*.27,.09,-1);a.k.addScaledVector(tmp,-tmp.dot(a.k)).normalize();
      a.k.multiplyScalar(Math.sqrt(Math.max(.001,.403**2-len*len*.25))).add(a.ankle).addScaledVector(tmp,len*.5);
      a.knee.position.copy(a.k);bone(a.ankle,a.k,a.l);bone(a.k,a.hip,a.u);
    }
    for(const a of arms){
      const s=a.s,open=(.10+.16*power+.1*arm)*(1-tuck);
      shoulder.set(0,.41,.193*s).applyQuaternion(torso.quaternion).add(torso.position);
      a.e.set(s*(.05+open),-.288+.10*arm,.025+.10*tuck+.095*push).normalize().multiplyScalar(.311).add(shoulder);
      a.w.set(s*(.032-.15*tuck),-.115+.21*tuck+.12*arm,-.25-.1*push).normalize().multiplyScalar(.29).add(a.e);
      if(grab&&s>0)a.w.lerp(tmp.set(.177,.105,.01),grab);
      a.elbow.position.copy(a.e);bone(a.e,shoulder,a.sleeve);bone(a.w,a.e,a.fore);
      a.mitt.position.copy(a.w);a.mitt.quaternion.copy(a.fore.quaternion);
      const drop=clamp(.78-.56*tuck-.29*arm+.16*push-.095*s*edge,.13,Math.max(.14,(a.w.y-.024)/1.07));
      toward.set(s*(.14+.12*power),0,1).normalize().multiplyScalar(Math.sqrt(Math.max(0,1-drop*drop)));
      toward.y=-drop;a.pole.position.copy(a.w);a.pole.quaternion.setFromUnitVectors(poleAxis,toward);
    }
  }

  let bank=0;
  let lastGear=null;
  function update(dt,leanVis,crouchVis,armVis,grabVis,faceVis,skidVis,plow,push,shift){
    if(lastGear!==SKI){bank=0;lastGear=SKI;}
    const active=R.mode!=='crash'&&!R.air;
    const tilt=active?leanVis:0;
    // 單板支點在板刃。雙板讓兩腳獨立立刃，髖部移向彎內。
    root.rotation.z=SKI?tilt:0;
    const dh=active ? .006+Math.abs(Math.sin(tilt))*(SKI?.054:.152)-shift : 0;
    root.position.set(-Math.sin(tilt)*dh,Math.cos(tilt)*dh,0);
    deck.visible=!SKI;skis.visible=SKI;
    for(const boot of snowboardBoots)boot.visible=!SKI;
    for(const a of arms)a.pole.visible=SKI;
    if(SKI){
      fig.rotation.y=0;fig.scale.x=1;
      updateSkis(tilt,crouchVis,armVis,grabVis,faceVis,plow,push);
      return;
    }
    for(const l of legs)l.ankle.set(-.036,.188,l.s*.275);
    fig.rotation.y=bodyG.rotation.y;fig.scale.x=bodyG.scale.x;
    const side=(goofy?-1:1)*(R.sw?-1:1);
    if(R.mode==='crash')bank=0;
    bank+=(side*leanVis-bank)*(1-Math.exp(-6*dt));
    const edge=clamp(bank/.82,-1,1),power=Math.abs(edge);
    const c=clamp(crouchVis*.85+power*.10+grabVis*.12,0,1),g=grabVis;
    const height=.922-.302*c-.048*power;
    const turn=.66+.19*edge+.25*skidVis;
    const x=-.042-.119*c-.044*edge,z=-.041-.047*c+.023*edge;
    torso.position.set(x,height,z);
    torso.rotation.set(-.105-.235*c,turn,.50*bank-.148-.38*c,'ZXY');
    for(const a of legs){
      const s=a.s;
      a.hip.set(x+.018*s,height+.024*s*edge,z+.102*s);
      // 固定大腿和小腿長度，膝頭沿雪鞋方向屈伸。
      tmp.subVectors(a.hip,a.ankle);const len=tmp.length();tmp.normalize();
      a.k.set(1,.06,s*.49-.16*edge);a.k.addScaledVector(tmp,-tmp.dot(a.k)).normalize();
      a.k.multiplyScalar(Math.sqrt(Math.max(.001,.396**2-(len*.5)**2))).add(a.ankle).addScaledVector(tmp,len*.5);
      a.knee.position.copy(a.k);bone(a.ankle,a.k,a.l);bone(a.k,a.hip,a.u);
    }
    helmet.position.set(.045,.665,-.038).applyQuaternion(torso.quaternion).add(torso.position);
    helmet.rotation.set(-.03-.13*c,-.36-.17*edge-.7*faceVis,.46*bank-.06,'YXZ');
    for(const a of arms){
      const s=a.s;
      shoulder.set(0,.413,s*.196).applyQuaternion(torso.quaternion).add(torso.position);
      const open=.39+.82*armVis+.43*power+.32*s*edge-.11*s;
      a.e.set(.04+.17*c-.20*s,-Math.cos(open),s*Math.sin(open)).normalize().multiplyScalar(.315).applyAxisAngle(Y,turn).add(shoulder);
      a.w.set(.49-.19*s,-.82+.50*power+armVis+.28*s*edge,s*(.57+.42*armVis)).normalize().multiplyScalar(.286).applyAxisAngle(Y,turn).add(a.e);
      if(s<0&&g>0){a.w.lerp(tmp.set(.15,.13,-.04),g);a.e.lerp(tmp.set(.23,.42,-.25),g);}
      a.elbow.position.copy(a.e);bone(a.e,shoulder,a.sleeve);bone(a.w,a.e,a.fore);
      a.mitt.position.copy(a.w);a.mitt.quaternion.copy(a.fore.quaternion);
    }
  }
  return {root,update,helmet,skis,deck};
}
