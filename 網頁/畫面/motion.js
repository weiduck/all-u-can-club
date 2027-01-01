// Booca 的軌跡以兩踝中點為原點。依板刃、煞車和跳躍進度取樣，不讓原片的平移和時鐘改變滑行物理。
function snowMotion(){
  const data=window.ClubMotion,cache=Object.create(null),stride=3*data.joints.length;
  const pose=data.joints.map(()=>V3()),frame=new Float32Array(stride);
  let gear=null,wasAir=false,flight=0,land=1,pre=0,drive=0,shove=0,turn=0,short=0,clock=0;
  const info={action:'滑行',source:'',edge:0,grip:0,flex:0,balance:0};
  function sample(id,time,weight=1){
    if(weight<=0)return;
    if(!cache[id]){
      const [rate,encoded]=data.tracks[id],bytes=atob(encoded);
      const a=new Int16Array(bytes.length>>1);
      for(let j=0;j<a.length;j++)a[j]=bytes.charCodeAt(2*j)|(bytes.charCodeAt(2*j+1)<<8);
      cache[id]={a,rate,n:a.length/stride};
    }
    const {a,rate,n}=cache[id],f=clamp(time*rate,0,n-1),k=Math.floor(f);
    const i=k*stride,j=Math.min(n-1,k+1)*stride,u=f-k;
    for(let m=0;m<stride;m++)frame[m]+=weight*((a[i+m]+(a[j+m]-a[i+m])*u)*.001-frame[m]);
    if(weight>=.5)info.source=id;
  }
  function reset(){gear=null;}
  function step(dt,ski,state,lean,c,arm,grab,face,skid,plow,push,power){
    const fresh=gear!==ski,air=!!state.air,crash=state.mode==='crash';
    if(fresh){
      gear=ski;turn=lean;short=pre=drive=shove=clock=flight=0;land=1;wasAir=air;info.grip=info.balance=info.flex=0;
    }
    if(!fresh&&dt<=0)return info;
    const follow=1-Math.exp(-dt*14),edge=clamp(lean/.82,-1,1);
    const strength=Math.abs(edge),brake=clamp(Math.abs(skid),0,1);
    short+=(sstep(.6,2.4,Math.abs(lean-turn)*6)-short)*(1-Math.exp(-dt*6));
    turn+=(lean-turn)*(1-Math.exp(-dt*5));
    if(air){flight+=dt;land=1;}
    else{if(wasAir)land=0;land=Math.min(1,land+dt);flight=0;}
    if(crash)land=1;
    const charge=clamp(state.charge||0,0,1);
    pre=charge>0?charge:air||wasAir?0:Math.max(0,pre-dt*4);
    const crouch=sstep(.28,.70,c-.28*strength-.48*charge-.18*brake);
    drive+=(crouch-drive)*follow;
    clock+=dt;
    const soft=1-sstep(.08,.43,land);
    const grip=air?clamp(grab,0,1):0;
    const yaw=air?Math.abs(state.yawTot||0):0,pitch=air?Math.abs(state.pitchTot||0):0;
    const spin=sstep(.08,.6,yaw),flip=sstep(.12,.77,pitch);
    let action='直滑';
    if(!ski){
      sample('sb_ollie',.12+.08*Math.sin(clock*2));
      const slide=Math.max(brake,face);
      sample('sb_carving',.75*(1-edge),.18+.82*sstep(.015,.7,strength));
      if(strength>.17)action=edge>0?'腳尖刃':'腳跟刃';
      if(drive>0)sample('sb_ollie',.65,.72*drive);
      if(drive>.54)action='低姿滑行';
      sample('sb_rutschen',1.25+brake*1.65+.16*Math.sin(clock*2),slide);
      if(slide>.4)action=brake>.62?'側滑煞車':'側滑';
      if(pre>0){sample('sb_ollie',.4+.36*pre,sstep(0,.45,pre));action='蓄力';}
      if(air){
        sample('sb_ollie',.86+Math.min(.56,flight*1.5));
        if(spin){
          sample('sb_180',1.11+.44*clamp(yaw/Math.PI,0,1),spin);
          sample('sb_360',1.2+.73*clamp(yaw/(2*Math.PI),0,1),sstep(2.8,3.74,yaw));
        }
        sample('sb_grab',1.08+Math.min(.45,flight*.93),grip*.78);
        action=grip>.32?'抓板':spin>.45?'轉體':flight<.19?'起跳':'收腿';
      }else if(soft>0){sample('sb_ollie',1.56+land*1.9,soft);action='落地緩衝';}
    }else{
      const pace=.5+.5*push/Math.max(.01,power);
      shove+=(power-shove)*follow;
      sample('ski_start',.11+.075*Math.sin(clock*2));
      const arc=sstep(.01,.58,strength);
      sample('ski_schwung',.725*(1-edge),.12+.88*arc);
      const quick=clamp(short*.89+brake*.51,0,.91)*arc;
      sample('ski_slalom',.425*(1-edge),quick);
      if(strength>.12)action=quick>.48?'短彎':'大彎';
      const tuck=drive*(1-.6*arc)*(1-shove)*(1-plow);
      sample('ski_abfahrt',(clock*.8)%2.4,tuck);
      if(tuck>.45)action='蹲降';
      if(brake>.55)action='橫煞';
      sample('ski_pflug',2.03+1.34*edge,plow);
      if(plow>.4)action='犁式';
      sample('ski_start',.59+.88*clamp(pace,0,1),shove);
      if(shove>.4)action='撐杖';
      if(pre>0){sample('fs_grab',.49+.13*pre,.65*pre);action='蓄力';}
      if(air){
        sample('fs_grab',.88+Math.min(.32,flight*1.25));
        sample('fs_360',1.05+.63*clamp(yaw/(2*Math.PI),0,1),spin);
        sample('fs_backflip',1.15+1.3*clamp(pitch/(2*Math.PI),0,1),flip);
        // 不取來源檔髖部過度屈曲的末端格。
        sample('fs_grab',1.21+Math.min(.24,flight*.84),grip);
        action=grip>.32?'抓板':flip>.45?'翻轉':spin>.45?'轉體':'騰空';
      }else if(soft>0){sample('fs_grab',1.96+land*1.56,soft);action='落地緩衝';}
    }
    // 重心先行，胸肩和上肢稍後跟上。暫停時整副骨架凍結。
    for(let i=0;i<pose.length;i++){
      const p=pose[i],j=i*3,k=fresh?1:1-Math.exp(-(i<4||i%6>=3?21:16)*dt);
      p.x+=(frame[j]-p.x)*k;p.y+=(frame[j+1]-p.y)*k;p.z+=(frame[j+2]-p.z)*k;
    }
    info.action=crash?'失衡':action;info.edge=edge;info.grip=grip;
    const flex=ski?Math.max(.085*pre,.035*soft,.10*brake):.022*strength;
    info.flex+=(flex-info.flex)*(fresh?1:follow);
    info.balance+=(clamp(arm+(crash?.45:0),0,1)-info.balance)*(fresh?1:follow);
    wasAir=air;
    return info;
  }
  return {pose,lengths:data.lengths,step,reset,info};
}
