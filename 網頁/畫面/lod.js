// 原始格距在滑手身邊保留，遠處按 4 格取樣。各塊邊緣保留所有格點，防止破縫。
function splitMountain(terrain,geo){
  const group=new THREE.Group(),parts=[],pos=geo.attributes.position;
  const block=96;
  function mesh(index,box){
    const part=new THREE.BufferGeometry();
    part.setIndex(new THREE.BufferAttribute(new Uint32Array(index),1));
    part.attributes={...geo.attributes};part.boundingSphere=box;
    const m=new THREE.Mesh(part,terrMat);group.add(m);return m;
  }
  for(let y=0;y<ny-1;y+=block)for(let x=0;x<nx-1;x+=block){
    const hi=[],lo=[],x1=Math.min(x+block,nx-1),y1=Math.min(y+block,ny-1);
    let bottom=1e6,top=0;
    for(let j=y;j<=y1;j++)for(let i=x;i<=x1;i++){
      const a=j*nx+i,h=pos.getY(a);bottom=Math.min(bottom,h);top=Math.max(top,h);
      if(i<x1&&j<y1)hi.push(a,a+1,a+1+nx,a,a+nx+1,a+nx);
    }
    for(let j=y;j<y1;j+=4)for(let i=x;i<x1;i+=4){
      const a=j*nx+i,dx=Math.min(4,x1-i),dy=Math.min(4,y1-j);
      const b=a+dx,d=a+nx*dy,e=d+dx;
      if(dx<2||dy<2){
        for(let sy=0;sy<dy;sy++)for(let sx=0;sx<dx;sx++){
          const q=a+sx+sy*nx;lo.push(q,q+1,q+nx+1,q,q+nx+1,q+nx);}
      }else if(i===x||j===y||i+dx===x1||j+dy===y1){
        const mid=a+(dx>>1)+(dy>>1)*nx;
        for(const [q,step,n] of [[a,1,dx],[b,nx,dy],[e,-1,dx],[d,-nx,dy]]){
          const full=(step===1&&j===y)||(step===nx&&i+dx===x1)||(step===-1&&j+dy===y1)||(step===-nx&&i===x);
          if(full)for(let k=0;k<n;k++)lo.push(mid,q+step*k,q+step*(k+1));else lo.push(mid,q,q+step*n);
        }
      }else lo.push(a,b,e,a,e,d);
    }
    const px=XMIN+(x+x1)*STEP*.5,pz=-YMIN-(y+y1)*STEP*.5,r=Math.hypot((x1-x)*STEP*.5,(y1-y)*STEP*.5);
    const box=new THREE.Sphere(V3(px,(bottom+top)*.5,pz),Math.hypot(r,(top-bottom)*.5)+.1);
    parts.push({px,pz,r,near:mesh(hi,box),far:mesh(lo,box)});
  }
  scene.add(group);
  return function terrainTiles(){
    const visible=!look&&!lift&&terrain.material!==terrMat;
    terrain.visible=!visible;group.visible=visible;
    if(!visible)return;
    for(const item of parts){
      const near=Math.hypot(item.px-camera.position.x,item.pz-camera.position.z)<item.r+125;
      item.near.visible=near;item.far.visible=!near;
      item.near.material=item.far.material=terrain.material;item.near.receiveShadow=true;
    }
  };
}
