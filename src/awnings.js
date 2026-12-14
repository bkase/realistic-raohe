import * as T from 'three'
import {PI,tau,ink,charcoal} from './stall-kit.js'

// Form a pitched, sagging tarp from individually coloured strips. The UV
// coordinates stay continuous so grime and runoff don't repeat on each stripe.
function roof(c,back,lip,width,eave,high,tint,striped){
  const {r,mat,center,mesh,rod,darkSteel}=c
  const stripes=striped?14:10
  const geo = new T.PlaneGeometry(width,lip-back,stripes*3,10)
  const {position,uv}=geo.attributes
  const tilt=r()*.095-.05, depth=.045+r()*.156
  const surface=(u,v)=>{
    const x=(u-.5)*width,z=back+(lip-back)*v
    const ridge=center?1-Math.abs(2*v-1):1-v
    const slack=Math.sin(PI*u)*Math.sin(PI*v)
    const ripple=Math.sin(9*PI*u+v)*.012+Math.cos(27*PI*u+.81*v)*.009
    return [x,eave+ridge*high-tilt*x-depth*slack+ripple-.052*Math.sin(PI*u),z]
  }
  for(let i=0;i<position.count;i++){
    const [x,y,z]=surface(uv.getX(i),1-uv.getY(i))
    position.setXYZ(i,x,y,z)
  }
  geo.computeVertexNormals()
  const roof=geo.toNonIndexed()
  const tc=roof.attributes.uv, colors=[]
  const red=new T.Color(tint),cream=new T.Color(0xf7e8c9)
  for(let i=0;i<tc.count;i+=3){
    const u=(tc.getX(i)+tc.getX(i+1)+tc.getX(i+2))/3
    const col=striped && Math.floor(u*stripes)%2===0?cream:red
    for(let k=0;k<3;k++)colors.push(col.r,col.g,col.b)
  }
  roof.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const fabric=mat(0xffffff,'fabric')
  fabric.vertexColors=true
  mesh(roof,fabric,0,0,0)
  const hem=.094+.105*r(),fronts=center?[0,1]:[1]
  // Valance with a scalloped lower edge and a metal roller behind it.
  for(const v of fronts){
    for(let i=0;i<stripes;i++){
      const valance=new T.PlaneGeometry(1,1,8,4)
      const {uv,position}=valance.attributes
      for(let j=0;j<position.count;j++){
        const t=uv.getX(j),a=uv.getY(j)
        const [x,y,z]=surface((i+t)/stripes,v)
        const u=(i+t)/stripes
        const wave=Math.sin(u*124+a*1.7+c.index)+.46*Math.cos(u*81-a*2)
        position.setXYZ(j,x,y-(1-a)*(hem+.035*Math.sin(t*PI)+.013*Math.sin(17*u+c.index)),
          z+(1-a)*(.017*wave+.024*Math.sin(u*32)))
      }
      valance.computeVertexNormals()
      mesh(valance,mat(striped && i%2===0?0xf7ebce:tint,'fabric'),0,0,0)
      // A turned, stitched edge holds a few drops before they fall.
      const edge=Array.from({length:9},(_,k)=>new T.Vector3().fromBufferAttribute(position,36+k).toArray())
      c.bend(c.mat(striped?0xdbc8ac:0x392729,'fabric'),edge,.0038,9,4)
      if(i%2===0){
        const [a,b,d]=edge[4]
        c.dot(c.steel,a,b-.004,d,.004,.005+.004*Math.sin(i+c.index),.004)
      }
    }
    const a=surface(0,v),b=surface(1,v)
    a[1]-=.08;b[1]-=.08
    rod(darkSteel,a,b,.024,10)
  }
  for(const u of [.02,.35,.67,.98]){
    const start=surface(u,0),end=surface(u,1),middle=surface(u,.5)
    for(const p of [start,end,middle])p[1]-=.049
    rod(darkSteel,start,middle,.014)
    rod(darkSteel,middle,end,.014)
    rod(darkSteel,[middle[0],middle[1]+.062,middle[2]],middle,.012)
  }
}

