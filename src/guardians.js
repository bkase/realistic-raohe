import * as T from 'three'
import {DecalGeometry} from 'three/addons/geometries/DecalGeometry.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {asset} from './assets.js'
import {variation,weather} from './archFinishes.js'

// Baked by tools/guardians.py. All distances, including the relief, are
// in metres. The same surface gradient shades the three simplifications.
function readLevels(buffer){
  const reader=new DataView(buffer)
  let cursor=0
  function piece(){
    const n=reader.getUint32(cursor,true),faces=reader.getUint32(cursor+4,true)
    cursor+=8
    const g=new T.BufferGeometry()
    const positions=new Float32Array(n*3),normals=new Int8Array(n*3)
    const color=new Uint8Array(n*3),uv=new Float32Array(n*2)
    for(let i=0;i<n;i++,cursor+=10){
      const j=3*i
      const x=reader.getInt16(cursor,true)*.00005
      const y=reader.getInt16(cursor+2,true)*.00005
      const z=reader.getInt16(cursor+4,true)*.00005
      positions[j]=x;positions[j+1]=y;positions[j+2]=z
      for(let k=0;k<3;k++)normals[j+k]=reader.getInt8(cursor+6+k)
      // Soil and water settle into the carved recesses. Exposed ridges
      // and the polished upper surfaces stay a little paler.
      const ao=reader.getUint8(cursor+9)
      const light=ao*(.938+.055*normals[j+1]/127)
      color[j]=light;color[j+1]=light*(.94+.06*ao/255);color[j+2]=light*(.87+.13*ao/255)
      uv[2*i]=.42+1.45*x+.93*z
      uv[2*i+1]=1.48*y-.69*z+.06*x
    }
    g.setAttribute('position',new T.BufferAttribute(positions,3))
    g.setAttribute('normal',new T.BufferAttribute(normals,3,true))
    g.setAttribute('color',new T.BufferAttribute(color,3,true))
    g.setAttribute('uv',new T.BufferAttribute(uv,2))
    g.setIndex(new T.BufferAttribute(new Uint16Array(buffer,cursor,3*faces),1))
    cursor+=6*faces
    g.computeBoundingSphere()
    return g
  }
  return [[piece(),piece(),piece()],[piece(),piece(),piece()]]
}

function stoneware(k){
  const r=variation(12473)
  const grain=k.canvas(768,768,(c,w,h)=>{
    c.fillStyle='#f2f4f5';c.fillRect(0,0,w,h)
    weather(c,w,h,r,.58)
    const image=c.getImageData(0,0,w,h),a=image.data
    for(let i=0;i<a.length;i+=4){
      const diff=(r()+r()-1)*67-(r()<.023?83:0)
      a[i]+=diff;a[i+1]+=diff;a[i+2]+=diff
    }
    c.putImageData(image,0,0)
    for(let i=0;i<2400;i++){
      const x=r(0,w),y=r(0,h),size=r(.45,1.96)
      c.fillStyle='#47371f42';c.fillRect(x,y,size,1.13*size)
      c.fillStyle='#fcfffc60';c.fillRect(x,y+size,size,.83)
    }
  },0).map
  grain.wrapS=grain.wrapT=T.MirroredRepeatWrapping
  const rock=new T.MeshStandardMaterial({color:0xaba9a0,map:grain,bumpMap:grain,bumpScale:.00125,
    roughness:.728,roughnessMap:grain,metalness:.069,vertexColors:true})
  const trim=rock.clone()
  trim.vertexColors=false
  trim.color.set(0xbbb9ab)
  trim.roughness=.74
  const body=trim.clone()
  body.color.set(0x8a8b82)
  const foot=trim.clone()
  foot.color.set(0x555953)
  return {rock,trim,body,foot}
}

// The lettering hugs the breast instead of floating in a flat rectangle.
function dateStamp(k,mesh,side){
  const mark=k.canvas(176,384,(c,w,h)=>{
    c.clearRect(0,0,w,h)
    c.textAlign='center';c.font='bold 89px Brush'
    const r=variation(595)
    for(let i=0;i<4;i++){
      c.fillStyle='#392414'
      c.fillText('嘉慶癸亥'[i],88,86+i*92)
      c.fillStyle='#eeb954'
      c.fillText('嘉慶癸亥'[i],87,83+i*92)
    }
    c.globalCompositeOperation='destination-out'
    c.fillStyle='#411b038a'
    for(let i=0;i<1900;i++)c.fillRect(r()*w,r()*h,r(1,3.4),r(1,4.1))
  },0)
  mark.alphaTest=.38;mark.roughness=.37;mark.metalness=.46
  mark.emissiveMap=mark.map;mark.emissive.setScalar(.28)
  mark.polygonOffset=true;mark.polygonOffsetFactor=-2;mark.polygonOffsetUnits=-2
  const g=new DecalGeometry(mesh,new T.Vector3(.129*side,.576,.195),
    new T.Euler(0,.47*side,side*-.26,'YXZ'),new T.Vector3(.09,.182,.178))
  const stamp=new T.Mesh(g,mark)
  stamp.layers.set(1);mesh.add(stamp)
  return stamp
}

