import * as T from 'three'
import { asset } from './assets.js'
import { dining } from './layout.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { crowdProps } from './crowd-props.js'

const {sin,cos,PI} = Math
const tau=PI*2
const smooth = T.MathUtils.smoothstep
const clamp = T.MathUtils.clamp
const coatColors = [0x434659,0x231e27,0x463a34,0x816c63,0x966343,0xb9a78e,0x4b655e,0xf1eee9,0x423e4a,
  0x856564,0xd5b3a2,0xba4848,0x824849,0x456496,0x677c91,0x988da1,0x3c494c,0xb4a897]
const canopies = [0x252028,0x27324a,0x212631,0x384360,0x394c62,0x244643,0xd44936,0x8a263d,
  0xe5bf8d,0xb5c3cf,0x393047,0x635c86,0x31586f,0x95717a,0x26272a,0x6898a8]
const aprons = [0x2a282c,0x34302f,0x272c37,0x8a2626,0xb72d2f,0xefe5ce,0x294039,0x283c57]
const maskOffsets = {0:-.006,1:.018,3:-.004,4:-.006,7:.021,11:.023,12:-.006,16:.015,17:.016,18:.012}
const maskColors = [0xdfede7,0xc2ded7,0x212124,0x343440,0xb7d8e1]
const hands = {
  0:[.249,.035], 1:[.226,.047], 3:[.214,.057], 4:[.237,.022], 7:[.268,.058],
  11:[.294,-.007], 12:[.271,.009], 16:[.237,.056], 17:[.175,.082],18:[.225,.004]
}
const male = new Set([0,3,7,12])

