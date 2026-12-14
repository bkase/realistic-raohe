import * as T from 'three'
import {architectureTools} from './archTools.js'
import {dining} from './layout.js'
import {PI,tau} from './stall-kit.js'
import {vessel} from './kitchen.js'
import {tableSettings, serve} from './meals.js'

// All three tables have the long edge facing the aisle. The same metric
// frame as a food cart keeps steam, contact shadows and the tarp aligned.
const H=.751
function frame(c){
  const {rounded,steel,darkSteel,mat,rod,dot,surface,index}=c
  const shoe=mat(0x191a1b,'plastic'),alu=surface('brushed')
  const rim=index===1?mat(0x60261e,'glaze'):alu
  rounded(shoe,0,H-.039,0,1.247,.033,.774,.009)
  rounded(rim,0,H-.021,0,1.26,.037,.788,.013)
  rounded(steel,0,H-.031,0,1.262,.007,.789,.003)
  const panel=surface(index===0?'satin':'wood',index===2?0xbd8e70:index===1?0xc5cfd2:0xffffff)
  rounded(panel,0,H-.007,0,1.253,.014,.781,.006)
  // Folding trestles with double-shear hinges, latches and rubber caps.
  for(const s of [-1,1]){
    rounded(darkSteel,s*.523,H-.071,0,.042,.036,.66)
    rounded(steel,0,H-.063,s*.317,1.156,.027,.024)
    for(const t of [-1,1]){
      const foot=[s*.555,.014,t*.324],pivot=[s*.519,H-.069,t*.285]
      rod(steel,foot,pivot,.017,10)
      rod(shoe,[foot[0],.002,foot[2]],[s*.553,.046,t*.323],.02,10)
      rounded(alu,s*.523,H-.078,t*.286,.058,.079,.051)
      rod(darkSteel,[s*.56,H-.077,t*.285],[s*.482,H-.077,t*.285],.009,8)
      const latch=[s*.392,.522,t*.278]
      rod(steel,[s*.552,.315,t*.289],latch,.007,8)
      rod(darkSteel,latch,[s*.205,H-.059,t*.28],.007,7)
      dot(steel,...latch,.014)
      c.shadow(foot[0],foot[2],.132,.132,.91)
    }
    rod(steel,[s*.544,.205,-.313],[s*.544,.205,.313],.012,8)
    for(let j=-2;j<=2;j++)dot(steel,j*.279,H-.02,s*.394,.003,.003,.0015)
  }
  // Irregular drops, old tea spatters, fragments of green onion.
  const water=mat(0xada697,'glaze')
  for(let i=0;i<124;i++){
    const x=c.r()*1.222-.611,z=(c.r()>.5?1:-1)*(.368-c.r()**3*.23)
    const a=.0007+c.r()**4*.0047
    dot(i%11?water:mat(0x853a11,'stock'),x,H+.00009,z,a,.0004+a*.23,a*(.5+c.r()))
  }
  for(let j=0;j<15;j++){
    const a=c.r()*tau
    dot(mat(j%4?0xc79564:0x699323,'food'),-.28+.17*Math.cos(a),H+.001,.149+.149*Math.sin(a),.003,.0014,.0019).rotation.y=a
  }
}

