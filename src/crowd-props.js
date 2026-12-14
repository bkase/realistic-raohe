// Articulated props are drawn in batches independently of their wearers.
// All distances here are in metres relative to a 1.70 m figure.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const {PI,sin,cos}=Math, tau=2*PI

function fabric(cols, rows, position) {
  const g = new T.PlaneGeometry(1, 1, cols, rows)
  const a = g.attributes.position
  for (let i=0; i<a.count; i++) {
    const s = i % (cols+1) / cols, t = Math.floor(i / (cols+1)) / rows
    a.setXYZ(i, ...position(s,t))
  }
  g.computeVertexNormals()
  return g
}
function ball(x,y,z,w,h,d) {
  return new T.SphereGeometry(1,12,8).scale(w,h,d).translate(x,y,z)
}
function line(a,b,r) {
  const start = new T.Vector3(...a), end = new T.Vector3(...b)
  const mid = start.clone().lerp(end,.5)
  return new T.CylinderGeometry(r,r,start.distanceTo(end),5,1,true)
    .applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),end.sub(start).normalize()))
    .translate(...mid.toArray())
}
function tint(g, c) {
  const k = new T.Color(c), a = new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*3),3)
  for(let i=0;i<a.count;i++) a.setXYZ(i,k.r,k.g,k.b)
  return g.setAttribute('color',a)
}

// Poles run from the clenched hand to the crown. Each gore’s curved hem is
// pulled out at the ribs and gathers rain along the shallow scallops.
function umbrella(clear) {
  const depth = clear ? .41 : .253
  const dome = (q,u) => {
    const ang = tau*q, seam = Math.pow(sin(4*ang),2)
    const radius = .548 * Math.sin(u*1.22) * (1-.066*seam*u)
    const crease=.004*sin(ang*58+u*2.6)*u*seam+.0021*cos(ang*26-u*19)*u
      +.0058*sin(ang*18+u*4.2)*u*seam-.013*seam*sin(u*PI)
    const y = .835 - depth * (1-cos(u*1.22))/.656 + .019*seam*u + crease
    return [radius*sin(ang),y,radius*cos(ang)]
  }
  const cloth = fabric(80,11,dome)
  const color = new T.Color(), intensity = []
  for (let i=0;i<cloth.attributes.position.count;i++) {
    let q = (i%81)/10
    let k = q%1===0 ? .54 : Math.floor(q)%2===0 ? 1 : .83
    color.setScalar(k)
    intensity.push(color.r,color.g,color.b)
  }
  cloth.setAttribute('color',new T.Float32BufferAttribute(intensity,3))
  const frame = [
    new T.CylinderGeometry(.005,.006,.87,8).translate(0,.422,0),
    new T.CylinderGeometry(.014,.016,.143,12).translate(0,-.014,0),
    new T.TorusGeometry(.038,.012,7,14,PI).rotateZ(PI).translate(-.038,-.083,0),
    line([-.076,-.083,0],[-.076,-.051,0],.012),
    new T.CylinderGeometry(.012,.012,.05,8).translate(0,.57,0),
    new T.CylinderGeometry(.01,.013,.05,8).translate(0,.848,0)
  ]
  for (let j=0;j<8;j++) {
    for (let k=0;k<7;k++) frame.push(line(dome(j/8,k/7),dome(j/8,(k+1)/7),.0021))
    for (let k=0;k<5;k++)frame.push(line(dome((j+k/5)/8,1),dome((j+(k+1)/5)/8,1),.0026))
    frame.push(line([0,.565,0],dome(j/8,.36),.0023))
    frame.push(line(dome(j/8,1),dome(j/8,1.035),.0034))
  }
  return {cloth, frame:mergeGeometries(frame)}
}