// Ribbed lanterns have a thin-paper highlight gradient and pleats in the
// silhouette. Share a single geometry, with a separate brass cap and tassel.
function lanternBody(){
  const points=[]
  for(let i=0;i<=24;i++){
    const a=(i/24-.5)*PI*.78
    points.push(new T.Vector2(Math.cos(a)*(i%2===1?.966:1),1.21*Math.sin(a)))
  }
  const g=new T.LatheGeometry(points,14),p=g.attributes.position
  const colors=[]
  for(let i=0;i<p.count;i++){
    const y=Math.abs(p.getY(i))
    const f=(1-y*y*.46)*(i%25%2?.59:1)
    colors.push(2.2*f,.069*f,.021*f)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  return g
}
const lanternGeometry=lanternBody()
const lanternPaper=new T.MeshBasicMaterial({vertexColors:true})
const warmLamp=new T.MeshBasicMaterial({color:new T.Color(13.6,7.4,3.27)})
const whiteLamp=new T.MeshBasicMaterial({color:new T.Color(9.5,10.8,13.5)})

function lantern(c,x,top,z,rad){
  const {r,mesh,light,cyl,rod}=c
  const y=top-rad*1.51-r()*.11
  rod(ink,[x,top,z],[x,y+rad*1.15,z],.005)
  mesh(lanternGeometry,lanternPaper,x,y,z,rad,rad,rad)
  for(const side of [-1,1])cyl(0x44220f,x,y+side*rad*1.133,z,rad*.392,.039,rad*.392,10)
  cyl(0xe89719,x,y-rad*1.32,z,.027,.036,.023,8)
  cyl(0xb8130e,x,y-rad*1.32-.065,z,.012,.11,.026,9)
  light(x,y,z,0xff420e,.9,2.2)
}
function filament(c,x,y,z,top,warm){
  const {rod,cyl,ball,ring,mat,steel,light}=c
  const col=warm?0xffc88e:0xc8ddff
  rod(charcoal,[x,top,z],[x,y+.077,z],.006)
  cyl(ink,x,y+.082,z,.026,.071,.033,10)
  cyl(steel,x,y+.053,z,.036,.042,.091,13,true)
  ring(steel,x,y+.032,z,.091,.005,12,4)
  ball(warm?warmLamp:whiteLamp,x,y+.004,z,.047,.061,.047)
  light(x,y-.011,z,col,1.98,3.36,true)
}

// The paper is clipped to a scrap of backing board. Make the clips, bent
// wire handles and hangers in the same local frame as the tilted paper.
const cardFace=new T.PlaneGeometry(1,1)
function priceCard(c,x,y,z,yaw,roll,w,hangY,hangZ){
  const {type,card,mesh,box,rod,bend,steel,darkSteel}=c
  const h=w*.6
  const pose=new T.Quaternion().setFromEuler(new T.Euler(-.044,yaw,roll,'YXZ'))
  const at=(a,b,d)=>new T.Vector3(a,b,d).applyQuaternion(pose).add(new T.Vector3(x,y,z)).toArray()
  box(type%2?0x463931:0xc6beb1,x,y,z,w+.009,h+.011,.009).quaternion.copy(pose)
  mesh(cardFace,card(type),...at(0,0,.0052),w,h).quaternion.copy(pose)
  for(const s of [-1,1]){
    const a=s*.414*w,b=h*.5-.012
    box(darkSteel,...at(a,b,.006),.046,.031,.019).quaternion.copy(pose)
    bend(steel,[at(a-.017,b,.017),at(a-.011,b+.045,.009),at(a+.011,b+.045,.009),at(a+.017,b,.017)],.002,7,4)
    const t=at(a,b+.044,.01)
    rod(charcoal,t,type===0?[x-.054,hangY,t[2]]:[t[0]-.015,hangY,hangZ],.0034)
  }
}

function curtain(c,x,top,z,w,height,angle){
  const {r,glass,mesh,box,steel}=c
  const g=new T.PlaneGeometry(1,1,18,8)
  const {position,uv}=g.attributes
  const phase=r()*6
  for(let i=0;i<position.count;i++){
    const u=uv.getX(i),v=uv.getY(i)
    const a=u*21+Math.sin(v*3+phase)
    const wave=.034*Math.sin(a)+.012*Math.cos(a*2.72)
    position.setXYZ(i,(u-.5)*w+.014*(1-v)*Math.sin(6*v+phase),
      height*(v-1)+.017*Math.cos(a)*(1-v),wave*(1-.7*v)-.058*Math.sin(4*v)*Math.cos(a*.22))
  }
  g.computeVertexNormals()
  mesh(g,glass,x,top,z).rotation.y=angle
  box(steel,x,top,z,w,.025,.026).rotation.y=angle
  for(let i=0;i<6;i++){
    const dx=(i/5-.5)*w*.968
    box(ink,x+Math.cos(angle)*dx,top-.019,z-Math.sin(angle)*dx,.032,.046,.052).rotation.y=angle
  }
}

export function coverCart(c) {
  const {r,w,d,center,index,type,pick,sign,mat,box,cyl,rod,bend,light,steel,darkSteel,front,shelter}=c
  const pepper=type===0 && center
  const palette=[0xc12a22,0x306e77,0xe46617,0x15539b,0x982c26,0x23525c,0xd42d19,0x22548c,0x86455a]
  const tint=pepper?0x251d19:pick(palette)
  const stripe=!pepper && (r()<.54)
  const width=w+.052+r()*.102
  const eave=pepper?2.75:2.36+r()*.406+(center?-.044:0)
  const rise=center?.252+r()*.226:.241+r()*.364
  const overhang=(center?.284:.34)+r()*(center?.305:.594)
  const back=-front-(center?(.22+.14*r()):.07),lip=front+overhang
  roof(c,back,lip,width,eave,rise,tint,stripe)
  for(const s of [-1,1]){
    const x=s*(w*.5-.088)
    const top=eave+(center?0:rise)
    rod(darkSteel,[x,.083,-front+.088],[x,top-.054,-front+.088],.029)
    rod(steel,[x,.067,front-.118],[x,eave-.051,front-.118],.022)
    rod(darkSteel,[x,eave-.344,front-.118],[x,eave-.057,lip-.04],.016)
    rod(darkSteel,[x,eave-.301,front-.118],[x,eave-.062,front-.601],.012)
    for(let i=0;i<3;i++)cyl(darkSteel,x,.651+.644*i,front-.118,.031,.055,.031,10)
    if(center)rod(ink,[x,eave-.082,-front+.088],[x,eave-.081,front-.118],.024)
    if(!center)rod(darkSteel,[x,top-.08,-front+.088],[x,eave-.04,lip],.013)
  }
  const rail=eave-.088
  box(darkSteel,0,rail,front-.118,w-.103,.037,.045)
  if(center)box(darkSteel,0,rail,-front+.088,w-.096,.051,.045)
  box(darkSteel,0,rail+.085,.032,w-.122,.04,.04)
  shelter(0,(back+lip)*.5,width,lip-back,eave+.061)
  const highSign=pepper || index%4===2 || (index%4===0 && !center)
  const signW=w*(r()*.211+.614)
  const signH=signW*(.171+r()*.05)
  const signY=highSign?eave+signH*.5-.015:eave-signH*.5+.008
  const signZ=highSign?lip-.066:front+.061
  const signX=(w-signW-.222)*(r()-.5)
  const housing=mat(pick([0x2b2822,0x6c1b10,0x373531,0x374236]),'coat')
  const mode=index%4===1?2:1
  box(housing,signX,signY,signZ,signW+.061,signH+.055,.124)
  sign(0,signX,signY,signZ+.064,signW,signH,0,mode)
  for(const s of [-1,1]){
    const sx=signX+s*(signW*.5-.038)
    if(highSign){
      rod(darkSteel,[sx,signY+signH*.39,signZ-.08],[sx,eave-.103,signZ-.483],.016)
      rod(darkSteel,[sx,signY,signZ-.081],[sx,eave-.112,signZ],.021)
    }else{
      rod(ink,[sx,signY,signZ-.035],[sx,rail+.096,front-.118],.013)
    }
    for(const sy of [-1,1]){
      cyl(darkSteel,sx,signY+sy*(signH*.5+.015),signZ+.062,.008,.01,.008,7).rotation.x=PI*.5
    }
  }
  const signColors=[0xff9d3c,0xffe1bf,0xffb02a,0xff5143,0xff411f,0xffc781,0xff4e27,0xc5ffa7,0xffad1f,0x53eba0,0xff5c92,0x50ffce,0xcafaff]
  light(signX,signY,signZ+.16,signColors[type],2.05,3.23)
  if(center){
    const rearSignH=.388+.059*r()
    const rearSignY=eave-.266
    box(housing,0,rearSignY,-front-.059,2.442,rearSignH+.042,.111)
    sign(0,0,rearSignY,-front-.117,2.405,rearSignH,PI,mode)
    light(0,rearSignY,-front-.199,signColors[type],1.39,2.85)
    const facing=c.side
    const sideY=eave-.105+(pepper?.174:0)
    const width=pepper?2.44:d
    box(housing,facing*(w*.5-.053),sideY,0,.12,pepper?.64:.484,width+.044)
    sign(0,facing*(w*.5+.009),sideY,0,width,pepper?.586:.443,facing*PI*.5,mode)
    light(facing*w*.5,sideY+.03,.021,signColors[type],1.37,3.15)
    if(pepper){
      for(const s of [-1,1]){
        box(steel,w*.5+.012,sideY+.313*s,0,.081,.036,width+.082)
        box(steel,w*.5+.012,sideY,width*.5*s,.081,.649,.042)
        const sx=w*.5-.068
        box(steel,sx,1.603,s*.851,.046,1.724,.052)
        rod(darkSteel,[sx,2.411,s*.853],[sx,2.58,s*1.202],.014)
      }
      box(steel,w*.5-.067,2.269,0,.055,.042,1.726)
      box(steel,w*.5-.011,2.35,.414,.047,.037,1.01)
      priceCard(c,w*.5+.042,2.044,.396,PI*.5,-.014,.822,2.35,.396)
      light(w*.5+.39,2.295,.442,0xfff6e0,.67,1.52)
    }
  }
  if(!center&&[2,5,7,11,12,17,20,23,26,43,45].includes(index)){
    const x=w*c.side*(index%3===0?.338:.237)
    const z=lip-.15,y=eave-.519
    priceCard(c,x,y,z,c.side*(.72+.13*(type%3)),.147*Math.sin(index*5.2),.518+.042*(index%3),rail,lip-.06)
    light(x,y+.02,z+.35,0xffeacf,.28,1.12)
  }
  if(index%3!==2){
    // Power bar, coiled leads and a taped splice across the front strut.
    const k=index%2===1?1:-1,x=k*(w*.5-.088),z=front-.119,y=rail-.067
    const ivory=mat(0xafa99b,'plastic')
    box(ivory,x,y-.185,z+.027,.061,.217,.035)
    for(let i=0;i<3;i++){
      const ty=y-.11-.062*i
      box(charcoal,x,ty,z+.055,.034,.034,.038)
      bend(i===1?0x6f4829:0x201d19,[[x,ty,z+.07],[x-k*.054,ty-.045,z+.116],
        [x-k*(.071+i*.068),y-.323*(i===0?1.4:1),z+.076],[x-k*(.18+i*.085),y-.09,z+.014],
        [x-k*(.35+i*.076),y+.049,z-.009],[x-k*(.65+i*.346),y+.052,z-.051]],.004,17,4)
    }
    cyl(ink,x,y-.336,z,.026,.039,.027,9)
  }
  const bannerSide=index%2===1?-1:1
  const bx=bannerSide*(w*.5-.087)
  if(index%4!==2){
    const bz=front+.082,by=eave-.69
    const tint=pick([0xc32219,0x6f0b15,0x822f20,0x941625])
    box(mat(tint,'fabric'),bx,by,bz,.327,.932,.014)
    sign(3,bx,by,bz+.009,.317,.903,0,index%3===1?2:0)
    rod(ink,[bx-.19,by+.486,bz],[bx+.19,by+.486,bz],.015)
    rod(ink,[bx,by+.486,bz],[bx,rail,front-.118],.009)
  }
  if(index%3===1 || pepper || type===10){
    const x=-bannerSide*(w*.5-.222)
    lantern(c,x,eave-.083,lip-.112,.115+.03*r())
    if(pepper||index%5===0)lantern(c,-x,eave-.085,lip-.11,.137)
  }
  if(index%4===0||center||type===4){
    for(let i=0;i<3;i++){
      const x=(i-1)*.93
      const y=Math.min(eave-.14,2.21)+.141*r()
      filament(c,x,y,front-.316,rail+.059,i!==2||type===0)
    }
  }else{
    const blueness=type===9||index%3!==2
    const col=blueness?0xaed7ff:0xffe7c5
    const y=Math.min(eave-.126,2.224)
    for(const s of [-1,1]){
      const x=.819*s
      box(darkSteel,x,y+.027,front-.36,1.408,.033,.099)
      for(const offset of [-1,1]){
        cyl(blueness?whiteLamp:warmLamp,x,y,front-.36+.023*offset,.017,1.355,.017,9).rotation.z=PI*.5
        rod(ink,[x+.55*offset,y+.034,front-.36],[x+.55*offset,rail,front-.118],.009)
      }
      light(x,y-.024,front-.317,col,3.34,3.61,true)
    }
  }
  bend(charcoal,[[-w*.46,rail,front-.118],[-w*.316,rail-.133,front-.202],[.021,rail+.069,front-.243],[w*.332,rail-.026,front-.32],[w*.46,rail,front-.118]],.0065,14)
  // Vinyl side curtains leave the serving window accessible.
  const curtainSide=index%2===0?-1:1
  curtain(c,curtainSide*(w*.5-.096),rail,.023,front*1.813,eave-1.002,PI*.5)
  if(index%3!==0)curtain(c,-w*.5+.49,rail-.016,front+.029,.777,eave-1.572,0)
  if(center||index%4===2)curtain(c,w*.199,rail,-front-.021,w*.503,eave-.971,PI)
}
