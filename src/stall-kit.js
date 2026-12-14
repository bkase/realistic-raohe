import * as T from 'three'

export const PI=Math.PI, tau=2*Math.PI
export const charcoal=0x1e1916, ink=0x2b2420, paper=0xfdf0d9, bamboo=0xdeaa64

export function createKit(ctx,art,r) {
  const {mat}=art
  const lean=ctx.mobile||ctx.compact
  const boxGeo=new T.BoxGeometry()
  const shadowGeo=new T.PlaneGeometry(1,1)
  const sphere=new T.SphereGeometry(1,lean?8:10,lean?5:7)
  const bead=new T.SphereGeometry(1,6,4)
  const crumb=new T.IcosahedronGeometry(1)
  const speck=new T.OctahedronGeometry(1)
  // A soft-edged, uneven cut with a continuous UV seam. Vary its orientation
  // and aspect ratio along a skewer to avoid a row of identical cubes.
  const morsel=new T.SphereGeometry(1,lean?9:13,lean?6:9)
  const p=morsel.attributes.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const warp=1+.095*Math.sin(5*x+4*z)*Math.cos(3*y)+.053*Math.sin(9*z-5*y+3*x)
    const round=a=>Math.sign(a)*Math.pow(Math.abs(a),.68)*warp
    p.setXYZ(i,round(x),round(y),round(z))
  }
  morsel.computeVertexNormals()
  const cylinderCache=new Map(),loopCache=new Map()
  const phase=new T.Object3D()
  const fx={bubbles:[],foam:[],fire:[],fans:[]}
  const variants=new Uint8Array(13)

  function animateInstances(parts,geo,material,update){
    if(!parts.length)return
    const mesh=new T.InstancedMesh(geo,material,parts.length)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled=false
    ctx.scene.add(mesh)
    ctx.tick((t,dt,camera)=>{
      let count=0
      for(const p of parts){
        if(Math.abs(camera.position.z-p.z)>12 || Math.abs(camera.position.x-p.x)>10) continue
        phase.rotation.set(0,0,0)
        update(p,t,phase)
        phase.updateMatrix()
        mesh.setMatrixAt(count++,phase.matrix)
      }
      mesh.count=count
      mesh.instanceMatrix.needsUpdate=true
    })
  }
  function animate(){
    const bubble=(p,t,o)=>{
      const n=(t*p.rate+p.seed)%1
      const rad=p.r*Math.sin(Math.PI*Math.sqrt(n))*.93
      o.position.set(p.x+p.dx*n,p.y+Math.sin(n*PI)*p.r*.85,p.z+p.dz*n)
      o.scale.set(rad,.67*rad,rad)
    }
    animateInstances(fx.bubbles,bead,mat(0x9c571d,'glaze'),bubble)
    animateInstances(fx.foam,bead,mat(0xffdb92,'glaze'),bubble)
    animateInstances(fx.fire,new T.ConeGeometry(1,1,6),mat(0x2b80ff,'glow'),(p,t,o)=>{
      const s=.7+.3*Math.sin(27*t+p.seed)
      o.position.set(p.x,p.y+s*.021,p.z)
      o.scale.set(.011,.064*s,.011)
      o.rotation.z=.23*Math.sin(t*16+p.seed)
    })
    animateInstances(fx.fans,new T.BoxGeometry(1,1,1),mat(0x628999,'coat'),(p,t,o)=>{
      const a=p.seed+t*35
      o.position.set(p.x,p.y+.073*Math.sin(a),p.z+p.side*.073*Math.cos(a))
      o.rotation.set(0,-p.side*PI*.5,a,'YXZ')
      o.scale.set(.113,.064,.01)
    })
  }
  return {animate, cart(stall){
    const {x,z,rot,side,w,d,index,center,type}=stall
    const group=new T.Group()
    group.name='Cart '+index+' • '+type
    group.userData.variant=type===0?(center?0:1+variants[type]++%2):variants[type]++%3
    if(center && type!==0 && index%3===1)group.userData.variant=0
    group.position.set(x,0,z)
    group.rotation.y=rot
    ctx.world.add(group)

    function mesh(geometry,material,x,y,z,sx=1,sy=1,sz=1){
      const m=mat(material)
      const o=new T.Mesh(art.wrap(geometry,m),m)
      o.position.set(x,y,z)
      o.scale.set(sx,sy,sz)
      group.add(o)
      return o
    }
    const box=(m,x,y,z,a,b,c)=>mesh(boxGeo,m,x,y,z,a,b,c)
    const rounded=(m,x,y,z,w,h,d,r=.006)=>mesh(art.bevel(w,h,d,r),m,x,y,z)
    function contact(x,y,z,w,d=w){
      mesh(shadowGeo,art.shade,x,y+.0015,z,w,d,1).rotation.x=-PI*.5
    }
    const ball=(m,x,y,z,a,b=a,c=a)=>mesh(sphere,m,x,y,z,a,b,c)
    const dot=(m,x,y,z,a,b=a,c=a)=>mesh(Math.max(a,b,c)<.012?crumb:bead,m,x,y,z,a,b,c)
    const bit=(m,x,y,z,a,b=a,c=a)=>mesh(a<.024?speck:crumb,m,x,y,z,a,b,c)
    const cut=(m,x,y,z,a,b,c)=>mesh(morsel,m,x,y,z,a,b,c)

    function cyl(m,x,y,z,top,height,bottom=top,n=16,open=false){
      if(top<=.018) n=Math.min(n,5)
      if(top>.018&&top<.095)n=Math.min(n,10)
      if(lean && n>12)n=Math.max(12,Math.round(.72*n))
      const ratio=Math.round(bottom/top*100)/100
      const key=ratio+'-'+n+'-'+open
      if(!cylinderCache.has(key)) cylinderCache.set(key,new T.CylinderGeometry(1,ratio,1,n,1,open))
      return mesh(cylinderCache.get(key),m,x,y,z,top,height,top)
    }
    function ring(m,x,y,z,radius,gauge,n=20,arcs=5){
      if(gauge<.006 && radius<.134)n=Math.min(n,13)
      if(gauge<.009) arcs=4
      if(lean){
        arcs=Math.min(arcs,4)
        n=Math.max(8,Math.round(n*.75))
      }
      const ratio=Math.round(gauge/radius*200)/200
      const key=ratio+'-'+n+'-'+arcs
      if(!loopCache.has(key)) loopCache.set(key,new T.TorusGeometry(1,ratio,arcs,n))
      const o=mesh(loopCache.get(key),m,x,y,z,radius,radius,radius)
      o.rotation.x=PI*.5
      return o
    }
    function rod(m,a,b,gauge,n=4){
      const p1=new T.Vector3(...a),p2=new T.Vector3(...b)
      const o=cyl(m,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,gauge,p1.distanceTo(p2),gauge,n,true)
      o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),p2.sub(p1).normalize())
      return o
    }
    function bend(m,points,radius,segments=8,steps=5){
      const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
      return mesh(new T.TubeGeometry(curve,lean?Math.max(4,Math.round(.72*segments)):segments,radius,lean?Math.min(4,steps):steps,false),m,0,0,0)
    }
    function coords(a,b,c){return [x-side*c,b,z+side*a]}
    function light(a,b,c,color,power,radius,fixture){ctx.light(...coords(a,b,c),color,power,radius,fixture)}
    function heat(a,b,c,r,strength,kind){ctx.heat(...coords(a,b,c),r,strength,kind)}
    function shelter(a,c,w,d,height,parasol){ctx.shelter(x-side*c,z+side*a,d,w,height,parasol)}
    function shadow(a,c,w,d,opacity){ctx.shadow(x-side*c,z+side*a,d,w,opacity)}
    function fxPoint(name,a,b,c,extra={}){
      const [px,py,pz]=coords(a,b,c)
      fx[name].push({x:px,y:py,z:pz,seed:r()*10,...extra})
    }
    function sign(style,a,b,c,w,h,angle,mode,tilt,roll){
      return art.sign(group,type,style,a,b,c,w,h,angle,mode,tilt,roll)
    }
    const pick=(values)=>values[Math.floor(r()*values.length)]
    return {...stall,...art,lean,r,pick,box,rounded,ball,dot,bit,cut,ring,cyl,mesh,rod,bend,sign,heat,light,shelter,shadow,fxPoint,group,contact,front:d*.5,H:.87+(.03*r())}
  }}
}
