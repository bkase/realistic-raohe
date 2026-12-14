import * as T from 'three'

// Split the market into neighbourhoods. Distant small parts can disappear
// independently of the shop they belong to. Keep all custom UVs and normals.
export function batch(ctx) {
  const {world,scene,compact} = ctx
  const lean=ctx.mobile||compact
  world.updateMatrixWorld(true)
  const tiled = new Map()
  const sharedMaterials = new Map()
  const ranges = []
  const get = (map,key,make) => {
    if (!map.has(key)) map.set(key,make())
    return map.get(key)
  }
  const center=new T.Vector3()
  const loose = []
  let count=0, instances=0
  world.traverseVisible(mesh => {
    if (!mesh.isMesh && !mesh.isLine && !mesh.isSprite && !mesh.isPoints) return
    const m=mesh.material, g=mesh.geometry
    if (!mesh.isMesh || mesh.isInstancedMesh || mesh.isSkinnedMesh || Array.isArray(m) ||
        m.isShaderMaterial || m.onBeforeCompile!==T.Material.prototype.onBeforeCompile ||
        m.isMeshPhysicalMaterial || g.attributes.tangent || !g.attributes.position || g.attributes.color?.itemSize===4) {
      loose.push(mesh)
      return
    }
    count++
    if (!g.boundingSphere) g.computeBoundingSphere()
    // Curves and facade pieces can have world-space vertices on an
    // identity transform. Classify the centre of the part, not its pivot.
    const mat=mesh.matrixWorld
    const {x,y,z}=center.copy(g.boundingSphere.center).applyMatrix4(mat)
    const r=g.boundingSphere.radius*mat.getMaxScaleOnAxis()
    const lit=m.isMeshBasicMaterial
    const lod=compact?(lit?28:r<.105?4:r<.34?8:r<1?14:36):
      ctx.mobile?(lit?54:r<.105?6:r<.31?12:r<.68?25:54):
      (lit?74:r<.105?8:r<.29?17:r<.59?33:72)
    // Separate side-street interiors and side zones from the sightline down the market.
    const alley=Math.abs(x)>6 && (Math.abs(z+21.5)<2.52?-21.5:Math.abs(z+44.9)<2.52?-44.9:0)
    // Keep both flanks of the forecourt out of the central street batches.
    // A lamp on the opposite block can otherwise expand a box by 40 m.
    const zone=alley?'alley':x>6.7 && z>-9.5?'temple':
      x< -6.7 && z>-9.5?'west':z>13.5 && y<14?'bade':''
    const section=alley?'alley'+alley:(zone?zone+Math.floor((z+4)/14):Math.floor((z+4)/(lod>50?18:compact||lod<10?6:10)))
    const matKey=[m.type,m.map?.id,m.normalMap?.id,m.alphaMap?.id,m.bumpMap?.id,m.roughnessMap?.id,m.emissiveMap?.id,m.metalnessMap?.id,m.aoMap?.id,m.envMap?.id,m.transparent,m.opacity,m.side,m.alphaTest,m.blending,m.depthWrite,m.depthTest,m.fog,m.flatShading,m.polygonOffset,m.wireframe,m.normalScale?.x,m.normalScale?.y,m.bumpScale,m.envMapIntensity,!!m.userData?.refract,!!m.forceSinglePass].join(',')
    const key=[section,lod,mesh.renderOrder,matKey].join(',')
    get(tiled,key,()=>({parts:[],lod,alley,zone,matKey})).parts.push(mesh)
  })
  const parent = new T.Group()
  parent.name='Raohe • static blocks'
  for(const {parts,lod,alley,zone,matKey} of tiled.values()){
    const identical=new Map(),merge=[]
    for(const p of parts){
      const m=p.material
      if (p.geometry.attributes.color || p.matrixWorld.determinant()<0) merge.push(p)
      else get(identical,[p.geometry.id,m.roughness,m.metalness,m.emissive?.getHex(),m.emissiveIntensity].join('/'),()=>[]).push(p)
    }
    function place(mesh, hasEmissive) {
      mesh.renderOrder=parts[0].renderOrder
      mesh.matrixAutoUpdate=false
      mesh.matrixWorldAutoUpdate=false
      parent.add(mesh)
      if(mesh.isInstancedMesh) {
        mesh.computeBoundingSphere()
        mesh.computeBoundingBox()
      } else {
        mesh.geometry.computeBoundingSphere()
        mesh.geometry.computeBoundingBox()
      }
      if(lean && lod<=8)mesh.userData.fine=true
      if((lod<=17 && !mesh.material.isMeshBasicMaterial) || (lean && lod<10)) mesh.layers.set(1)
      else if(!compact && lod<=36 && !mesh.material.isMeshBasicMaterial && !hasEmissive && !mesh.material.userData?.refract) mesh.layers.set(5)
      const box=mesh.isInstancedMesh?mesh.boundingBox:mesh.geometry.boundingBox
      const sphere=mesh.isInstancedMesh?mesh.boundingSphere:mesh.geometry.boundingSphere
      let minX,maxX,minY,maxY,minZ,maxZ
      if(box && !box.isEmpty()) {
        minX=box.min.x; maxX=box.max.x
        minY=box.min.y; maxY=box.max.y
        minZ=box.min.z; maxZ=box.max.z
      } else if(sphere) {
        const c=sphere.center, sr=sphere.radius
        minX=c.x-sr; maxX=c.x+sr
        minY=c.y-sr; maxY=c.y+sr
        minZ=c.z-sr; maxZ=c.z+sr
      } else {
        minX=maxX=minY=maxY=minZ=maxZ=0
      }
      ranges.push({
        mesh,lod,alley,zone,box,active:true,
        scalable:!mesh.material.isMeshBasicMaterial && !hasEmissive && lod<=40,
        minX,maxX,minY,maxY,minZ,maxZ
      })
    }
    for(const group of identical.values()){
      if(group.length<48){merge.push(...group);continue}
      const mat=group[0].material.clone()
      mat.color.set(0xffffff)
      const mesh=new T.InstancedMesh(group[0].geometry,mat,group.length)
      group.forEach((p,i)=>{mesh.setMatrixAt(i,p.matrixWorld);mesh.setColorAt(i,p.material.color)})
      instances+=group.length
      place(mesh,!!mat.emissive?.getHex())
    }
    if(!merge.length) continue
    if(merge.length===1) {
      const item=merge[0], mesh=new T.Mesh(item.geometry.clone().applyMatrix4(item.matrixWorld),item.material)
      place(mesh,!!item.material.emissive?.getHex())
      continue
    }
    let nv=0,ni=0,emission=false
    for(const p of merge){
      nv+=p.geometry.attributes.position.count
      ni+=p.geometry.index?.count??p.geometry.attributes.position.count
      emission ||= !!p.material.emissive?.getHex()
    }
    const baseMat=merge[0].material
    const geo=new T.BufferGeometry()
    function attr(name,size) {
      // World coordinates keep their precision, including at the far end
      // of the street. Pack material channels on memory-limited devices.
      const n=size*nv
      const a=!lean||name==='position'?new T.BufferAttribute(new Float32Array(n),size):
        name==='normal'?new T.BufferAttribute(new Int8Array(n),size,true):
        name==='factors'?new T.BufferAttribute(new Uint8Array(n),size,true):
        new T.Float16BufferAttribute(n,size)
      geo.setAttribute(name,a)
      return a
    }
    const position=attr('position',3),normal=attr('normal',3),color=attr('color',3)
    const mapped=baseMat.map||baseMat.normalMap||baseMat.bumpMap||baseMat.alphaMap||
      baseMat.emissiveMap||baseMat.roughnessMap||baseMat.metalnessMap||baseMat.aoMap
    const uv=mapped||baseMat.userData.refract?attr('uv',2):null
    const factors=baseMat.isMeshStandardMaterial?attr('factors',2):null, glow=emission?attr('glow',3):null
    const idx=nv<65535?new Uint16Array(ni):new Uint32Array(ni)
    let v=0,t=0
    const vec=new T.Vector3(),nmat=new T.Matrix3()
    for(const obj of merge){
      const {geometry:g,material:pm,matrixWorld:mw}=obj
      if (!g.attributes.normal) g.computeVertexNormals()
      const a=g.attributes, vc=pm.vertexColors && a.color, c=pm.color, e=pm.emissive, l=pm.emissiveIntensity
      nmat.getNormalMatrix(mw)
      const start=v,flip=mw.determinant()<0
      for(let i=0;i<a.position.count;i++,v++){
        vec.fromBufferAttribute(a.position,i).applyMatrix4(mw)
        position.setXYZ(v,vec.x,vec.y,vec.z)
        vec.fromBufferAttribute(a.normal,i).applyNormalMatrix(nmat)
        normal.setXYZ(v,vec.x,vec.y,vec.z)
        if(uv && a.uv) uv.setXY(v,a.uv.getX(i),a.uv.getY(i))
        if(vc) color.setXYZ(v,c.r*vc.getX(i),c.g*vc.getY(i),c.b*vc.getZ(i))
        else color.setXYZ(v,c.r,c.g,c.b)
        if(factors) factors.setXY(v,pm.roughness,pm.metalness)
        if(glow) glow.setXYZ(v,e.r*l,e.g*l,e.b*l)
      }
      const count=g.index?.count??a.position.count
      for(let i=0;i<count;i++){
        const j=flip ? (i%3===1?i+1:i%3===2?i-1:i) : i
        idx[t++]=start+(g.index?g.index.getX(j):j)
      }
    }
    geo.setIndex(new T.BufferAttribute(idx,1))
    const sharedKey=[matKey,!!factors,!!glow,compact?baseMat.roughness:0,compact?baseMat.metalness:0].join('|')
    const m=get(sharedMaterials,sharedKey,()=>{
      const cloned=baseMat.clone()
      cloned.color.set(0xffffff)
      cloned.vertexColors=true
      cloned.userData.encoded=!!factors
      cloned.userData.vertexGlow=!!glow
      cloned.userData.refract=!!baseMat.userData?.refract
      return cloned
    })
    place(new T.Mesh(geo,m),emission||!!baseMat.emissive?.getHex())
  }
  loose.forEach(o=>parent.attach(o))
  scene.remove(world)
  world.clear()
  scene.add(parent)
  parent.matrixAutoUpdate=false
  parent.updateMatrixWorld(true)
  if(!loose.length) parent.matrixWorldAutoUpdate=false
  // Three checks a sphere per draw. For the 18 m long shopfront strips the
  // sphere often encloses the camera even with the whole strip behind it.
  const frustum=new T.Frustum(),pv=new T.Matrix4()
  ctx.cullBlocks=view=>{
    frustum.setFromProjectionMatrix(pv.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse))
    for(const b of ranges){
      b.mesh.visible=b.active && view.layers.test(b.mesh.layers) && (!b.box || frustum.intersectsBox(b.box))
    }
  }
  ctx.tick((now,dt,camera)=>{
    const perf=ctx.perf, lodScale=perf?.lodScale??1, zoneScale=perf?.zoneScale??1
    const cx=camera.position.x, cy=camera.position.y, cz=camera.position.z
    const alleyRange=14*zoneScale
    const inStreet=Math.abs(cx)<=4.5
    const hideTemple=cz<-11 && cx<5.5
    const hideBade=cz<-14
    for(let i=0;i<ranges.length;i++){
      const b=ranges[i]
      if(b.zone){
        if((b.alley && Math.abs(cz-b.alley)>=alleyRange && inStreet) ||
            (b.zone==='temple' && hideTemple) || (b.zone==='west' && cz< -11 && cx> -5.5) ||
            (b.zone==='bade' && hideBade)){
          b.active=b.mesh.visible=false
          continue
        }
      }
      const dx=cx<b.minX?b.minX-cx:cx>b.maxX?cx-b.maxX:0
      const dy=cy<b.minY?b.minY-cy:cy>b.maxY?cy-b.maxY:0
      const dz=cz<b.minZ?b.minZ-cz:cz>b.maxZ?cz-b.maxZ:0
      const effLod=b.scalable?b.lod*lodScale:b.lod
      b.active=b.mesh.visible=(dx*dx+dy*dy+dz*dz)<effLod*effLod
    }
  })
  return {count,instances,batches:parent.children.length}
}
