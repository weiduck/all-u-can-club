// 室內以雪毯的 UV 計算纖維和水光。沿用原來的滾筒速度、鏡子及透視構造。
function makeStudio(){
  const soft=scene.children.find(a=>a.isHemisphereLight);
  const original={sun:sun.color.clone(),sky:soft.color.clone(),ground:soft.groundColor.clone()};
  const rim=new THREE.DirectionalLight(0xbddfff,1.02);
  rim.position.set(4,3,5);scene.add(rim);
  const pieces=[],newMats=new Map();
  gltf.scene.traverse(o=>{
    if(!o.isMesh||!o.material||!o.material.name)return;
    const src=o.material,n=src.name;
    const metal=['鋼架','不鏽鋼','油壓活塞桿','馬達','鏈條','水管','油壓缸筒'].includes(n);
    const slick=['圍欄透明板','螢幕','地板','急停紅'].includes(n);
    if(!metal&&!slick&&n!=='雪毯')return;
    if(!newMats.has(src)){
      const mat=new THREE.MeshPhongMaterial({
        name:n,color:src.color,map:src.map,emissive:src.emissive,transparent:src.transparent,
        opacity:src.opacity,depthWrite:src.depthWrite,side:src.side,
        specular:metal?0x8393aa:slick?0x44516a:0x202c39,shininess:metal?44:slick?72:26});
      if(n==='雪毯')mat.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
          vec2 threads = vMapUv * vec2(175.,238.);
          vec2 fine=clamp(1.-fwidth(threads)*1.6,0.,1.);
          float ribs=dot(cos(threads*6.28318),fine);
          float wet=.52+.48*sin(36.*vMapUv.y+sin(vMapUv.x*135.));
          diffuseColor.rgb*=vec3(.933,.981,1.04)*(.97+.042*ribs+.042*wet);
        `);
      };
      newMats.set(src,mat);
    }
    pieces.push({o,src,mat:newMats.get(src)});
  });
  let prev=null;
  return function syncStudio(dt){
    const hd=panel.hd,detail=hd&&!xray;
    if(prev!==detail){
      prev=detail;
      for(const p of pieces)p.o.material=detail?p.mat:p.src;
      rim.visible=detail;
      sun.color.copy(original.sun);soft.color.copy(original.sky);soft.groundColor.copy(original.ground);
      if(detail){sun.color.set(0xffefd6);soft.color.set(0xc7defe);soft.groundColor.set(0x9eacbe);}
      soft.intensity=detail?1.67:2;sun.intensity=detail?2.18:2.1;
      trMat.color.set(detail?0x6086a2:0x7f93b4);trMat.opacity=detail?.24:.34;
    }
    person.root.visible=hd;
    bodyG.visible=!hd;boardG.visible=!hd&&!SKI;skiG.visible=!hd&&SKI;
    person.update(panel.held?0:dt,lean,cr,armV,0,Math.max(faceV,!SKI?clamp(skid/1.2,0,1):0),skid,plow,push*Math.sin(animT*7),.012+Math.abs(Math.sin(lean))*.1,push);
  };
}