// Bones are consistently ordered across all three LODs of a character.
// The model file stores garment masks in RGB and split inner sleeve seams.
function prepare(node) {
  const g=node.geometry, a=g.attributes, n=a.position.count
  const indices=new T.Uint8BufferAttribute(new Uint8Array(4*n),4)
  const weights=new T.Float32BufferAttribute(new Float32Array(4*n),4)
  const p = new T.Float32BufferAttribute(new Float32Array(3*n),3)
  const v = new T.Vector3()
  for(let i=0;i<n;i++) {
    v.fromBufferAttribute(a.position,i).applyMatrix4(node.matrixWorld)
    const {x,y}=v
    p.setXYZ(i,x,y,v.z)
    // Bone 0 pelvis, 1 chest, 2 neck. Each side has 5 more joints.
    const side=x<0?3:8
    if(a.color.getX(i)>.5 || (y>1.14&&y<1.4&&Math.abs(x)>.113)) {
      // Across the shoulder the two sides of the sleeve share the same
      // weights, even when the elbow is raised to eat or hold an umbrella.
      const upper=smooth(y,1.009,1.133)
      const flex=T.MathUtils.lerp(a.color.getX(i),smooth(Math.abs(x),.113,.221),smooth(y,1.14,1.205))
      const shoulder=1-flex*(1-smooth(y,1.195,1.398))
      indices.setXYZW(i,side+3,side+4,1,0)
      weights.setXYZW(i,upper-shoulder,1-upper,shoulder,0)
    } else if(y<.973) {
      const upper=smooth(y,.421,.549), pelvis=smooth(y,.726,.956)
      const ankle=1-smooth(y,.088,.176)
      indices.setXYZW(i,side,side+1,side+2,0)
      weights.setXYZW(i,upper-pelvis,1-upper-ankle,ankle,pelvis)
    } else {
      const head=smooth(y,1.401,1.493), chest=smooth(y,.979,1.184)
      indices.setXYZW(i,0,1,2,0)
      weights.setXYZW(i,1-chest,chest-head,head,0)
    }
  }
  g.setAttribute('position',p)
  g.setAttribute('skinIndex',indices)
  g.setAttribute('skinWeight',weights)
  g.computeBoundingSphere()
  return g
}
function wardrobe(source,color,shoeColor,actor,close) {
  // Share topology, joints, UVs and textures across wearers, varying only dye.
  const g=new T.BufferGeometry()
  g.index=source.index
  g.attributes={...source.attributes}
  const mask=source.attributes.color, n=mask.count
  const dye=new T.Color(color),shoes=new T.Color(shoeColor)
  // The source poses have relaxed fingers. Curl them around a cylindrical
  // grip for working cooks and umbrella bearers without disturbing the cuff.
  const grasp=actor.umbrella||actor.spoon||actor.grill||actor.phone
  const wrist=grasp&&close?source.attributes.position.clone():null
  const [palm,center]=hands[actor.id]
  const denim=actor.id!==12&&actor.id!==18
  const fade=.56+.44*Math.sin(actor.seed*3.1)**2
  const rgb=new T.Uint8BufferAttribute(new Uint8Array(n*3),3,true)
  for(let i=0;i<n;i++) {
    let w=mask.getY(i), ao=mask.getZ(i)
    const y=source.attributes.position.getY(i)
    if(wrist&&y<.814&&mask.getX(i)>.5&&wrist.getX(i)>0){
      const bent=1-smooth(y,.704,.814)
      const x=wrist.getX(i),z=wrist.getZ(i)
      wrist.setXYZ(i,palm+(x-palm)*(1-.29*bent)-.014*bent,
        y+(.78-y)*bent*.75,center+(z-center)*(1-.34*bent))
    }
    if(denim&&y>.121&&y<.804&&mask.getX(i)<.5)ao*=fade
    if(y>.022&&y<.126) {
      const k=1-smooth(y,.089,.126)
      rgb.setXYZ(i,(1-k+k*shoes.r)*ao,(1-k+k*shoes.g)*ao,(1-k+k*shoes.b)*ao)
    } else rgb.setXYZ(i,(1-w+w*dye.r)*ao,(1-w+w*dye.g)*ao,(1-w+w*dye.b)*ao)
  }
  if(wrist)g.setAttribute('position',wrist)
  g.setAttribute('color',rgb)
  return g
}
function rig(actor,base,scene) {
  const {id,tint}=actor
  const source=base[id]
  const shoes=[0x2a2a34,0x463a33,0xb2a597,0xf6f4ee,0x1e2431,0x6c7179,0xdce3e9]
  const shoeColor=shoes[Math.floor(actor.seed/tau*shoes.length)]
  const levels=source.levels.map((g,i)=>wardrobe(g,tint,shoeColor,actor,i===0))
  const mesh=new T.SkinnedMesh(levels[0],source.mat)
  mesh.name=actor.vendor?'Vendor':actor.route?'Walker':'Customer'
  mesh.boundingSphere=new T.Sphere(new T.Vector3(0,.84,0),1.1)
  const bones=[]
  function bone(parent,x,y,z) {
    const b=new T.Bone()
    b.position.set(x,y,z)
    parent.add(b)
    bones.push(b)
    return b
  }
  const pelvis=bone(mesh,0,.87,-.022)
  const chest=bone(pelvis,0,.132,0)
  const head=bone(chest,0,.442,.002)
  const joints=[]
  for(const side of [-1,1]){
    const thigh=bone(pelvis,.098*side,0,0)
    const knee=bone(thigh,0,-.394,0)
    const ankle=bone(knee,0,-.394,0)
    const upper=bone(chest,.174*side,.348,-.004)
    const forearm=bone(upper,.054*side,-.278,-.008)
    joints.push({side,thigh,knee,ankle,upper,forearm})
  }
  mesh.updateMatrixWorld(true)
  mesh.bind(new T.Skeleton(bones))
  mesh.scale.set(actor.height*actor.width,actor.height,actor.height*actor.width)
  scene.add(mesh)
  Object.assign(actor,{mesh,levels,pelvis,chest,head,joints})
}

// The stance ankle moves backwards in local space at walking speed. In the
// swing phase it clears the road and follows a smooth arc to the next step.
// Solve the two-link chain for the knee instead of rotating straight legs.
function gait(limb,phase,amount,sink) {
  const x=(phase+(limb.side<0 ? .5:0))%1
  const swing=Math.max(0,(x-.54)/.46)
  const reach=(x<.54 ? .27-x:smooth(swing,0,1)*.54-.27)*amount
  const lift=.081*sin(swing*PI)*amount
  const drop=.788-sink-lift
  const angle=Math.acos(clamp(Math.hypot(reach,drop)/.788,-1,1))
  limb.thigh.rotation.x=-Math.atan2(reach,drop)-angle
  limb.knee.rotation.x=angle*2
  limb.ankle.rotation.x=-(limb.thigh.rotation.x+limb.knee.rotation.x)+sin(swing*tau)*.19*amount
}

