import * as T from 'three'
import {surfaceImage} from './assets.js'

export function architectureTools(ctx) {
  let seed = 71461
  function random(a = 0, b = 1) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return a + (b - a) * (seed / 4294967296)
  }
  const choose = a => a[Math.floor(random(0, a.length))]
  const palette = new Map()
  const finish = (c,roughness=.78,metalness=.05) => {
    const key = c+'-'+roughness+'-'+metalness
    if (!palette.has(key)) palette.set(key,new T.MeshStandardMaterial({color:c, roughness, metalness}))
    return palette.get(key)
  }
  const glow = (c,l=1) => {
    const key = c+'*'+l
    if (!palette.has(key)) palette.set(key,new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(l)}))
    return palette.get(key)
  }
  const canvas = (width,height,paint,light=1) => {
    const c = document.createElement('canvas')
    c.width=width
    c.height=height
    paint(c.getContext('2d'),width,height)
    const map = new T.CanvasTexture(surfaceImage(ctx,c,Math.max(width,height)>2500?1728:896))
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=ctx.mobile?2:4
    return light ? new T.MeshBasicMaterial({map,color:new T.Color().setScalar(light)}) :
      new T.MeshStandardMaterial({map,roughness:.8})
  }
  const lean=ctx.mobile||ctx.compact
  const cube = new T.BoxGeometry(), sheet = new T.PlaneGeometry(),
    rod = new T.CylinderGeometry(1,1,1,6), bulb = new T.IcosahedronGeometry(1,0),
    round = new T.SphereGeometry(1,lean?9:12,lean?6:8)
  const up = new T.Vector3(0,1,0), edge = new T.Vector3()
  function group(p,x=0,y=0,z=0,angle=0) {
    const g = new T.Group()
    p.add(g)
    g.position.set(x,y,z)
    g.rotation.y=angle
    return g
  }
  function draw(p,g,m,x,y,z,sx=1,sy=1,sz=1) {
    const o=new T.Mesh(g,typeof m==='number'?finish(m):m)
    o.position.set(x,y,z)
    o.scale.set(sx,sy,sz)
    p.add(o)
    return o
  }
  const box = (p,m,x,y,z,w,h,d) => draw(p,cube,m,x,y,z,w,h,d)
  const plane = (p,m,x,y,z,w,h,angle=0) => {
    const a=draw(p,sheet,m,x,y,z,w,h)
    a.rotation.y=angle
    return a
  }
  const dot = (p,m,x,y,z,r,ry=r,rz=r) => draw(p,bulb,m,x,y,z,r,ry,rz)
  const orb = (p,m,x,y,z,r,ry=r,rz=r) => draw(p,round,m,x,y,z,r,ry,rz)
  const cylinder = (p,m,x,y,z,r,h) => draw(p,rod,m,x,y,z,r,h,r)
  function line(p,m,a,b,r=.02,rect=false) {
    edge.set(b[0]-a[0],b[1]-a[1],b[2]-a[2])
    const obj=draw(p,rect?cube:rod,m,(a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5,r,edge.length()+.003,r)
    obj.quaternion.setFromUnitVectors(up,edge.normalize())
    return obj
  }
  function path(p,m,points,width,rect=false) {
    for (let i=1;i<points.length;i++) line(p,m,points[i-1],points[i],width,rect)
  }
  function curve(p,m,controls,r,n=16) {
    const shape=new T.CatmullRomCurve3(controls.map(a=>new T.Vector3(...a)))
    const g=new T.TubeGeometry(shape,lean?Math.max(4,Math.round(n*.7)):n,r,lean?4:5)
    return draw(p,g,m,0,0,0)
  }
  function string(p,m,a,b,size=.032,spacing=.092) {
    const n=Math.max(1,Math.round(Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])/spacing))
    for(let i=0;i<n;i++) {
      const t=i/n
      dot(p,m,a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t,size)
    }
  }
  return {ctx,random,choose,group,finish,glow,canvas,draw,box,plane,dot,orb,cylinder,line,path,curve,string}
}