function stoolMould(){
  // Curved openings cut into four sides of an injection-moulded shell.
  // Splay the shell as it approaches the ground so the corners meet.
  const edge=new T.Shape()
  edge.moveTo(-.14,.009);edge.lineTo(-.14,.334);edge.lineTo(.14,.334);edge.lineTo(.14,.009)
  edge.lineTo(.095,.009);edge.lineTo(.088,.203)
  edge.bezierCurveTo(.081,.312,-.081,.312,-.088,.203)
  edge.lineTo(-.095,.009)
  const side=new T.ExtrudeGeometry(edge,{steps:1,depth:.009,bevelThickness:.0028,
    bevelSize:.003,bevelSegments:2,curveSegments:9})
  const p=side.attributes.position
  for(let i=0;i<p.count;i++){
    const f=1.17-.55*p.getY(i)
    p.setXYZ(i,p.getX(i)*f,p.getY(i)-.006,.131*f+p.getZ(i))
  }
  side.computeVertexNormals()
  const crown=new T.Shape()
  crown.moveTo(-.118,.151)
  for(let j=0;j<4;j++){
    const pt=(x,y)=>[x*Math.cos(j*PI/2)+y*Math.sin(j*PI/2),y*Math.cos(j*PI/2)-x*Math.sin(j*PI/2)]
    crown.lineTo(...pt(.118,.151))
    crown.quadraticCurveTo(...pt(.151,.151),...pt(.151,.118))
  }
  const hole=new T.Path()
  hole.absellipse(0,0,.032,.015,0,tau,false)
  crown.holes.push(hole)
  const seat=new T.ExtrudeGeometry(crown,{depth:.032,bevelSize:.004,bevelThickness:.005,bevelSegments:3,curveSegments:6})
  seat.rotateX(-PI*.5)
  return {seat,side}
}
function stools(ctx,c,mould){
  const {side,mat,mesh,rod,shadow}=c
  const moulded=col=>{
    const m=mat(col,'coat').clone()
    m.roughness=.34;m.metalness=.06;m.bumpMap=m.map;m.bumpScale=.00043
    return m
  }
  const red=moulded(0xba1c14),blue=moulded(0x0d55a3),terracotta=moulded(0xe93f21)
  const seats=[[-.317,.704,-.24],[.293,.537,.087],[-.344,-.574,-.08],[.29,-.626,.21]]
  for(let i=0;i<4;i++){
    if(i===2&&c.index===1)continue
    const [a,b,rot]=seats[i], x=a+.08*(c.r()-.5),z=b+(c.r()-.5)*.075
    const paint=[red,terracotta,blue,red][(i+c.index)%4]
    const start=c.group.children.length
    mesh(mould.seat,paint,0,.331,0)
    for(let j=0;j<4;j++){
      const angle=j*PI/2,u=Math.sin(angle),v=Math.cos(angle)
      mesh(mould.side,paint,0,0,0).rotation.y=angle
      const point=(d,y,r)=>[r*u+d*v,y,r*v-d*u]
      c.rounded(paint,...point(0,.118,.147),.264,.032,.022,.005).rotation.y=angle
      rod(paint,point(-.13,.309,.145),point(.13,.309,.145),.004,6)
      rod(paint,point(-.141,.13,.147),point(.141,.13,.147),.0035)
      for(let q=-3;q<=3;q++){
        const t=q*.0265
        c.dot(paint,...point(t,.368,.114),.005,.0009,.005)
      }
      const foot=point(.144,.008,.147)
      shadow(x+foot[0]*Math.cos(rot)+foot[2]*Math.sin(rot),z+foot[2]*Math.cos(rot)-foot[0]*Math.sin(rot),.12,.12,.72)
    }
    const inset=mat(paint===blue?0x063474:0x940d0a,'plastic')
    for(let j=0;j<2;j++){
      const r=.09+j*.008
      mesh(new T.TorusGeometry(r,.00094,4,36),inset,0,.368,0).rotation.x=PI/2
    }
    const s=new T.Group()
    s.add(...c.group.children.slice(start))
    s.position.set(x,0,z);s.rotation.y=rot
    c.group.add(s)
    shadow(x,z,.58,.53,.78)
    ctx.block(c.x-side*z,c.z+side*x,.32,.32)
  }
}