function droplets(random) {
  const canvas = document.createElement('canvas')
  canvas.width=canvas.height=512
  const ctx = canvas.getContext('2d')
  ctx.fillStyle='#454545'
  ctx.fillRect(0,0,512,512)
  for(let i=0;i<1250;i++) {
    const x=random()*512,y=random()*512,r=.48+Math.pow(random(),3)*2.35
    const g=ctx.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,'#eeeeee')
    g.addColorStop(.78,'#aaaaaa')
    g.addColorStop(.92,'#222222')
    g.addColorStop(1,'#454545')
    ctx.fillStyle=g
    ctx.fillRect(x-r,y-r,r*2,r*2)
  }
  const tex = new T.CanvasTexture(canvas)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.repeat.set(3,1)
  return tex
}
function twill(random) {
  const c=document.createElement('canvas')
  c.width=c.height=256
  const ctx=c.getContext('2d')
  const pixels=ctx.createImageData(256,256)
  for(let y=0;y<256;y++)for(let x=0;x<256;x++) {
    const i=4*(y*256+x)
    const weave=sin((x+y)*PI*.49)*6+cos(x*.178+y*.027)*5
    const fade=5*sin(.041*x+2*sin(y*.03))+9*sin(.088*x-y*.023)*sin(.043*y)
    pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=229+weave+fade+random()*16
    pixels.data[i+3]=255
  }
  ctx.putImageData(pixels,0,0)
  ctx.strokeStyle='#aea79b'
  ctx.lineWidth=2
  ctx.setLineDash([4,3])
  ctx.strokeRect(5,4,246,248)
  const tex=new T.CanvasTexture(c)
  tex.colorSpace=T.SRGBColorSpace
  return tex
}
function badge() {
  const c=document.createElement('canvas')
  c.width=512
  c.height=235
  const g=c.getContext('2d')
  g.fillStyle=g.strokeStyle='#fff3cf'
  g.font='bold 108px Brush'
  g.textAlign='center'
  g.fillText('福州世祖',256,124)
  g.font='bold 54px Brush'
  g.fillText('胡椒餅',256,198)
  g.lineWidth=5
  for(const x of [59,357]) {
    g.beginPath();g.moveTo(x,173);g.lineTo(x+96,173);g.stroke()
  }
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace
  return map
}
function bib(s,t) {
  const a=s*2-1
  return [a*(.118+.052*t),1.314-.322*t,.154+.047*t-.041*a*a+.004*cos(s*23-t)]
}
function apron() {
  const lower=fabric(25,8,(s,t)=>{
    const ang=(s-.5)*3.5
    const fold=.006*sin(42*s+t*2)+.008*sin(s*22)
    return [(.209+.022*t+fold)*sin(ang),1.012-.41*t+.007*sin(4*ang)*t,(.202+fold+.043*t)*cos(ang)+.037*t]
  })
  const upper=fabric(14,7,bib)
  const parts = [upper,lower]
  for (let side of [-1,1]) {
    parts.push(fabric(2,10,(u,t) => {
      const a = (t-.5)*3.15
      return [side*(.101+.03*(u-.5)),1.288+.159*cos(a),-.114*sin(a)-.018]
    }))
  }
  parts.push(fabric(12,2,(u,t)=>[.185*(u-.5),.971-.127*t,.218-.017*(u*2-1)**2+.034*t]))
  return mergeGeometries(parts)
}
function poncho() {
  const layers = [[1.522,.142,.153],[1.465,.182,.178],[1.42,.261,.194],[1.36,.305,.212],
    [1.243,.343,.234],[1.08,.357,.244],[.928,.363,.239],[.83,.368,.242],
    [.786,.354,.232],[.714,.305,.218],[.595,.269,.227],[.439,.262,.23]]
  const shell = fabric(66,layers.length-1,(s,t)=>{
    let [y,x,z]=layers[Math.round(t*(layers.length-1))]
    let k = .013*sin(9*tau*s+4*t) + .017*sin(14*tau*s+t) + .006*cos(27*t+2*tau*s)
    return [(x+k)*sin(tau*s),y+.009*cos(4*tau*s+t)+.023*t*sin(tau*s),(z+k)*cos(tau*s)-.023+.041*t]
  })
  const hood = fabric(36,12,(s,t)=>{
    const a = 1.06+s*(tau-2.12)
    const r = (.158*(.88+.10*sin(t*5)+.14*t)+.005*sin(s*43+3*t))*Math.sqrt(1-(1-t)**3)
    const seam = .006*Math.exp(-((s-.5)**2)*3400)
    return [r*sin(a),1.775-.323*t,r*1.14*cos(a)-.028-seam+.012*t*sin(12*t+3*s)]
  })
  return mergeGeometries([shell,hood])
}
function surgicalMask(){
  const parts=[fabric(12,16,(u,v)=>{
    const a=(u-.5)*2
    return [.078*a,1.563-v*.099-.012*Math.abs(a),.121-.083*a*a+.0024*sin(19*v)-.016*v]
  })]
  for(let side of [-1,1]) {
    parts.push(line([side*.076,1.534,.035],[side*.096,1.552,-.042],.0015))
    parts.push(line([side*.076,1.456,.035],[side*.096,1.552,-.042],.0015))
  }
  return mergeGeometries(parts)
}
function cap() {
  const crown = new T.SphereGeometry(1,30,10,0,tau,0,1.68).scale(.113,.113,.128).translate(0,1.608,-.01)
  const brim=fabric(18,4,(u,v)=>{
    const a=u*2-1
    const r=Math.sqrt(1-a*a)
    return [.102*a*(1-.09*v),1.617-.018*v-.026*a*a,.056+(.046+.091*r)*v-.017*a*a]
  })
  const parts=[crown, brim,ball(0,1.721,-.01,.009,.006,.009)]
  for(let j=0;j<6;j++){
    const a=j*tau/6
    const points=Array.from({length:8},(_,i)=>new T.Vector3(.114*sin(a)*sin(i*.236),
      1.608+.114*cos(i*.236),-.01+.129*cos(a)*sin(i*.236)))
    parts.push(new T.TubeGeometry(new T.CatmullRomCurve3(points),8,.0014,4))
  }
  return mergeGeometries(parts)
}
function tea() {
  const parts=[
    tint(new T.CylinderGeometry(.046,.034,.147,16),0xc3905c),
    tint(new T.CylinderGeometry(.049,.048,.009,16).translate(0,.073,0),0xfaf5eb),
    tint(new T.CylinderGeometry(.006,.006,.116,7).translate(.021,.12,0),0xe85938),
    tint(new T.CylinderGeometry(.044,.041,.034,16).translate(0,.012,0),0xf3dfc7)
  ]
  for(let i=0;i<14;i++)parts.push(tint(new T.SphereGeometry(.0075,5,4)
    .translate(.032*sin(tau*i/14),-.062+(i%2)*.01,.032*cos(tau*i/14)),0x271412))
  return mergeGeometries(parts)
}
function takeaway() {
  const bag=fabric(20,6,(s,t)=>{
    const ripple=1+.05*sin(48*s+3*t)
    return [(.081+.025*t)*sin(tau*s)*ripple,-.127-.16*t+.009*cos(8*tau*s),(.076+.027*t)*cos(tau*s)*ripple]
  })
  const handle=[bag,new T.CylinderGeometry(.104,.089,.021,16).translate(0,-.285,0)]
  for (let i=0;i<4;i++)handle.push(line([0,.01,0],[.078*sin(i*tau/4),-.138,.071*cos(i*tau/4)],.009))
  return mergeGeometries(handle)
}

