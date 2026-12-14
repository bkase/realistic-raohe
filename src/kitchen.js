import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { asset } from './assets.js'

function page(w,h){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  return c.getContext('2d',{willReadFrequently:true})
}
function maps(w,h){
  const color=page(w,h),relief=page(w,h)
  const base=new T.CanvasTexture(color.canvas)
  const packed=new T.CanvasTexture(relief.canvas)
  base.colorSpace=T.SRGBColorSpace
  base.anisotropy=packed.anisotropy=4
  return {color,relief,base,packed,w,h}
}

// Linear data atlas. Red carries micro-relief, green roughness and blue the
// fraction of exposed metal. Seasoning and dried oil dull the steel beneath.
function derive(sheet,counter=false){
  const {color,relief,w,h}=sheet
  const image=color.getImageData(0,0,w,h)
  const heights=relief.createImageData(w,h)
  const a=image.data,p=heights.data
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const k=(j*w+i)*4
    const tile=counter?0:Math.floor(3*j/h)*3+Math.floor(3*i/w)
    const l=(a[k]+a[k+1]*2+a[k+2])*.25
    const warm=Math.min(1,Math.max(0,(a[k]-a[k+2]-10)*.016))
    const slope=Math.min(80,Math.abs(l-a[Math.max(k-4,0)]))
    if(tile<2){
      // Suppress the reference highlights. The scene's own environment
      // and practical lights supply the strong moving reflections.
      const mix=(1-warm)*(tile===0?.62:.42)
      for(let c=0;c<3;c++)a[k+c]=a[k+c]*(1-mix)+(206+c*2)*mix
      p[k]=l*.7+warm*58
      p[k+1]=75+(205-l)*.22+warm*53+slope*.35
      p[k+2]=230-warm*196
    }else{
      p[k]=l
      p[k+1]=tile===2?146-l*.36:tile===6||tile===7?122-l*.22:74-l*.124
      p[k+2]=tile===2?92:0
    }
    p[k+3]=255
  }
  color.putImageData(image,0,0)
  relief.putImageData(heights,0,0)
  sheet.base.needsUpdate=sheet.packed.needsUpdate=true
}

function countertop(sheet,image){
  const {color:c,w,h}=sheet
  const edge=image.naturalWidth/3-12
  let state=4898
  const rand=()=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296}
  // Blend overlapping wipes. No seam along the long edge of the table.
  for(let i=0;i<4;i++){
    c.save()
    c.translate(i*h+(i%2?h:0),0);c.scale(i%2?-1:1,1)
    c.drawImage(image,6,6,edge,edge,0,0,h,h)
    c.restore()
  }
  for(let i=0;i<1000;i++){
    const x=rand()*w,y=rand()*h
    c.strokeStyle=rand()<.5?'#42322039':'#fff8de4a'
    c.lineWidth=.2+rand()*.92
    c.beginPath();c.moveTo(x,y)
    c.quadraticCurveTo(x+12,y+rand()*28-14,x+1+rand()*86,y+rand()*67-33);c.stroke()
  }
  for(let i=0;i<500;i++){
    const x=w*(.36+.27*rand()),y=rand()*h
    const r=.54+rand()**6*3.8
    c.fillStyle=rand()<.6?'#6c270b90':'#371a0ed1'
    c.beginPath();c.ellipse(x,y,r,.74*r,rand(),0,Math.PI*2);c.fill()
    c.fillStyle='#fff8b983';c.fillRect(x-r*.6,y-r*.5,r*.73,.8)
  }
  derive(sheet,true)
}

export function kitchenMaterials(ctx){
  const cooking=maps(1248,1248),counter=maps(1536,384)
  const image=new Image()
  image.src=asset('cooking.webp')
  ctx.models.push(image.decode().then(()=>{
    cooking.color.drawImage(image,0,0,cooking.w,cooking.h)
    derive(cooking)
    countertop(counter,image)
  }))
  const materials=new Map(),meshes=new WeakMap(),rounded=new Map()
  const names=['brushed','seasoned','cast','broth','beef','oil','fried','bun','squid','table']
  const scales=[.0013,.0014,.0036,.0017,.0031,.0027,.0029,.0017,.002,.00125]
  function surface(name,color=0xffffff){
    const cell=names.indexOf(name)
    if(cell<0)throw new Error('Unknown kitchen material '+name)
    const key=cell+'/'+color
    if(!materials.has(key)){
      const {base,packed}=cell===9?counter:cooking
      const m=new T.MeshStandardMaterial({color,map:base,bumpMap:packed,bumpScale:scales[cell],
        roughnessMap:packed,roughness:1,metalness:1,metalnessMap:packed})
      if(cell<9)m.userData.kitchenCell=cell
      materials.set(key,m)
    }
    return materials.get(key)
  }
  function wrap(geo,material){
    const n=material.userData.kitchenCell
    if(n===undefined)return geo
    if(!meshes.has(geo))meshes.set(geo,new Map())
    const cells=meshes.get(geo)
    if(!cells.has(n)){
      const mapped=geo.clone()
      const uv=mapped.attributes.uv
      const u=n%3,v=2-Math.floor(n/3)
      for(let i=0;i<uv.count;i++){
        uv.setXY(i,(u+.022+.956*uv.getX(i))/3,(v+.022+.956*uv.getY(i))/3)
      }
      cells.set(n,mapped)
    }
    return cells.get(n)
  }
  function bevel(w,h,d,r){
    const id=[w,h,d,r].join('/')
    if(!rounded.has(id))rounded.set(id,new RoundedBoxGeometry(w,h,d,1,r))
    return rounded.get(id)
  }
  return {surface,wrap,bevel}
}

// Turned sheet-metal and ceramic profiles, with UV height following the
// profile length. Keeping the return lip makes the inside wall visible.
const profiles=new Map()
export function vessel(c,m,x,y,z,points,segments=44){
  const key=[segments,...points.flat()].join('/')
  if(!profiles.has(key)){
    const total=[0]
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i]
      total.push(total.at(-1)+Math.hypot(b[1]-a[1],b[0]-a[0]))
    }
    const g=new T.LatheGeometry(points.map(([x,y])=>new T.Vector2(x,y)),segments)
    const uv=g.attributes.uv
    for(let i=0;i<uv.count;i++)uv.setY(i,total[i%points.length]/total.at(-1))
    profiles.set(key,g)
  }
  return c.mesh(profiles.get(key),m,x,y,z)
}

// One folded full leaf or a small strip of chopped greens. The central vein
// stays raised while each half curls and wrinkles independently of the other.
const leaves=[]
export function leaf(c,x,y,z,yaw,pitch,length,width,tint,variant=0){
  if(!leaves[variant]){
    const g=new T.PlaneGeometry(1,1,4,6)
    const {position,uv}=g.attributes,colors=[]
    for(let i=0;i<position.count;i++){
      const s=uv.getX(i)*2-1,t=uv.getY(i)
      const k=Math.sin(Math.PI*t)**.65
      const scallop=1-.132*Math.sin(22*t+variant)*s
      const vein=(1-Math.abs(s))**3
      position.setXYZ(i,s*(.2+.8*k)*scallop,
        .15*k-.06*Math.abs(s)*k+.036*Math.sin(t*26+variant)*s+.025*vein,t)
      const f=1.2-.4*t+.44*vein
      colors.push(f,f,f)
    }
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    g.computeVertexNormals()
    leaves[variant]=g
  }
  const m=c.mat(tint,'leaf')
  return c.mesh(leaves[variant],m,x,y,z,width,length,length).rotateY(yaw).rotateX(pitch)
}