// The overhanging toes, ball and cub cast different contact patches. Bake
// the underside onto the cap so the soft shadow also survives oblique views.
function footing(k,mesh,shape,side){
  const contact=k.canvas(256,256,(c,w)=>{
    function shade(x,z,sx,sz,density){
      c.save();c.translate(w*(.5+x/.9),w*(.5+z/.94));c.scale(w*sx,w*sz)
      const g=c.createRadialGradient(0,0,.05,0,0,1)
      g.addColorStop(0,'rgba(0,0,0,'+density+')')
      g.addColorStop(.48,'rgba(0,0,0,'+density*.81+')')
      g.addColorStop(1,'rgba(0,0,0,0)')
      c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
    }
    shade(0,-.085,.481,.39,.88)
    for(const s of [-1,1])shade(s*.228,.025,.145,.231,.82)
    shade(side*.175,.251,.151,.155,.89)
    if(side===1)shade(-.175,.263,.165,.157,.88)
    else shade(.024,.275,.309,.149,.81)
    const p=shape.attributes.position
    for(let i=0;i<p.count;i++){
      const y=p.getY(i)
      if(y<.04)shade(p.getX(i),p.getZ(i),.027+y,.027+y,.198*(1-y/.04))
    }
  },1)
  contact.transparent=true
  contact.depthWrite=false
  k.plane(mesh,contact,0,.0008,0,.9,.94).rotation.x=-Math.PI/2
}

function pedestal(k,p,m){
  const {trim,body,foot}=m
  const courses=[
    [0,.076,1.027,1.041,foot],[.075,.108,1.006,1.012,trim],
    [.107,.129,.954,.974,body],[.128,.362,.91,.937,body],
    [.36,.397,.95,.973,trim],[.396,.446,1,.993,body],
    [.445,.462,.957,.964,foot],[.46,.512,.978,.987,trim],
    [.51,.55,.931,.966,body]
  ]
  for(const [a,b,w,d,mat] of courses){
    k.draw(p,new RoundedBoxGeometry(w,b-a,d,1,.008),mat,0,(a+b)*.5,0)
  }
  // Cramp joints and a shallow lotus relief on all four faces.
  for(let i=0;i<4;i++){
    const frame=k.group(p,0,.245,0,Math.PI*.5*i)
    const z=i%2?.455:.469
    for(const j of [-1,1]){
      k.box(frame,foot,0,.088*j,z,.786,.008,.008)
      k.box(frame,foot,.391*j,0,z,.008,.176,.008)
      const vine=Array.from({length:17},(_,t)=>[j*(.052+t*.019),.035*Math.sin(t*.494),z])
      k.curve(frame,trim,vine,.0077,18)
      for(let a=0;a<4;a++){
        const point=vine[2+a*3]
        const petal=k.orb(frame,body,...point,.042,.015,.012)
        petal.rotation.z=.72*j*(a%2?1:-1)
      }
    }
    for(let j=-3;j<=3;j++){
      const a=j*.48
      k.orb(frame,trim,.047*Math.sin(a),.044*Math.cos(a)-.021,z+.002,.017,.04,.015).rotation.z=-a
    }
    k.orb(frame,body,0,-.025,z+.008,.051,.02,.014)
  }
}

export function guardians(k,parent){
  const {ctx}=k,materials=stoneware(k)
  const locations=[]
  for(const side of [-1,1]){
    const base=k.group(parent,side*2.204,0,2.09,-side*.265)
    pedestal(k,base,materials)
    base.updateWorldMatrix(true,false)
    const place=base.localToWorld(new T.Vector3(0,.551,0))
    const x=place.x,z=place.z
    ctx.block(x,z,1.114,1.124)
    ctx.shadow(x,z,1.45,1.51,.93)
    ctx.light(x-side*.82,2.55,z+1.273,0xdde9ff,3.75,3.67,true)
    locations.push({side,place,rotation:base.rotation.y})
  }
  ctx.models.push(fetch(asset('architecture/guardians.bin')).then(response=>{
    if(!response.ok)throw new Error('Missing temple sculpture data')
    return response.arrayBuffer()
  }).then(buffer=>{
    const pair=readLevels(buffer)
    // Keep each sculpture in a single draw outside the merged facade, so
    // a visitor in the market aisle pays only for the distant silhouette.
    for(const [i,{side,place,rotation}] of locations.entries()){
      const levels=pair[i]
      const mesh=new T.Mesh(levels[0],materials.rock)
      const stamp=dateStamp(k,mesh,side)
      footing(k,mesh,levels[0],side)
      mesh.name=side<0?'Ciyou • Lioness and cub':'Ciyou • Lion and ball'
      mesh.position.copy(place)
      mesh.rotation.y=rotation
      // Feed the close carvings and inscription to the same startup pass as
      // the street, so approaching the temple never uploads a new mesh.
      const extras=ctx.preloadMeshes??=[]
      extras.push([levels[0],mesh],[levels[1],mesh],[stamp.geometry,stamp])
      stamp.visible=false
      mesh.geometry=levels[2]
      ctx.scene.add(mesh)
      ctx.tick((t,dt,camera)=>{
        const d=mesh.position.distanceToSquared(camera.position)
        mesh.geometry=levels[d<20?0:d<136?1:2]
        stamp.visible=d<20
      })
    }
  }))
}