const pose=new T.Object3D(), offset=new T.Matrix4(), propMatrix=new T.Matrix4()
const grip=new T.Vector3(), top=new T.Vector3()
function attached(props,name,bone,origin,color,dz=0) {
  // Transform a prop authored around the same bind pose as the model.
  propMatrix.multiplyMatrices(bone.matrixWorld,offset.makeTranslation(0,-origin,.022+dz))
  props.place(name,propMatrix,color)
}

function animate(a,t,props,camera,compact) {
  const {mesh,joints,pelvis,chest,head,phase,walk,seed,vendor,umbrella,bag,tea}=a
  const d2=(a.x-camera.position.x)**2+(a.z-camera.position.z)**2
  mesh.visible=d2<(compact?21*21:44*44)
  if(!mesh.visible){
    if(umbrella)umbrella.r=0
    return
  }
  const near=d2<(compact?7*7:13*13)
  const close=d2<(compact?2*2:4.55*4.55)
  mesh.geometry=a.levels[close?0:near?1:2]
  const beat=t*a.rate+seed, look=sin(beat*.51)*.17+sin(beat*1.4)*.052
  const turn=cos(tau*phase), sink=walk*(.012+.034*turn*turn)
  // Transfer weight between feet, with a small asymmetric hip shift in
  // resting poses. Planted feet stay below the centre of support.
  const idle=!a.route&&!a.seated
  const shift=idle ? .019*sin(beat*.76)+.018*cos(seed*3.12):0
  mesh.position.set(a.x,.001,a.z)
  mesh.rotation.y=a.rot
  pelvis.position.y=.87-sink
  pelvis.position.x=walk*.023*sin(tau*phase)+shift
  const serving=vendor?smooth(sin(.625*beat),.54,.96):0
  const stir=vendor?(sin(beat*2.56)+.25*sin(beat*4.06))*(1-serving):0
  const wristTurn=vendor?cos(beat*2.56)*(1-serving):0
  const glance=smooth(cos(beat*.62),.49,.91)
  const watch=a.phone?1-.7*glance:0
  const gazeYaw=Math.atan2(camera.position.x-a.x,camera.position.z-a.z)-a.rot
  const checking=vendor?serving*(1-smooth(d2,1.2,8))*smooth(cos(gazeYaw),.15,.92):0
  const eating=a.seated?smooth(sin(beat*1.51),-.12,.9):0
  chest.rotation.set(.027+.038*walk+(vendor ? .138+stir*.044-serving*.079:.018*sin(beat)),
    walk*turn*.087+look*.29+(vendor ? .102*cos(beat*2.56):0),.013*cos(beat*.76)+walk*.018*sin(tau*phase))
  head.rotation.set(.028+sin(beat*.875)*.037+(vendor ? .26+.086*stir-.306*serving:.014),look*(vendor ? .83:1.55),.025*cos(beat*.62))
  if(idle) {
    chest.rotation.z-=shift*.63
    chest.rotation.y+=.059*sin(seed*5)+.034*sin(beat*.37)
    head.rotation.x+=.082+.032*sin(seed*6)
    head.rotation.y+=.19*cos(seed*11)*glance
  }
  if(a.route){
    chest.rotation.y+=.043*sin(beat*.7)
    head.rotation.y+=.31*glance*sin(seed*10)
    head.rotation.z+=.009*sin(phase*tau)
  }
  head.rotation.y+=clamp(sin(gazeYaw),-.55,.55)*checking
  head.rotation.x+=watch*.39-.13*checking
  if(a.seated){
    pelvis.position.y=.396/a.height+.092
    chest.rotation.x=.19+.085*eating
    head.rotation.x=.07+.25*(1-eating)
    head.rotation.y*=.62
    head.rotation.y+=.12*glance*cos(seed)
  }
  for(const j of joints) {
    gait(j,phase,walk,sink)
    const active=j.side===1
    let shoulder=j.side*turn*walk*.232+.024*sin(beat)-.01
    let elbow=-.096-.064*sin(beat*.84), yaw=0, roll=j.side*.01
    if(a.poncho)shoulder*=.4
    if(a.seated){
      const kneeHeight=.458+.009*j.side*sin(seed)
      const hip=-Math.acos(clamp((pelvis.position.y-kneeHeight)/.394,-1,1))
      const shin=Math.acos(clamp((kneeHeight-.082)/.394,-1,1))
      j.thigh.rotation.set(hip,0,j.side*.081)
      j.knee.rotation.x=shin-hip
      j.ankle.rotation.x=-shin
      shoulder=-.81-.054*sin(beat)
      elbow=active?-.93-.81*eating:-.63
      yaw=-j.side*(.25+.12*eating)
    } else if(vendor) {
      shoulder=active?-.554-.194*stir:-.367-.069*cos(beat*1.68)
      if(a.grill&&active)shoulder-=.089
      elbow=active?-1.046+.123*stir:-.886+.11*cos(beat*1.92)-.236*serving
      yaw=-j.side*(active ? .349+.16*sin(beat*2.54):.36)
      roll=j.side*(.046+.043*wristTurn)
    } else if(active&&a.phone){
      shoulder=-.26-.158*watch
      elbow=-1.25-.27*watch
      yaw=-.385
    } else if(active&&umbrella) {
      shoulder=-.17+.04*sin(beat*.83)
      elbow=-1.62-shoulder*.7
      yaw=-.285
    } else if(!active&&tea){
      shoulder=-.238-.055*sin(beat)
      elbow=-1.16+.166*sin(beat)
      yaw=.24
    } else if(a.id===18 || (!active&&bag)){
      shoulder*=.48
      elbow=0
      roll=j.side*.074
    }
    if(idle){
      // Hip translation is countered by leg tilt, with a slightly wider
      // stance under the counter. Empty hands rest at different heights.
      j.thigh.rotation.z=-shift/.79+(vendor ? .041:.017)*j.side
      if(!vendor&&!umbrella&&!a.bag&&!a.phone&&!a.tea&&a.id!==17&&a.id!==18){
        elbow-=.18+.16*cos(seed*4+j.side)
        shoulder+=.091*sin(seed*2.7+j.side)
      }
    }
    j.upper.rotation.set(shoulder,0,roll)
    j.forearm.rotation.set(elbow,yaw,0,'YXZ')
  }
  mesh.updateMatrixWorld(true)

  // Hand props remain upright relative to gravity, independent of elbow flex.
  function hold(j,name,color,dx=0) {
    const [handX,handZ]=hands[a.id]
    grip.set(j.side*(handX-.228)+dx,-.292,handZ+.034).applyMatrix4(j.forearm.matrixWorld)
    pose.position.copy(grip)
    pose.rotation.set(0,a.rot,0,'YXZ')
    pose.scale.setScalar(a.height)
    if (name==='spoon') pose.rotation.x=a.seated ? .32-.62*eating:stir*.19
    if (name==='phone') pose.rotation.x=.45+.19*watch
    if(name==='tongs'||name==='spoon')pose.rotation.y-=.14*wristTurn
    if (name==='tongs') pose.rotation.x=stir*.21-.04
    if (name==='bag') pose.rotation.x=walk*turn*.106
    pose.updateMatrix()
    if(name)props.place(name,pose.matrix,color)
  }
  if(umbrella) {
    hold(joints[1],null,null,-.009)
    pose.rotation.set(-.169+sin(beat)*.028,a.rot+a.tilt*.21,.098+.044*cos(beat*.58),'YXZ')
    pose.scale.setScalar(a.height*a.size)
    const clearance=a.height*(2.022+a.tilt*.074-.067*cos(a.rot))
    pose.scale.y=Math.max(pose.scale.y,(clearance-grip.y)/.812)
    pose.updateMatrix()
    top.set(0,.835,0).applyMatrix4(pose.matrix)
    umbrella.x=top.x
    umbrella.y=top.y
    umbrella.z=top.z
    umbrella.r=.51*pose.scale.x
    props.place(a.clear?'transparent':'canopy',pose.matrix,a.clear?0xb5c7cd:a.color)
    props.place(a.clear?'ribsClear':'ribs',pose.matrix,0x555359)
  }
  if(near){
    if(a.pack)attached(props,'rucksack',chest,1.002,a.pack)
    if(a.phone)hold(joints[1],'phone',0xffffff,-.013)
    if(bag)hold(joints[0],'bag',a.bagColor)
    if(tea)hold(joints[0],'tea',0xfff9ec,.027)
    if(a.spoon)hold(joints[1],'spoon',0xaba9a0)
    if(a.grill)hold(joints[1],'tongs',0xc3bcb3)
    if(a.mask)attached(props,'mask',head,1.444,a.mask,maskOffsets[a.id])
    if(vendor&&a.buns)attached(props,'badge',chest,1.002,0xffedbd)
    if(a.cap)attached(props,'cap',head,1.444,a.cap)
  }
  if(close&&(a.umbrella||a.spoon||a.grill||a.phone)){
    const [handX,handZ]=hands[a.id]
    propMatrix.multiplyMatrices(joints[1].forearm.matrixWorld,
      offset.makeTranslation(handX-.228,-.292,handZ+.034))
    props.place('grasp',propMatrix,a.id===12?0xedb498:0xe2b5a0)
  }
  if(a.poncho)attached(props,'poncho',chest,1.002,a.poncho)
  if(vendor)attached(props,'apron',chest,1.002,a.apron)
  if(!vendor&&near) for(const leg of joints) {
    pose.position.set(0,-.039,.031).applyMatrix4(leg.ankle.matrixWorld)
    if(pose.position.y>.092)continue
    pose.position.y=.005
    pose.rotation.set(0,a.rot,0)
    pose.scale.setScalar(a.height)
    pose.updateMatrix()
    props.place('contact',pose.matrix)
  }
}

