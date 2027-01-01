// 沿用建築外框，依原牆面方向排窗。外觀為示意，不改碰撞、屋頂高度和原有玻璃帶。
function villageDetail(city){
  const clusters=new Map(),group=new THREE.Group(),base=new THREE.MeshLambertMaterial({vertexColors:true});
  group.name='山腳聚落';
  const palette=[0xc3a38a,0xcfd6d8,0x94a4ae,0xe0c8a3,0xc6b9ad,0xbb7658];
  const cap=new THREE.Color(0xf2f6fa);
  for(const o of city){
    const g=o.geometry;
    g.computeBoundingBox();
    const p=g.attributes.position,n=g.attributes.normal,b=g.boundingSphere.center;
    const id=Math.floor(b.x/192)+','+Math.floor(b.z/192);
    if(!clusters.has(id))clusters.set(id,{xyz:[],norm:[],rgb:[],facade:[]});
    const a=clusters.get(id),pair=Array.isArray(o.material);
    const wall=pair?o.material[1].color.clone():o.material.color.clone();
    if(pair&&wall.getHex()===0xe3d9c7)wall.setHex(palette[Math.floor(Math.abs(b.x*13.31+b.z*7.075))%palette.length]);
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i),u=n.getX(i),v=n.getY(i),w=n.getZ(i);
      const flat=Math.abs(v)>.55,paint=flat&&pair?cap:wall;
      a.xyz.push(x,y,z);a.norm.push(u,v,w);
      a.rgb.push(paint.r,paint.g,paint.b);
      a.facade.push(x*w-z*u,g.boundingBox.max.y-y,pair&&!flat?1:0);
    }
  }
  base.onBeforeCompile=s=>{
    s.vertexShader='attribute vec3 facade; varying vec3 vWall;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWall=facade;');
    s.fragmentShader='varying vec3 vWall;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 pos=vWall.xy/vec2(3.65,3.10);
      vec2 fw=max(fwidth(pos),vec2(.0005));
      vec2 panes=abs(fract(pos)-.5);
      vec2 opening=1.-smoothstep(vec2(.22,.235)-fw,vec2(.22,.235)+fw,panes);
      float detail=1.-smoothstep(.18,.56,max(fw.x,fw.y));
      float shade=mix(.64,1.,smoothstep(.0,.76,vWall.y));
      float slats=.96+.04*cos(33.*vWall.y)*(1.-smoothstep(.004,.035,fw.y));
      float bars=smoothstep(.008-fw.x,.008+fw.x,panes.x);
      vec3 glass=mix(vec3(.042,.081,.128),vec3(.19,.32,.414),1.-fract(pos.y))*(.25+.75*bars);
      float win=mix(.18,opening.x*opening.y,detail);
      vec3 wall=mix(diffuseColor.rgb*shade*slats,glass,win);
      wall=mix(vec3(.73,.84,.96),wall,smoothstep(.075,.14,vWall.y));
      diffuseColor.rgb=mix(diffuseColor.rgb,wall,vWall.z);
    `);
  };
  for(const a of clusters.values()){
    const geo=new THREE.BufferGeometry();
    for(const [attr,data] of [['position',a.xyz],['normal',a.norm],['color',a.rgb],['facade',a.facade]]){
      geo.setAttribute(attr,new THREE.Float32BufferAttribute(data,3));
    }
    geo.computeBoundingSphere();
    group.add(new THREE.Mesh(geo,base));
  }
  scene.add(group);
  let was;
  return function showVillage(on){
    if(was!==on){
      was=on;group.visible=on;
      for(const o of city)o.visible=!on;
    }
    if(on)for(const o of group.children){
      const b=o.geometry.boundingSphere;
      o.visible=look||b.center.distanceToSquared(camera.position)<(2150+b.radius)**2;
    }
  };
}
