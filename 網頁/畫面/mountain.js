// 一份玩家狀態，可在原版和新版間即時切換。俯瞰地圖沿用實體樹，避免從高空看到直立樹片。
function mountainGraphics(){
  const city=scene.children.filter(o=>o.isMesh&&o.geometry?.type==='ExtrudeGeometry');
  const wires=scene.children.filter(o=>o.isLine&&o.material?.isLineBasicMaterial);
  for(const o of [...city,...wires])if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();
  const snow=alpineSnow(),forest=alpineForest(),village=villageDetail(city);
  function clear(){
    for(const t of [trA,trB]){
      t.pos.fill(0);for(let i=1;i<t.pos.length;i+=3)t.pos[i]=-1e5;t.mesh.geometry.attributes.position.needsUpdate=true;
    }
    snow.clear();trBroken=true;pPos.fill(-1e5);pLife.fill(0);pGeo.attributes.position.needsUpdate=true;
  }
  function sync(dt){
    const enhanced=panel.hd;
    const active=enhanced&&!look;
    bodyG.visible=!enhanced;boardG.visible=!enhanced&&!SKI;skiG.visible=!enhanced&&SKI;
    person.root.visible=enhanced;
    const shift=R.onSnow?.02+Math.abs(Math.sin(leanVis))*.1:0;
    person.update(panel.held?0:dt,leanVis,crouchVis,armVis,grabVis,faceVis,skidVis,plowVis,pushVis*Math.sin(animT*7),shift,pushVis);
    blob.visible=!lift&&!enhanced;
    snow(active,paused?0:dt);forest(active);refreshTiles();
    village(enhanced);
    for(const o of wires){
      const b=o.geometry.boundingSphere;
      o.visible=!active||b.center.distanceTo(camera.position)-b.radius<920;
    }
    panel.sync();
  }
  return {sync,clear};
}