// A continuous return loop runs through each aisle. The connecting arcs sit
// in the open areas beyond the cart rows. Travel is integrated as distance
// so pauses and detours also slow the animation cycle.
function advance(a,dt,camera,people) {
  const {route}=a
  const {side,r,y0,y1,len}=route
  const line=y1-y0, arch=PI*r
  const u=a.distance
  let x=2.058,z,theta
  if(u<line) {
    x-=r; z=y1-u; theta=PI
  } else if(u<line+arch) {
    const f=(u-line)/r
    x-=r*cos(f); z=y0-r*sin(f); theta=PI-f
  } else if(u<2*line+arch) {
    x+=r; z=y0+u-line-arch; theta=0
  } else {
    const f=(u-2*line-arch)/r
    x+=r*cos(f); z=y1+r*sin(f); theta=-f
  }
  x+=sin(z*.81+a.seed)*.046
  const sign=cos(theta)
  let adjust=0, speed=a.speed
  const inAisle=z<-3.95&&z>-62.5
  // Step aside before reaching someone in the lane. Steer toward the wider
  // gap if the player stops in the centre of a stream of traffic.
  const gap=(camera.position.z-z)*sign
  const playerX=side*camera.position.x
  if(Math.abs(sign)>.85) {
    for(const p of people) {
      if(p.route) continue
      const dz=(p.z-z)*sign, dx=x-side*p.x
      if(dz<-1.41||dz>1.85||Math.abs(dx)>.77) continue
      const outward=side*p.x<2.15
      const desired=outward ? .604:-.57
      adjust=T.MathUtils.lerp(adjust,desired-dx,1-smooth(Math.abs(dz),.32,1.71))
    }
    const dx=x-playerX
    if(gap> -1.41 && gap<2.1 && Math.abs(dx)<.95) {
      const dir=playerX<1.96?1:-1
      const steering=(1-smooth(Math.abs(gap),.44,1.87))*(1-smooth(Math.abs(dx),.49,.82))
      adjust=T.MathUtils.lerp(adjust,dir*.69-dx,steering)
      if(Math.abs(dx+a.drift)<.47&&gap>0&&gap<.98) speed*=smooth(gap,.395,.98)
    }
  }
  a.drift+=(clamp(adjust,-.82,.82)-a.drift)*(1-Math.exp(-9*dt))
  x=clamp(x+a.drift,inAisle?1.46:.88,inAisle?2.86:3.16)
  a.x=side*x
  a.z=z
  a.rot=side*theta
  a.walk+=(smooth(speed,.02,.49)-a.walk)*(1-Math.exp(-8*dt))
  a.distance=(a.distance+speed*dt)%len
  a.phase=(a.phase+speed*dt/a.height)%1
}

