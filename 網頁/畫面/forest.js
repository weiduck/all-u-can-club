// 同一組樹幹座標。滑行才用帶透空的冷杉，地圖保留公開版。
function alpineForest(){
  let seed=3349;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const atlas=document.createElement('canvas');atlas.width=1280;atlas.height=512;
  const g=atlas.getContext('2d');
  g.lineCap='round';
  function line(x,y,X,Y,w,color){
    g.strokeStyle=color;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();
  }
  // 每一枝先畫深色葉群，再以頂層覆雪。種子固定，重開不換樹形。
  for(let t=0;t<5;t++){
    g.save();g.translate(t*256,0);
    const ice=t>=3;
    line(127,503,128,260,12,'#50464b');line(131,502,130,256,3,'#a29998');
    line(128,420,129,17,5,'#29343e');
    const tiers=ice?32:25,base=410+rnd()*54;
    for(let j=tiers-1;j>=0;j--){
      const f=j/tiers,y=16+base*f,w=6+Math.pow(f,.76)*(t===1?86:106);
      for(let a=0;a<5;a++){
        const s=(a%2?1:-1),width=w*(.67+rnd()*.36)*(a<2?1:a===4?.22:.59);
        const y0=y+rnd()*18,down=7+width*(.16+.36*rnd())+a*3;
        const x0=126+6*rnd(),x1=x0+width*s;
        const lit=rnd()*.45+(s>0?.3:0);
        const leaf=ice?'#506581':lit>.48?'#284959':'#142d3d';
        line(x0,y0,x1,y0+down,3.4,leaf);
        const count=7+Math.floor(width*.18),cover=ice?.96:t===2?.44:.72;
        for(let b=0;b<count;b++){
          const u=b/count,x=x0+s*width*u,yy=y0+down*Math.pow(u,.88);
          const size=(.56+.58*rnd())*(1.25-u*.63)*Math.min(18,w*.46);
          line(x,yy,x+s*size*.36,yy+size*1.28,ice?8:4,leaf);
          for(let k=0;k<4;k++)line(x,yy+1,x+s*size*rnd(),yy+size*(.58+rnd()),1+rnd()*2.5,leaf);
          if(rnd()>cover)continue;
          const l=lit+.3*rnd()+u*.26;
          const shade=l>.9?'#fdf7ed':l>.64?'#dce6f2':l>.38?'#afc5df':'#8ca7c9';
          const radius=ice?size*.82:size*.52;
          line(x,yy-1,x+s*radius,yy+radius*.87,radius+2,'#6989ad');
          line(x,yy-radius*.31,x+s*radius,yy+radius*.42,radius+1,shade);
          if(l>.77)line(x,yy-radius*.6,x+s*radius*.68,yy-radius*.2,radius*.46+.3,'#fffefa');
        }
      }
    }
    g.restore();
  }
  const texture=cvTex(atlas);texture.colorSpace=THREE.SRGBColorSpace;
  const group=new THREE.Group();scene.add(group);
  const facing={value:new THREE.Vector3()},lim={value:2250},fogColor={value:new THREE.Color(0xc3d6ec)};
  const forestMat=new THREE.ShaderMaterial({
    uniforms:{atlas:{value:texture},right:facing,limit:lim,mist:fogColor},
    vertexShader:`
      attribute vec4 tree;
      attribute vec3 variety;
      uniform vec3 right;
      varying vec2 treeUV;
      varying vec2 depthTint;
      void main(){
        vec3 p=tree.xyz+right*position.x*variety.y*tree.w;
        p.y+=position.y*tree.w;
        vec4 mv=viewMatrix*vec4(p,1.);
        depthTint=vec2(-mv.z,variety.z);
        treeUV=vec2((uv.x*.975+.0125+variety.x)*.2,uv.y);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      uniform sampler2D atlas;
      uniform vec3 mist;
      uniform float limit;
      varying vec2 treeUV;
      varying vec2 depthTint;
      void main(){
        vec4 c=texture2D(atlas,treeUV);
        float d=depthTint.x;
        if(c.a<mix(.51,.22,smoothstep(40.,450.,d)) || d>limit)discard;
        float haze=1.-exp(-d*.00097);
        vec3 col=c.rgb*depthTint.y;
        col=mix(col,mist,haze);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,side:THREE.DoubleSide});
  const bins=new Map(),sz=230;
  for(let i=0;i<NT;i++){
    const k=Math.floor((tX[i]-XMIN)/sz)+Math.floor((tZ[i]-ZMIN)/sz)*64;
    if(!bins.has(k))bins.set(k,[]);
    bins.get(k).push(i);
  }
  const widths=new Float32Array(NT),types=new Uint8Array(NT),heights=new Float32Array(NT);
  const quad=new THREE.PlaneGeometry(1,1).translate(0,.5,0);
  for(const [k,ids] of bins){
    const geo=new THREE.InstancedBufferGeometry(),n=ids.length;
    geo.index=quad.index;geo.attributes={...quad.attributes};geo.instanceCount=n;
    const trees=new Float32Array(n*4),variation=new Float32Array(n*3);
    let lo=1e5,hi=-1e5;
    ids.forEach((i,j)=>{
      const r=hash2(i,92),alt=cur==='zao'?sstep(1280,1650,tY[i]):0;
      const type=types[i]=r<alt*.68?3+(i%2):Math.floor(hash2(i,2)*3);
      const h=heights[i]=tHh[i]*(.90+.2*hash2(i,93))*(cur==='hehuan'?.61:1);
      const w=widths[i]=((cur==='hehuan'?.6:.39)+.2*hash2(i,27))*(type>=3?.92:1);
      trees.set([tX[i],tY[i]-.6,tZ[i],h],j*4);
      variation.set([type,w,.62+.46*hash2(i,74)],j*3);
      lo=Math.min(lo,tY[i]);hi=Math.max(hi,tY[i]+h);
    });
    geo.setAttribute('tree',new THREE.InstancedBufferAttribute(trees,4));
    geo.setAttribute('variety',new THREE.InstancedBufferAttribute(variation,3));
    const x=XMIN+(k%64+.5)*sz,z=ZMIN+(Math.floor(k/64)+.5)*sz;
    geo.boundingSphere=new THREE.Sphere(V3(x,(lo+hi)*.5,z),Math.hypot(sz*.71,(hi-lo)*.5)+12);
    const o=new THREE.Mesh(geo,forestMat);group.add(o);
  }
  // 近樹投影沿地面取樣。使用樹幹索引，只重算相機附近小範圍。
  const maxTrees=215,rows=9,n=maxTrees*rows*2;
  const xyz=new Float32Array(n*3),uv=new Float32Array(n*2),idx=[];
  for(let j=0;j<maxTrees;j++)for(let k=0;k<rows-1;k++){
    const a=(j*rows+k)*2;idx.push(a,a+1,a+2,a+2,a+1,a+3);
  }
  const shadowGeo=new THREE.BufferGeometry();shadowGeo.setIndex(idx);
  shadowGeo.setAttribute('position',new THREE.BufferAttribute(xyz,3));
  shadowGeo.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  const shade=new THREE.Mesh(shadowGeo,new THREE.ShaderMaterial({
    uniforms:{atlas:{value:texture}},transparent:true,depthWrite:false,side:THREE.DoubleSide,
    polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,forceSinglePass:true,
    vertexShader:`varying vec2 v; varying float z;
      void main(){v=uv;vec4 mv=modelViewMatrix*vec4(position,1.);z=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`uniform sampler2D atlas; varying vec2 v; varying float z;
      void main(){float a=texture2D(atlas,v,1.8).a;
        gl_FragColor=vec4(.18,.32,.56,a*.30*(1.-smoothstep(16.,64.,z)));}`}));
  shade.frustumCulled=false;group.add(shade);
  const lastPos=V3(1e7,0,0);
  function nearby(){
    if(lastPos.distanceToSquared(P)<18)return;
    lastPos.copy(P);
    const col=Math.floor((P.x-XMIN)/CS),row=Math.floor((P.z-ZMIN)/CS);
    const nearest=[];
    for(let a=Math.max(0,row-9);a<=Math.min(GH-1,row+9);a++)
      for(let b=Math.max(0,col-9);b<=Math.min(GW-1,col+9);b++){
        const k=a*GW+b;
        for(let j=cellStart[k];j<cellStart[k+1];j++){
          const i=cellIdx[j],dx=tX[i]-P.x,dz=tZ[i]-P.z,ds=dx*dx+dz*dz;
          if(ds<82*82)nearest.push([ds,i]);
        }}
    nearest.sort((a,b)=>a[0]-b[0]);
    const count=Math.min(maxTrees,nearest.length);
    for(let j=0;j<count;j++){
      const i=nearest[j][1],height=heights[i];
      terrainG(tX[i],tZ[i],_g);
      const d=height/Math.max(.31,SUN.y-SUN.x*_g.x-SUN.z*_g.z);
      for(let k=0;k<rows;k++)for(let side=0;side<2;side++){
        const f=k/(rows-1),w=(side-.5)*widths[i]*height;
        const x=tX[i]-SUN.x*d*f+SUN.z*w,z=tZ[i]-SUN.z*d*f-SUN.x*w;
        const b=(j*rows+k)*2+side;
        xyz[b*3]=x;xyz[b*3+1]=terrainH(x,z)+.038;xyz[b*3+2]=z;
        uv[b*2]=(types[i]+.01+.98*side)/5;uv[b*2+1]=f;
      }
    }
    shadowGeo.attributes.position.needsUpdate=shadowGeo.attributes.uv.needsUpdate=true;
    shadowGeo.setDrawRange(0,count*6*(rows-1));
  }
  return function syncForest(active){
    group.visible=active;
    if(!active)return;
    for(const tile of tiles)tile.hi.visible=tile.lo.visible=false;
    camera.updateMatrixWorld();facing.value.setFromMatrixColumn(camera.matrixWorld,0);facing.value.y=0;facing.value.normalize();
    lim.value=qLevel===3?1500:3000;
    for(const o of group.children)if(o!==shade){
      const s=o.geometry.boundingSphere;
      o.visible=s.center.distanceTo(camera.position)<lim.value+s.radius;
    }
    nearby();
  };
}
