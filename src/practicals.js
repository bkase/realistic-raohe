import * as T from 'three'

// A cell's four brightest visible luminaires. The grid carries the low-frequency
// diffuse component. Near the camera we also evaluate individual emitters so
// highlights move independently across metal, wet ceramic and plastic.
export function luminaireGrid(ctx,w,h,d){
  const weights=new Float32Array(w*h*d*4)
  const ids=new Uint16Array(weights.length)
  const source=new Float32Array((ctx.lamps.length+1)*8)
  const fixtures=[]
  for(const [i,lamp] of ctx.lamps.entries()){
    const {x,y,z,color,power,radius}=lamp
    const c=new T.Color(color)
    const scale=power*(lamp.fixture?1.57:1.)
    source.set([x,y,z,radius,c.r*scale,c.g*scale,c.b*scale,0],(i+1)*8)
    if(lamp.fixture) fixtures.push({...lamp,index:i+1,slot:-1,age:0})
  }
  const table=new T.DataTexture(source,2,ctx.lamps.length+1,T.RGBAFormat,T.FloatType)
  table.needsUpdate=true
  const cluster=new T.Data3DTexture(ids,w,h,d)
  cluster.type=T.HalfFloatType
  cluster.format=T.RGBAFormat
  cluster.needsUpdate=true
  function insert(cell,light,weight){
    const start=4*cell
    if(weight<=weights[start+3])return
    let j=start+3
    while(j>start && weight>weights[j-1]){
      weights[j]=weights[j-1];ids[j]=ids[j-1];j--
    }
    ids[j]=T.DataUtils.toHalfFloat(light+1)
    weights[j]=weight
  }
  ctx.fixtures=fixtures
  // Interpolate an irradiance threshold along with the directional field.
  // Lamps that are about to leave the list fade into the diffuse solution.
  const threshold=()=>{
    const cutoff=new Float32Array(w*h*d)
    for(let i=0;i<cutoff.length;i++)cutoff[i]=weights[4*i+3]
    return cutoff
  }
  return {insert,threshold,uniforms:{uLuminaires:{value:table},uCluster:{value:cluster},uShade:{value:null}}}
}

// Cache a perspective depth view for each nearby pendant or fluorescent lamp.
// Refresh one tile per frame, prioritizing newly visible and nearby fixtures.
export function shadowCache(ctx,renderer) {
  const {scene,fixtures,grid}=ctx,side=4,edge=ctx.mobile?256:448
  const tiles=new Array(side*side).fill(null)
  const size=side*edge
  const depth=new T.DepthTexture(size,size,T.UnsignedIntType)
  depth.minFilter=depth.magFilter=T.LinearFilter
  depth.compareFunction=T.LessEqualCompare
  const target=new T.WebGLRenderTarget(size,size,{format:T.RedFormat,depthTexture:depth})
  target.scissorTest=true
  grid.uShade.value=depth
  const table=grid.uLuminaires.value
  const cam=new T.PerspectiveCamera(122,1,.105,7.45)
  cam.rotation.x=-Math.PI/2
  cam.layers.set(3)
  const mat=new T.MeshDepthMaterial({side:T.DoubleSide,colorWrite:false})
  scene.traverse(o=>{
    if(!o.isMesh || o.material.transparent || o.material.isShaderMaterial || !o.material.depthWrite)return
    if(o.matrixAutoUpdate===false){
      const box=o.isInstancedMesh
        ?(o.boundingBox||(o.computeBoundingBox(),o.boundingBox))
        :(o.geometry.boundingBox||(o.geometry.computeBoundingBox(),o.geometry.boundingBox))
      if(box && !box.isEmpty() && box.min.y>6.2)return
      if(ctx.mobile && o.userData.fine)return
    }
    o.layers.enable(3)
  })
  const firstFree=()=>tiles.indexOf(null)
  let frame=0,lastRefresh=0
  function update(camera){
    frame++
    const eye=camera.position
    let next=null,best=0,tableDirty=false,assignedNew=false
    for(const f of fixtures){
      const d2=(f.x-eye.x)**2+(f.z-eye.z)**2
      f.dist=d2
      if(f.slot!==-1 && d2>41){
        tiles[f.slot]=null;f.slot=-1
        table.image.data[f.index*8+7]=0;tableDirty=true
      }
      if(d2>=36)continue
      const age=f.slot===-1?90:frame-f.age
      const priority=age/(2.1+d2)
      if(priority>best){next=f;best=priority}
    }
    if(!next){if(tableDirty)table.needsUpdate=true;return false}
    if(next.slot===-1){
      let slot=firstFree()
      if(slot<0){
        let far=next.dist+1
        for(let i=0;i<tiles.length;i++){
          if(tiles[i].dist>far){far=tiles[i].dist;slot=i}
        }
        if(slot<0) {
          // All tiles are closer. Refresh a moving shadow instead.
          next=tiles.reduce((a,b)=>(frame-a.age)/(2+a.dist)>(frame-b.age)/(2+b.dist)?a:b)
        }else{
          table.image.data[tiles[slot].index*8+7]=0
          tiles[slot].slot=-1
        }
      }
      if(slot>=0) {
        tiles[slot]=next;next.slot=slot
        table.image.data[next.index*8+7]=slot+1;tableDirty=true;assignedNew=true
      }
    }
    if(tableDirty)table.needsUpdate=true
    // Once the street is cached, only fans and bubbles still move inside
    // the cones. Reserve full-rate draws for previously unseen fixtures.
    if(!assignedNew && (frame-lastRefresh<(ctx.perf?.shadowRefresh??12) || next.dist>=36))return false
    next.age=frame
    cam.position.set(next.x,next.y,next.z)
    target.viewport.set(next.slot%side*edge,Math.floor(next.slot/side)*edge,edge,edge)
    target.scissor.copy(target.viewport)
    const background=scene.background
    scene.background=null
    scene.overrideMaterial=mat
    const prevAutoClear=renderer.autoClear
    renderer.autoClear=false
    renderer.setRenderTarget(target)
    renderer.clearDepth()
    renderer.render(scene,cam)
    renderer.setRenderTarget(null)
    renderer.autoClear=prevAutoClear
    scene.overrideMaterial=null
    scene.background=background
    lastRefresh=frame
    return true
  }
  return update
}

export const lampsGLSL=`
uniform highp sampler3D uCluster;
uniform highp sampler2D uLuminaires;
uniform highp sampler2DShadow uShade;
float castShadow(vec3 toLight,float tile,float nl,float soft){
  if(tile<.5 || toLight.y<.115)return 1.;
  vec2 q=vec2(-toLight.x,toLight.z)*.277154/toLight.y;
  float edge=max(abs(q.x),abs(q.y));
  if(edge>.49)return 1.;
  vec2 uv=(q+.5+vec2(mod(tile-1.,4.),floor((tile-1.)*.25)))*.25;
  float z=1.014295-.106501/max(.106,toLight.y-.005-.012*(1.-nl));
  if(soft>.5){
    vec2 k=vec2(.000516,.000236);
    float a=texture(uShade,vec3(uv+k,z))+texture(uShade,vec3(uv-k,z))
      +texture(uShade,vec3(uv+vec2(-k.y,k.x),z))+texture(uShade,vec3(uv+vec2(k.y,-k.x),z));
    return mix(.085+.22875*a,1.,smoothstep(.375,.49,edge));
  }
  float a=texture(uShade,vec3(uv,z));
  return mix(.085+.915*a,1.,smoothstep(.375,.49,edge));
}
`