function populate(ctx,people) {
  let state=12345689
  function rand(){
    state=(Math.imul(1664525,state)+1013904223)>>>0
    return state/4294967296
  }
  const choose=pool=>pool[Math.floor(rand()*pool.length)]
  const actors=[]
  const codes=[0,1,3,4,7,11,12,16]
  function add(x,z,rot,opt={}) {
    const {vendor,route}=opt
    const id=opt.id??choose(codes)
    const height=(male.has(id) ? .971:.921)+rand()*.103
    const apron=opt.apron??choose(aprons)
    const tint=opt.tint??(id===16||id===7||id===11?choose([0xe8edfa,0xf9eef3,0x8c8796,0x656579]):choose(coatColors))
    const active=id!==17&&id!==18
    const umbrella=active&&opt.umbrella?{x,y:height*2,z,r:.53}:null
    const poncho=opt.poncho?choose([0xf4cf54,0xd1d8cb,0x5d9ec5,0xadc5b5,0xd6d5c1]):null
    const tea=!vendor&&!opt.seated&&active&&!poncho&&rand()<.232
    const a={id,x,z,rot,tint,vendor,route,height,width:.934+rand()*.153,seed:rand()*tau,rate:.72+rand()*.71,
      drift:0,walk:route?1:0, phase:rand(), apron,poncho,umbrella,clear:opt.clear??rand()<.25,
      color:opt.color??choose(canopies),size:.962+rand()*.087,tilt:rand(),
      mask:!opt.seated&&rand()<(vendor ? .83:.22)?choose(maskColors):0,
      cap:!poncho&&rand()<(vendor ? .84:.164)?(vendor?apron:choose(aprons)):0,
      bag:!vendor&&!opt.seated&&active&&!tea&&rand()<.33,bagColor:choose([0xd9cbc0,0xffaaa8,0xb4d1c2,0xe0dfd2]),tea,seated:opt.seated,
      buns:opt.buns,spoon:opt.spoon,grill:opt.grill,distance:opt.distance,speed:opt.speed}
    // Derive accessories from the actor's stable phase so that loading
    // another prop never changes the distribution of people along the road.
    a.phone=active&&!vendor&&!route&&!opt.seated&&!umbrella&&!tea&&!poncho&&sin(a.seed*4.3)>.18
    a.pack=!vendor&&!opt.seated&&!poncho&&id!==18&&id!==4&&cos(a.seed*5.7)>.43?
      [0x8d7864,0x778ca2,0x858d78,0xae5d50,0x6f7074][Math.floor(a.seed*5/tau)]:null
    if(umbrella)ctx.umbrellas.push(umbrella)
    if(!vendor)people.push(a)
    actors.push(a)
  }
  for(const cart of ctx.stalls) {
    const {side,x,z,rot,type,center}=cart
    const id=choose([0,3,11,12,16,1])
    add(x+side*(center ? .077:.013),z+(rand()-.5)*.287,rot,{vendor:true,id,buns:type===0,apron:type===0?0xb34b22:null,spoon:[1,2,5,6,8,12].includes(type),grill:type===3||type===4})
    // Companions gather under the eaves and leave a gap directly in front of
    // the counter, so the cook and the griddle can be seen from the aisle.
    if(center||z>0||rand()<.18) continue
    const n=rand()<.303?2:1
    const dz=(rand()<.5?-1:1)*(.59+rand()*.58)
    for(let i=0;i<n;i++){
      add(x-side*(cart.d/2+.35+.067*rand()),z+(i?-dz*.65:dz),-rot+(rand()-.5)*.8,{
        id:choose([...codes,17,18]),poncho:rand()<.15
      })
    }
  }
  // People entering the market, friends sheltering at the gate, and a short
  // line near the first island cart. Keep the central approach accessible.
  add(-2.98,6.38,2.91,{id:1,umbrella:true,clear:true,tint:0xeae6e0})
  add(-3.82,5.35,2.64,{id:7,poncho:true})
  add(3.07,5.78,-2.71,{id:3,umbrella:true,color:0x9e2931,clear:false})
  add(3.87,5.21,-2.89,{id:17})
  add(-3.08,1.48,1.86,{id:0,umbrella:true,color:0x19263b,clear:false})
  add(-2.93,2.17,-1.97,{id:4})
  add(3.57,1.66,-1.4,{id:16,poncho:true})
  add(3.04,1.89,1.78,{id:18})

  add(-4.26,3.06,-1.47,{id:4})
  add(-4.25,3.76,-1.83,{id:17})
  add(-4.91,6.97,-2.12,{id:16})
  add(-4.67,6.39,-1.06,{id:0})
  add(4.17,2.75,1.53,{id:1})
  add(4.18,3.49,1.77,{id:7})
  add(3.39,3.07,1.45,{id:12,umbrella:true,clear:true})
  add(4.27,6.93,-1.1,{id:4,umbrella:true,color:0x344a6f,clear:false})
  add(3.71,7.15,1.95,{id:1})
  add(-.82,-3.63,2.44,{id:3,umbrella:true,clear:true})
  add(-.37,-2.71,-2.76,{id:4,poncho:true})
  add(.19,-1.91,-2.59,{id:0,umbrella:true,clear:false,color:0x393843})
  for(const side of [-1,1]) {
    const r=.447,y0=-64.08,y1=side<0?4.11:3.21,len=2*(y1-y0)+tau*r
    const route={side,r,y0,y1,len}
    for(let i=0;i<15;i++){
      const id=choose(codes),umbrella=rand()<.735
      // Stagger both streams near the entrance and the two food close-ups.
      const offset=i===14?(side<0 ? .85:2.56):i===1&&side<0?1.64:i===13&&side>0?-1.68:0
      add(0,0,0,{route,id,umbrella,poncho:!umbrella&&rand()<.86,
        distance:(i+.05+rand()*.61)*len/15+offset,speed:.77+.058*side})
    }
  }
  for(const {x,z,ids} of dining)for(const s of [-1,1]){
    add(x+s*.64,z-.18,-s*PI/2,{id:ids[s>0?1:0],seated:true,spoon:true})
  }
  // Friends at the entrance and a second, shorter circuit for customers
  // walking between the first junction and the bun stall.
  add(-3.54,7.76,-2.53,{id:11,umbrella:true,clear:false,color:0x282731})
  add(-4.12,7.42,1.34,{id:3,tint:0xe3d0c1})
  add(3.84,8.11,-2.35,{id:7,umbrella:true,clear:false,color:0x20333a})
  add(3.31,8.42,2.18,{id:4,tint:0x828692})
  add(-.58,.57,3.13,{id:12,umbrella:true,clear:false,color:0x192732})
  add(.02,.86,2.69,{id:11,tint:0xbfb3aa})
  add(.83,-.47,-2.74,{id:1,poncho:true})
  for(const side of [-1,1]){
    const r=.486,y0=-19.4+side*.27,y1=side<0?7.47:6.12,len=2*(y1-y0)+tau*r
    const route={side,r,y0,y1,len}
    // Stagger turnarounds so returning visitors don't move in lockstep.
    for(let j=0;j<7;j++){
      const umbrella=j%4!==1
      add(0,0,0,{route,umbrella,clear:j===5,poncho:!umbrella,id:choose(codes),
        color:choose([0x242835,0x2c3137,0x15232c,0x603745,0x434147,0x3e4057]),
        distance:(j+(side<0?.05:.4)+rand()*.13)*len/7,speed:.66+rand()*.22})
    }
  }
  return {actors,rand}
}