// Straps and piping follow the torso in bind space. The bowed front of the
// pack is a surface of revolution compressed to fit between a pair of arms.
function backpack() {
  const parts=[]
  const panels=(a,b,rx,ry,rz,depth) => fabric(28,12,(s,t)=>{
    const r=Math.sin(PI*t)**.42, angle=s*tau
    const wide=Math.sign(cos(angle))*Math.abs(cos(angle))**.64
    const fold=.004*sin(31*s+t*4)+.002*cos(68*s+9*t)
    return [a+wide*rx*r,b+ry*cos(PI*t),depth+rz*sin(angle)*r+fold]
  })
  parts.push(tint(panels(0,1.135,.171,.245,.115,-.202),0x929295))
  parts.push(tint(panels(0,1.045,.137,.109,.056,-.277),0x76767b))
  const curve=(points,r,c)=>parts.push(tint(new T.TubeGeometry(new T.CatmullRomCurve3(
      points.map(v=>new T.Vector3(...v))),10,r,5),c))
  for(let side of [-1,1]){
    parts.push(tint(fabric(4,20,(u,v)=>{
      const angle=-.64+PI*1.03*v
      return [side*(.103+.055*v+(u-.5)*.049),1.19+.249*cos(angle),-.018+.126*sin(angle)]
    }),0x727072))
    curve([[side*.149,1.007,.061],[side*.184,.982,-.057],[side*.146,.979,-.214]],.016,0x999998)
  }
  curve([[-.152,1.11,-.247],[-.124,1.298,-.25],[0,1.367,-.253],[.124,1.298,-.25],[.152,1.11,-.247]],.003,0x797676)
  curve([[-.111,1.095,-.313],[0,1.115,-.333],[.111,1.095,-.313]],.004,0xd1c7b7)
  curve([[.073,1.106,-.326],[.076,1.098,-.335],[.079,1.07,-.341]],.005,0xffefd4)
  curve([[-.042,1.366,-.209],[0,1.425,-.195],[.042,1.366,-.209]],.009,0x777675)
  parts.push(tint(new T.BoxGeometry(.059,.027,.007).translate(-.049,1.062,-.337),0xffefd4))
  return mergeGeometries(parts)
}