function umbrella(c,color){
  const {mat,mesh,rod,steel,darkSteel,rounded,r}=c
  const seam=mat(0xe4c3a4,'fabric'),cloth=mat(color,'fabric'),rib=mat(0x503737,'coat')
  const base=.025
  const canopy=(panel,u,v,hem=0)=>{
    const a=(panel+u)*PI/4, dip=Math.sin(u*PI)
    const reach=(1.275-.081*dip)*v
    return [base+Math.sin(a)*reach,2.668-.218*v-.24*v*v-.054*dip*v**2-hem,reach*Math.cos(a)]
  }
  for(let i=0;i<8;i++){
    const g=new T.PlaneGeometry(1,1,12,10)
    const {uv,position}=g.attributes
    for(let j=0;j<uv.count;j++){
      const u=uv.getX(j),v=uv.getY(j)*1.25
      const a=canopy(i,u,Math.min(1,v),Math.max(0,v-1)*(.453+.055*Math.sin(9*u+i)))
      a[1]+=.005*Math.sin(u*41+i)*v
      if(v>1)a[2]+=.01*Math.cos(u*18)
      position.setXYZ(j,...a)
    }
    g.computeVertexNormals()
    mesh(g,cloth,0,0,0)
    const line=(u,j)=>canopy(i,u,j/8)
    c.bend(steel,Array.from({length:9},(_,j)=>line(0,j)),.008,9)
    c.bend(seam,Array.from({length:9},(_,j)=>canopy(i,j/8,1,.005)),.004,10)
    c.bend(rib,Array.from({length:10},(_,j)=>canopy(i,j/9,1,.115+.014*Math.sin(9*j/9+i))),.005,11)
    rod(darkSteel,[base,2.01,0],line(0,4),.006)
    for(let j=0;j<8;j++){
      const u=r()
      c.dot(steel,...canopy(i,u,1,.115+.014*Math.sin(u*9+i)),.003,.004+r()*.006,.003)
    }
  }
  rod(steel,[base,.03,0],[base,2.677,0],.018,10)
  for(const y of [H+.004,1.406,2.01,2.634]) c.cyl(darkSteel,base,y,0,.031,y===H+.004?.009:.066)
  rounded(darkSteel,base,.034,0,.37,.068,.37,.022)
  c.shelter(base,0,2.55,2.55,2.22,true)
}
function menu(c,k,parasol){
  const {index,mat,rod,mesh,rounded,steel,light}=c
  const trim=mat(0x30242a,'plastic')
  const board=k.canvas(768,432,(g,w,h)=>{
    g.fillStyle=index===1?'#124151':'#aa2515';g.fillRect(0,0,w,h)
    g.strokeStyle='#ffe19c';g.lineWidth=4;g.strokeRect(10,10,w-20,h-20)
    g.font='bold 76px Brush';g.fillStyle='#ffe591';g.fillText('內 用 請 入 座',125,90)
    g.font='bold 61px Market';g.fillStyle='#fffdf5'
    const items=index===0?['酥炸臭豆腐','麻辣臭豆腐','滷肉飯']:['紅燒牛肉麵','牛肉湯麵','滷肉飯']
    const prices=index===0?[65,90,45]:[180,100,45]
    for(let i=0;i<3;i++){
      g.fillText(items[i],69,189+i*93)
      g.fillText(prices[i]+' 元',511,189+i*93)
    }
    for(let i=0;i<1600;i++){
      g.fillStyle=i%2?'#29343722':'#ffffff1c'
      g.fillRect(c.r()*w,c.r()*h,c.r()*2,c.r()*9)
    }
  },0)
  board.roughness=.4
  board.emissiveMap=board.map;board.emissive.setScalar(.54)
  const yaw=c.side*.58, x=Math.sin(yaw)*.767,z=Math.cos(yaw)*.767
  const start=c.group.children.length
  rounded(steel,0,0,0,.81,.454,.018)
  mesh(new T.PlaneGeometry(.796,.44),board,0,0,.011)
  for(const s of [-1,1]){
    rod(trim,[s*.31,.21,0],[s*.31,parasol?.412:.83,0],.004)
    c.dot(steel,s*.31,.196,.011,.008,.008,.004)
  }
  const g=new T.Group()
  g.add(...c.group.children.slice(start))
  g.position.set(x,1.951,z);g.rotation.set(.025,yaw,.027)
  c.group.add(g)
  // Swag cord, reflector, ceramic socket and warm globe.
  const px=-.225,pz=.14
  c.bend(trim,[[.03,parasol?2.47:2.97,0],[px,parasol?2.328:2.58,pz],[px,2.119,pz]],.005)
  c.cyl(trim,px,2.12,pz,.027,.081)
  vessel(c,steel,px,2.027,pz,[[.121,0],[.12,.009],[.09,.041],[.042,.069],[.028,.074]],28)
  c.ball(k.glow(0xfff5dc,4.2),px,2.008,pz,.044,.061,.044)
  light(px,1.92,pz,index===1?0xffe7c9:0xffd8a8,2.91,3.53,true)
  light(.16,1.924,.731,index===1?0xffa065:0xb7e2ff,1.31,3.23)
}

export function buildDining(ctx,kit){
  const k=architectureTools(ctx), mould=stoolMould(), labels=tableSettings(k)
  for(const [index,{x,z,roof}] of dining.entries()){
    const side=Math.sign(x)
    const c=kit.cart({x,z,rot:-side*PI/2,side,index,type:6,w:1.26,d:.788})
    c.group.name='Dining '+(index+1)
    frame(c)
    stools(ctx,c,mould)
    if(roof)umbrella(c,roof)
    menu(c,k,roof)
    serve(c,H,labels)
    ctx.block(x,z,.788,1.26)
    ctx.shadow(x,z,1.58,1.88,.81)
  }
}