export function buildCrowd(ctx) {
  const people=ctx.people
  const {actors,rand}=populate(ctx,people)
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const ready=Promise.all([
    loader.loadAsync(asset('cast/pedestrians.glb')),
    document.fonts.load('bold 64px Brush')
  ]).then(([gltf])=>{
    const props=crowdProps(ctx.scene,rand)
    gltf.scene.updateMatrixWorld(true)
    const base={}
    for(const node of gltf.scene.children) {
      const [,id,lod]=node.name.split('_')
      const model=base[id]??={levels:[],mat:node.material}
      node.material.map.anisotropy=3
      if(node.material.normalMap)node.material.normalMap.anisotropy=2
      model.levels[lod]=prepare(node)
    }
    for(const actor of actors)rig(actor,base,ctx.scene)
    const walkers=actors.filter(a=>a.route)
    function update(now,dt,camera) {
      props.begin()
      for(const a of walkers)advance(a,Math.min(.1,dt),camera,people)
      // Separate opposing walkers at passing distance, including when both
      // have moved into the same lane to make room for a stationary visitor.
      for(let i=0;i<walkers.length;i++) {
        const a=walkers[i]
        for(let j=0;j<i;j++) {
          const b=walkers[j], dz=a.z-b.z, dx=a.x-b.x
          if(a.route!==b.route||dz*dz+dx*dx>.51*.51)continue
          const shift=(Math.sqrt(.51*.51-dz*dz)-Math.abs(dx))*.5
          const dir=Math.sign(dx)||1
          a.x+=dir*shift
          b.x-=dir*shift
        }
      }
      for(const a of actors) animate(a,now,props,camera,ctx.compact)
      props.end()
    }
    update(0,0,{position:{x:0,z:12}})
    ctx.tick(update)
  })
  ctx.models.push(ready)
}