function mobile() {
  const body=new T.BoxGeometry(.075,.153,.011).translate(-.016,.042,0)
  const parts=[tint(body,0x25232a)]
  parts.push(tint(new T.BoxGeometry(.069,.141,.002).translate(-.016,.042,-.0058),0x72a7ad))
  for(let i=0;i<4;i++)parts.push(tint(new T.BoxGeometry(i%2 ? .045:.056,.01,.002)
    .translate(i%2?-.02:-.016,.09-i*.023,-.0074),i%2?0xfaf8f5:0x6fa486))
  for(let j=0;j<2;j++)parts.push(tint(ball(.008,.103-.018*j,.006,.008,.008,.004),0x464448))
  return mergeGeometries(parts)
}

function fingers() {
  const parts=[]
  // Curved phalanges around the working hand's handle. Their backs and
  // fingertips catch a different amount of light from the joints.
  for(let j=0;j<4;j++){
    const z=-.027+j*.0175, y=-.017-.003*sin(j*1.08)
    const points=[[.022,.015,z],[.023,y+.008,z],[-.003,y-.013,z],[-.023,y,z],[-.023,y+.007,z]]
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
    parts.push(tint(new T.TubeGeometry(curve,8,.0102-.0004*j,6),0xf4e4d8))
    parts.push(tint(ball(-.023,y+.007,z,.009,.009,.009),0xeac8b8))
  }
  const thumb=new T.CatmullRomCurve3([new T.Vector3(.012,.027,.032),
    new T.Vector3(-.015,.006,.039),new T.Vector3(-.026,-.003,.023)])
  parts.push(tint(new T.TubeGeometry(thumb,6,.012,7),0xfff8f4))
  parts.push(tint(ball(-.026,-.003,.023,.011,.012,.012),0xffe4d6))
  return mergeGeometries(parts)
}

function canopyPrint(random) {
  const canvas=document.createElement('canvas')
  canvas.width=1024;canvas.height=512
  const ctx=canvas.getContext('2d')
  const data=ctx.createImageData(1024,512)
  for(let j=0;j<512;j++)for(let i=0;i<1024;i++) {
    const x=i%128,t=j/512,s=i/1024
    const offset=4*(i+1024*j)
    const seams=Math.min(x,128-x)
    const ribs=Math.exp(-seams/5.4)*(.29+.08*sin(i))
    const crease=Math.sin(x*.38+cos(j*.067)*.45)*Math.exp(-seams/17)*12+4*sin(x*.42+t*13)
    const wrinkles=sin(t*47+s*56+sin(s*96)*3)*sin(i*.09+t*11)
    const k=229+wrinkles*9+crease-ribs*150+random()*15
    const border=j>507?102:j>501?196:j>498?151:k
    data.data[offset]=data.data[offset+1]=data.data[offset+2]=border
    data.data[offset+3]=255
  }
  ctx.putImageData(data,0,0)
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=4
  return tex
}

