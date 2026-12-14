import * as T from 'three'

// Move a short-range radiance probe through the market. Keep the two last
// complete captures for interpolation and write one new face at a time.
// This gives the steel and glass a view of signs behind the photographer.
export function streetProbe(ctx,renderer) {
  const size=192
  const cubemap=()=>new T.WebGLCubeRenderTarget(size,{
    type:T.HalfFloatType,minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true
  })
  let previous=cubemap(),current=cubemap(),writing=cubemap()
  const rig=new T.CubeCamera(.12,19,writing)
  rig.coordinateSystem=renderer.coordinateSystem
  rig.updateCoordinateSystem()
  const {uPreviousShop,uCurrentShop,uLastCenter,uCenter,uShopFade}=ctx.history
  // Include reflective machines, windows, lights and the sky. Neither floor
  // nor rain have been attached yet. Exclude bolts and other small parts.
  ctx.scene.traverse(o=>{
    if(o.isMesh && o.layers.isEnabled(0))o.layers.enable(4)
  })
  const floor=new T.Mesh(new T.PlaneGeometry(120,160),new T.MeshBasicMaterial({color:0x2b2829}))
  floor.rotation.x=-Math.PI/2
  floor.position.z=-30
  floor.layers.set(4)
  ctx.scene.add(floor)
  floor.updateMatrixWorld(true)
  floor.matrixAutoUpdate=false
  floor.matrixWorldAutoUpdate=false
  const pending=new T.Vector3()
  let face=0,ready=false,progress=0,jumping=false
  return function step(camera,dt,busy=false){
    const eye=camera.position
    const ref=jumping?pending:uCenter.value
    const distance=Math.hypot(eye.x-ref.x,eye.z-ref.z)
    const triggerDist=ctx.perf?.probeDist??.8
    const jumped=distance>5 || !ready
    if(ready){
      progress=Math.min(1,progress+dt*6.2)
      uShopFade.value.set(1,progress*progress*(3-2*progress))
    }
    if(jumped){
      face=0
      jumping=ready
    }
    if(busy && ready && !jumping)return
    if(!face){
      if(!jumped && !jumping && (distance<triggerDist || progress<1))return
      // Keep the probe at counter height even when looking into puddles.
      pending.copy(eye)
      pending.y=Math.max(.87,pending.y-.13)
      rig.position.copy(pending)
      rig.updateMatrixWorld()
    }
    const lastWeight=uShopFade.value.y
    const history=ctx.history.uHistoryValid
    const showHistory=history.value
    const passMode=ctx.perf?.uPassMode
    uShopFade.value.set(0,0)
    history.value=0
    if(passMode)passMode.value=2
    const end=!ready?6:jumping?Math.min(6,face+Math.max(1,ctx.perf?.probeJumpFaces??2)):face+1
    while(face<end){
      const lens=rig.children[face]
      lens.layers.set(4)
      writing.texture.generateMipmaps=face===5
      renderer.setRenderTarget(writing,face)
      renderer.render(ctx.scene,lens)
      face++
    }
    renderer.setRenderTarget(null)
    if(passMode)passMode.value=0
    history.value=showHistory
    uShopFade.value.set(1,lastWeight)
    if(face===6){
      const spare=previous
      previous=current
      current=writing
      writing=spare
      uLastCenter.value.copy(uCenter.value)
      uCenter.value.copy(pending)
      uPreviousShop.value=previous.texture
      uCurrentShop.value=current.texture
      progress=(jumped || jumping)?1:0
      uShopFade.value.y=progress
      jumping=false
      face=0
      ready=true
    }
  }
}

export const reflectionGLSL=`
uniform samplerCube uPreviousShop,uCurrentShop;
uniform vec3 uLastCenter,uCenter;
uniform vec2 uShopFade;
vec3 probeRay(vec3 surface,vec3 dir,vec3 center) {
  // Approximate the first intersection with the nearby counter, frontage or
  // canopy. Parallax is important at arm's length and fades out in the plaza.
  float covered=smoothstep(.3,3.5,-center.z)*(1.-smoothstep(3.,6.,abs(center.x)));
  vec3 extent=mix(vec3(6.3,5.8,6.),vec3(2.45,1.95,4.4),covered);
  vec3 boundary=center+sign(dir)*extent;
  if(dir.y<0.)boundary.y=0.;
  vec3 reach=(boundary-surface)/(dir+vec3(.00001));
  float travel=clamp(min(reach.x,min(reach.y,reach.z)),.85,7.);
  return dir+(surface-center)/travel;
}
vec3 shopLight(vec3 surface,vec3 dir,float rough) {
  float lod=clamp(log2(1.+rough*rough*132.),0.,6.9);
  vec3 fresh=textureLod(uCurrentShop,probeRay(surface,dir,uCenter),lod).rgb;
  if(uShopFade.y>.999)return fresh;
  vec3 older=textureLod(uPreviousShop,probeRay(surface,dir,uLastCenter),lod).rgb;
  return mix(older,fresh,uShopFade.y);
}
`
