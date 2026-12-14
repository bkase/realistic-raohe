import * as T from 'three'

// Split the market into neighbourhoods. Distant small parts can disappear
// independently of the shop they belong to. Keep all custom UVs and normals.
export function batch(ctx) {
  const {world,scene,compact} = ctx
  world.updateMatrixWorld(true)
  const tiled = new Map()
  const ranges = []
  const get = (map,key,make) => {
    if (!map.has(key)) map.set(key,make())
    return map.get(key)
  }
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
    const mat=mesh.matrixWorld, x=mat.elements[12], z=mat.elements[14], r=g.boundingSphere.radius*mat.getMaxScaleOnAxis()
    const lit=m.isMeshBasicMaterial
    const lod=compact?(lit?35:r<.105?5.5:r<.34?10:r<1?18:43):
      (r<.095?20:r<.28?36:95)
    // Separate side-street interiors from the sightline down the market.
    const alley=Math.abs(x)>6 && (Math.abs(z+21.5)<2.52?-21.5:Math.abs(z+44.9)<2.52?-44.9:0)
    const section=alley?'alley'+alley:Math.floor((z+4)/(lod>50?22:compact?6:10))
    const key=[section,lod,m.type,m.map?.id,m.normalMap?.id,m.alphaMap?.id,m.bumpMap?.id,m.roughnessMap?.id,m.emissiveMap?.id,m.metalnessMap?.id,m.aoMap?.id,m.envMap?.id,m.transparent,m.opacity,m.side,m.alphaTest,m.blending,m.depthWrite,m.depthTest,m.fog,m.flatShading,m.polygonOffset,mesh.renderOrder,m.wireframe,m.normalScale?.x,m.normalScale?.y,m.bumpScale,m.envMapIntensity].join(',')
    get(tiled,key,()=>({parts:[],lod,alley})).parts.push(mesh)
  })
  const parent = new T.Group()
  parent.name='Raohe • static blocks'
  for(const {parts,lod,alley} of tiled.values()){
    const identical=new Map(),merge=[]
    for(const p of parts){
      const m=p.material
      if (p.geometry.attributes.color || p.matrixWorld.determinant()<0) merge.push(p)
      else get(identical,[p.geometry.id,m.roughness,m.metalness,m.emissive?.getHex(),m.emissiveIntensity].join('/'),()=>[]).push(p)
    }
    function place(mesh) {
      mesh.renderOrder=parts[0].renderOrder
      mesh.matrixAutoUpdate=false
      parent.add(mesh)
      if(mesh.isInstancedMesh) mesh.computeBoundingSphere()
      else if(!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere()
      if(lod<=20 && !mesh.material.isMeshBasicMaterial)mesh.layers.set(1)
      ranges.push({mesh,lod,alley,sphere:mesh.boundingSphere??mesh.geometry.boundingSphere})
    }
    for(const group of identical.values()){
      if(group.length<48){merge.push(...group);continue}
      const mat=group[0].material.clone()
      mat.color.set(0xffffff)
      const mesh=new T.InstancedMesh(group[0].geometry,mat,group.length)
      group.forEach((p,i)=>{mesh.setMatrixAt(i,p.matrixWorld);mesh.setColorAt(i,p.material.color)})
      instances+=group.length
      place(mesh)
    }
    if(!merge.length) continue
    if(merge.length===1) {
      const item=merge[0], mesh=new T.Mesh(item.geometry.clone().applyMatrix4(item.matrixWorld),item.material)
      place(mesh)
      continue
    }
    let nv=0,ni=0,emission=false
    for(const p of merge){
      nv+=p.geometry.attributes.position.count
      ni+=p.geometry.index?.count??p.geometry.attributes.position.count
      emission ||= !!p.material.emissive?.getHex()
    }
    const m=merge[0].material.clone()
    const geo=new T.BufferGeometry()
    function attr(name,size) {
      const a=new T.BufferAttribute(new Float32Array(size*nv),size)
      geo.setAttribute(name,a)
      return a
    }
    const position=attr('position',3),normal=attr('normal',3),uv=attr('uv',2),color=attr('color',3)
    const factors=m.isMeshStandardMaterial?attr('factors',2):null, glow=emission?attr('glow',3):null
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
        if(a.uv) uv.setXY(v,a.uv.getX(i),a.uv.getY(i))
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
    m.color.set(0xffffff); m.vertexColors=true
    m.userData.encoded=!!factors
    m.userData.vertexGlow=!!glow
    place(new T.Mesh(geo,m))
  }
  loose.forEach(o=>parent.attach(o))
  scene.remove(world)
  world.clear()
  scene.add(parent)
  ctx.tick((now,dt,camera)=>{
    for(const b of ranges){
      b.mesh.visible=(!b.alley||Math.abs(camera.position.z-b.alley)<15)
        && b.sphere.center.distanceToSquared(camera.position)<(b.lod+b.sphere.radius)**2
    }
  })
  return {count,instances,batches:parent.children.length}
}
