function alpineSnow(){
  const hemi=scene.children.find(o=>o.isHemisphereLight);
  const farOriginal=peaks.material;
  const rangeMat=new THREE.MeshLambertMaterial({vertexColors:true,fog:false});
  rangeMat.onBeforeCompile=sh=>{
    sh.uniforms.frost={value:detTex};
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 ridge;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nridge=position;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D frost;varying vec3 ridge;')
      .replace('#include <opaque_fragment>',`
      float dist=distance(cameraPosition,ridge);
      float patchG=texture2D(frost,ridge.xz*.00081).g;
      float rough=texture2D(frost,ridge.xz*.0036+patchG*.056).r;
      float carve=texture2D(frost,ridge.xz*vec2(.0016,.00082)+.0013*ridge.y).g;
      float sun=smoothstep(.32,.74,rough*.29+patchG*.34+carve*.37);
      vec3 blue=vec3(.19,.288,.441);
      vec3 dusk=mix(blue,outgoingLight,sun);
      outgoingLight=mix(dusk,vec3(.635,.758,.925),.36+.56*smoothstep(2600.,12500.,dist));
      #include <opaque_fragment>`);
  };
  const oldSky=sky.material,oldLight=sunL.color.clone(),oldHemi=hemi.color.clone();
  const vSun=sunL.position.clone().normalize();
  const newSky=new THREE.ShaderMaterial({
    depthTest:false,depthWrite:false,side:THREE.BackSide,
    uniforms:{detailMap:{value:detTex},sun:{value:vSun}},
    vertexShader:oldSky.vertexShader,
    fragmentShader:`varying vec3 vD; uniform sampler2D detailMap; uniform vec3 sun;
    void main(){
      vec3 d=normalize(vD);
      float h=max(0.,d.y);
      float facing=max(0.,dot(d,sun));
      vec3 col=mix(vec3(.77,.851,.965),vec3(.039,.197,.453),pow(smoothstep(0.,.87,h),.47));
      vec2 p=d.xz/(.082+h)*vec2(.042,.106);
      float cover=.65*texture2D(detailMap,p).g+.26*texture2D(detailMap,p*2.1).g+.09*texture2D(detailMap,p*3.9).r;
      float veil=smoothstep(.395,.70,cover)*smoothstep(.0,.18,h)*.68;
      col=mix(col,mix(vec3(.61,.70,.86),vec3(1.,.96,.91),cover),veil);
      col+=vec3(1.,.79,.48)*(.18*pow(facing,6.)+.69*pow(facing,85.)+2.*pow(facing,1100.));
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`
  });
  // 實際的滑行陰影，僅滑手投射。陰影相機隨人移動，控制在小範圍內。
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  sunL.castShadow=true;scene.add(sunL.target);
  Object.assign(sunL.shadow.camera,{left:-4,right:4,bottom:-4,top:4,near:1,far:42});
  sunL.shadow.camera.updateProjectionMatrix();
  sunL.shadow.mapSize.set(512,512);sunL.shadow.bias=-.00032;sunL.shadow.normalBias=.012;
  const terrain=new THREE.MeshLambertMaterial({map:terrTex});
  terrain.onBeforeCompile=shader=>{
    shader.uniforms.snowMap={value:detTex};
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 worldPt;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nworldPt=position;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D snowMap;varying vec3 worldPt;')
      .replace('#include <map_fragment>',`#include <map_fragment>
      vec2 pos2=worldPt.xz;
      float range=length(cameraPosition-worldPt);
      vec2 along=vec2(pos2.x*.96+pos2.y*.28,pos2.y*.96-pos2.x*.28);
      vec3 drift=texture2D(snowMap,along*vec2(.078,.156)).rgb;
      vec3 crystals=texture2D(snowMap,pos2*.47).rgb;
      vec3 broad=texture2D(snowMap,pos2*.0091).rgb;
      float windy=texture2D(snowMap,along*vec2(.023,.096)+.06*broad.g).r;
      float mixD=drift.g*.28+drift.r*.23+windy*.49;
      vec3 flecks=texture2D(snowMap,along*vec2(.22,.94)+drift.r*.028).rgb;
      float grit=.125*(crystals.b-.5)+.145*(crystals.g-.5)+.13*(flecks.r-.5);
      float nearWeight=1.-smoothstep(8.,39.,range);
      grit+=nearWeight*(smoothstep(.31,.64,flecks.r+.09*crystals.b)-.62)*.115;
      float sunpatch=smoothstep(.08,.68,texture2D(snowMap,pos2*.00125).g);
      vec3 hue=mix(vec3(.58,.747,1.07),vec3(1.15,1.04,.954),sunpatch);
      hue*=mix(vec3(.80,.89,1.07),vec3(1.02,1.01,.99),smoothstep(.14,.7,mixD));
      float snowGloss=clamp((crystals.b-.81)*7.,0.,1.)*max(0.,crystals.r-.41);
      diffuseColor.rgb*=hue*(.96+.22*(broad.g-.5)+.30*(mixD-.5)+grit);
      diffuseColor.rgb+=snowGloss*(1.-smoothstep(3.,11.,range))*.68;`)
      .replace('#include <opaque_fragment>',`
      outgoingLight=mix(outgoingLight,vec3(.56,.68,.867),1.-exp(-range*.00053));
      #include <opaque_fragment>`);
  };
  const cut=new THREE.ShaderMaterial({transparent:true,side:THREE.DoubleSide,depthWrite:false,forceSinglePass:true,
    polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,uniforms:{noiseMap:{value:detTex}},
    vertexShader:`varying vec3 v; void main(){
      v=vec3(mod(float(gl_VertexID),2.),position.xz);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`varying vec3 v;uniform sampler2D noiseMap;
      void main(){
        float n=texture2D(noiseMap,v.yz*1.9).r;
        float edge=abs(v.x*2.-1.)+.19*(n-.5);
        float berm=smoothstep(.59,.91,edge);
        float line=exp(-pow(abs(edge-.53)*8.,2.));
        float furrow=.118+line*.18+.028*sin(v.x*16.+n)+.21*(n-.5);
        vec3 c=mix(vec3(.185,.315,.502),vec3(1.,.988,.97),berm);
        float a=mix(furrow,.43,berm)*(1.-smoothstep(.90,1.,edge));
        gl_FragColor=vec4(c,a);
      }`});
  const nSnow=410, point=new THREE.BufferGeometry();
  const loc=new Float32Array(nSnow*3).fill(-1e4),vec=new Float32Array(nSnow*3);
  let pos=0;
  point.setAttribute('position',new THREE.BufferAttribute(loc,3));
  const size=new Float32Array(nSnow);point.setAttribute('life',new THREE.BufferAttribute(size,1));
  const powder=new THREE.ShaderMaterial({transparent:true,depthWrite:false,
    uniforms:{scale:{value:1},dust:{value:detTex}},
    vertexShader:`attribute float life;uniform float scale; varying float seed; varying float fade;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        seed=fract(float(gl_VertexID)*.618);
        fade=smoothstep(.0,.35,life);
        gl_PointSize=clamp(scale*(seed>.56?.009+.034*seed:.14+.32*seed+.23*fade)/max(1.,-mv.z),1.,126.);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`uniform sampler2D dust;varying float seed;varying float fade;
      void main(){
        vec2 q=gl_PointCoord-.5;
        float n=texture2D(dust,q*.31+seed).r;
        float d=length(q)*2.;
        float a=seed>.56?1.-smoothstep(.21,.93,d):(.10+.38*n)*(1.-smoothstep(.03,.75+n*.51,d));
        gl_FragColor=vec4(.93,.97,1.,a*fade);
      }`});
  const sprayCloud=new THREE.Points(point,powder);
  sprayCloud.frustumCulled=false;scene.add(sprayCloud);
  const pixelSize=new THREE.Vector2();
  let state=null,carry=0;
  function snow(active,dt){
    if(state!==active){
      state=active;peaks.material=active?rangeMat:farOriginal;sky.material=active?newSky:oldSky;
      snowMesh.material=active?terrain:terrMat;
      snowMesh.receiveShadow=active;
      puff.visible=!active;sprayCloud.visible=active;
      trA.mesh.material=trB.mesh.material=active?cut:trMat;
      sunL.color.copy(oldLight);hemi.color.copy(oldHemi);
      if(active){sunL.color.set(0xffe6c8);hemi.color.set(0xa8caff);}
      sunL.intensity=active?3.48:3;hemi.intensity=active?1.28:1.6;
      scene.fog.color.copy(HOR);
      if(active)scene.fog.color.set(0xbdd3ec);
    }
    if(!look){scene.fog.near=active?180:500;scene.fog.far=active?4850:12000;}

    sunL.target.position.copy(P);sunL.position.copy(P).addScaledVector(vSun,19);
    const intensity=clamp(Math.abs(leanVis)*1.25+R.slip*.21+(IN.brake?.52:0),0,1);
    if(dt>0)for(let j=0;j<nSnow;j++){
      if(size[j]<=0)continue;
      const k=j*3;
      if((size[j]-=dt)<=0){loc[k+1]=-1e4;continue;}
      vec[k+1]-=7.6*dt;
      for(let l=k;l<k+3;l++){loc[l]+=vec[l]*dt;vec[l]*=1-.76*dt;}
    }
    if(active&&dt&&R.mode==='ride'&&R.onSnow&&!R.air&&V.lengthSq()>6){
      carry+=Math.min(dt,.06)*(38+intensity*310);
      const side=Math.sign(V.dot(SD))||-Math.sign(R.steer)||1;
      while(carry>=1){
        carry--;
        const t=Math.random(),skiSide=Math.random()<.5?-1:1;
        const s=SKI?skiSide*(.135+.113*plowVis)+side*.046:side*(.075+Math.random()*.058);
        const back=.17+Math.random()*.45;
        const x=P.x+SD.x*s-F.x*back,z=P.z+SD.z*s-F.z*back;
        const spray=side*(.45+intensity*(1+3*t)),advance=.23+Math.random()*.44;
        const j=pos,k=j*3;pos=(pos+1)%nSnow;
        loc[k]=x;loc[k+1]=groundH(x,z)+.042;loc[k+2]=z;
        vec[k]=V.x*advance+SD.x*spray;vec[k+1]=V.y*advance+.24+intensity*(.42+Math.random()*2.55);
        vec[k+2]=V.z*advance+SD.z*spray;size[j]=.23+Math.random()*.37;
      }
    }
    point.attributes.position.needsUpdate=point.attributes.life.needsUpdate=true;
    powder.uniforms.scale.value=renderer.getDrawingBufferSize(pixelSize).y*.89;
  };
  snow.clear=()=>{loc.fill(-1e4);size.fill(0);carry=pos=0};
  return snow;
}