// Fresnel reflection on water is strongest at the glancing angles that
// dominate the underside of a clear umbrella. Include sharp drops without
// tinting the clothing under the canopy.
function wetSheen(material) {
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float bevel=1.-abs(dot(normalize(vViewPosition),normal));
      float rim=pow(clamp(bevel,0.,1.),3.);
      float bead=smoothstep(.44,.83,texture2D(bumpMap,vBumpMapUv).r);
      vec3 glint=(reflectedLight.indirectSpecular+.018)*3.1;
      outgoingLight+=vec3(.054,.068,.084)*rim+min(vec3(.61),glint)*bead;
      diffuseColor.a=min(1.,diffuseColor.a+.22*rim+.32*bead);
      #include <opaque_fragment>
    `)
  }
}


export function crowdProps(scene,random) {
  const props = {}
  const wet = {bumpMap:droplets(random),bumpScale:.0013,roughness:.23}
  const cloth = {roughness:.86,side:T.DoubleSide}
  const metallic = {roughness:.32,metalness:.6}
  function batch(name,geometry,opts) {
    const mat = opts.isMaterial?opts:new T.MeshStandardMaterial(opts)
    const mesh = new T.InstancedMesh(geometry,mat,164)
    mesh.name = name
    mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.count=0
    scene.add(mesh)
    props[name]=mesh
  }
  const print=canopyPrint(random),cotton=twill(random)
  for(let clear of [true,false]){
    const {cloth:canopy,frame}=umbrella(clear)
    batch(clear?'transparent':'canopy',canopy,{
      ...wet,map:print,side:T.DoubleSide,vertexColors:true,
      roughness:clear ? .136:.31,bumpScale:.0028,
      transparent:clear,opacity:clear ? .24:1,depthWrite:!clear
    })
    batch(clear?'ribsClear':'ribs',frame,metallic)
  }
  batch('poncho',poncho(),{...wet,map:print,opacity:.45,transparent:true,depthWrite:false,side:T.DoubleSide})
  props.transparent.material.userData.refract=true
  props.poncho.material.userData.refract=true
  wetSheen(props.transparent.material)
  wetSheen(props.canopy.material)
  wetSheen(props.poncho.material)
  batch('mask',surgicalMask(),{...cloth,map:cotton})
  batch('rucksack',backpack(),{...cloth,map:cotton,vertexColors:true})
  batch('phone',mobile(),{roughness:.32,vertexColors:true})
  batch('grasp',fingers(),{roughness:.61,vertexColors:true})
  batch('cap',cap(),{...cloth,map:cotton})
  batch('apron',apron(),{...cloth,map:cotton})
  const logo=fabric(12,6,(s,t)=>{
    const [x,y,z]=bib(.134+s*.732,.084+t*.282)
    return [x,y,z+.005]
  })
  batch('badge',logo,{...cloth,alphaTest:.32,map:badge()})
  batch('tea',tea(),{roughness:.41,vertexColors:true})
  batch('bag',takeaway(),{...wet,side:T.DoubleSide})
  batch('spoon',mergeGeometries([
    line([0,.041,-.061],[0,-.115,.212],.006),
    ball(0,-.118,.216,.047,.014,.06)
  ]),metallic)
  batch('tongs',mergeGeometries([-1,1].flatMap(s=>[
    line([0,.016,-.056],[s*.021,-.07,.253],.006),
    ball(s*.021,-.071,.263,.004,.016,.031)
  ])),metallic)
  const c = document.createElement('canvas')
  c.width=c.height=96
  const g=c.getContext('2d'), falloff=g.createRadialGradient(48,48,0,48,48,48)
  falloff.addColorStop(0,'rgba(0,0,0,.94)')
  falloff.addColorStop(.5,'rgba(0,0,0,.43)')
  falloff.addColorStop(1,'transparent')
  g.fillStyle=falloff
  g.fillRect(0,0,96,96)
  batch('contact',new T.PlaneGeometry(.292,.46).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,opacity:.98}))
  const tintColor = new T.Color()
  function place(name,transform,color=0xffffff) {
    const o=props[name]
    o.setMatrixAt(o.count,transform)
    o.setColorAt(o.count++,tintColor.setHex(color))
  }
  function begin(){ for (const p of Object.values(props))p.count=0 }
  function end(){
    for(const p of Object.values(props)){
      p.visible=p.count>0
      if (!p.visible) continue
      p.instanceMatrix.needsUpdate=true
      p.instanceColor.needsUpdate=true
    }
  }
  return {place,begin,end}
}
