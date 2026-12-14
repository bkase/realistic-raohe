import * as T from 'three'
import {architectureTools} from './archTools.js'
import {dining} from './layout.js'

// Ground-level service details in the recesses between the main cart rows.
export function streetFurniture(ctx) {
  const k=architectureTools(ctx)
  const {random,choose,group,finish,box,plane,orb,line,curve,canvas,draw,cylinder}=k
  const street=group(ctx.world)
  const rubber=finish(0x161718,.73),chrome=finish(0xaca89d,.28,.86)
  const alloy=finish(0x77736b,.43,.68),mud=finish(0x392e29,.68,.32)
  const black=finish(0x0e1116,.41,.16),rust=finish(0x663830,.71,.34)
  const tyre=new T.TorusGeometry(.178,.049,7,19),rim=new T.TorusGeometry(.125,.013,5,18)
  const plate=canvas(256,128,(c,w,h)=>{
    c.fillStyle='#e3e1d4';c.fillRect(0,0,w,h);c.fillStyle='#151915';c.textAlign='center'
    c.font='bold 22px Market';c.fillText('台 灣',128,31)
    c.font='bold 65px Market';c.fillText('RHM-186',128,104,230)
    for(const x of [20,236])c.fillRect(x-4,15,8,9)
  },0)
  function scooter(x,z,rot,paint,extra){
    const scooter=group(street,x,0,z,rot)
    const body=finish(paint,.21,.38),seat=finish(0x201f20,.49)
    // Wheels, fork, shocks, exhaust, kickstand and step-through chassis.
    for(const dir of [-1,1]){
      const q=group(scooter,0,.228,.594*dir,dir>0?random(-.15,.15):0)
      draw(q,tyre,rubber,0,0,0).rotation.y=Math.PI*.5
      draw(q,rim,alloy,0,0,0).rotation.y=Math.PI*.5
      cylinder(q,chrome,0,0,0,.056,.165).rotation.z=Math.PI*.5
      for(let i=0;i<6;i++)line(q,alloy,[0,0,0],[0,Math.cos(i*1.047)*.133,Math.sin(i*1.047)*.133],.013)
      for(const side of [-1,1]){
        line(q,alloy,[.067*side,0,0],[.073*side,.293,-.099*dir],.018)
        line(q,black,[.073*side,.14,-.054*dir],[.089*side,.339,-.105*dir],.024)
      }
      orb(q,body,0,.227,0,.104,.054,.235)
    }
    line(scooter,black,[0,.269,-.2],[.219,.013,-.34],.019)
    line(scooter,alloy,[-.173,.233,-.31],[-.173,.288,-.783],.067)
    line(scooter,black,[-.173,.284,-.756],[-.173,.299,-.837],.036)
    box(scooter,black,0,.241,.057,.392,.07,.854)
    for(let i=-4;i<=4;i++)box(scooter,seat,i*.038,.281,.12,.011,.009,.486)
    orb(scooter,body,0,.476,-.383,.246,.261,.48)
    orb(scooter,body,0,.538,-.542,.268,.183,.347)
    orb(scooter,seat,0,.704,-.394,.231,.099,.451).rotation.x=.09
    curve(scooter,chrome,[[-.158,.68,-.65],[-.19,.751,-.818],[0,.777,-.865],[.19,.751,-.818],[.158,.68,-.65]],.016,10)
    orb(scooter,body,0,.547,.44,.232,.381,.099).rotation.x=-.19
    orb(scooter,black,0,.561,.395,.21,.319,.069).rotation.x=-.19
    orb(scooter,body,0,.732,.433,.194,.232,.13).rotation.x=-.28
    line(scooter,alloy,[0,.659,.412],[0,.935,.335],.047)
    orb(scooter,body,0,.946,.358,.235,.115,.122)
    orb(scooter,chrome,0,.954,.453,.125,.078,.064)
    orb(scooter,finish(0xe0d5be,.12,.41),0,.961,.474,.106,.061,.054)
    for(const i of [-1,1]) {
      const grip=i*.35
      line(scooter,black,[.14*i,.957,.362],[grip,.963,.28],.023)
      line(scooter,chrome,[.13*i,.96,.372],[grip,.945,.368],.009)
      line(scooter,alloy,[.17*i,.977,.341],[.278*i,1.154,.368],.008)
      orb(scooter,black,.293*i,1.16,.36,.074,.051,.028)
      orb(scooter,chrome,.293*i,1.16,.346,.065,.043,.018)
      orb(scooter,finish(0xdf6726,.18),i*.16,.672,.521,.031,.068,.025)
      orb(scooter,finish(0xdd2720,.18),i*.084,.619,-.845,.091,.033,.031)
    }
    box(scooter,black,0,.471,-.853,.224,.242,.042)
    plane(scooter,plate,0,.482,-.878,.204,.104,Math.PI)
    if(extra===1){
      const helmet=finish(choose([0xe1d1b7,0x9d2924,0x203144]),.12,.3)
      orb(scooter,helmet,0,.895,-.41,.144,.145,.167)
      orb(scooter,finish(0x313e47,.102,.48),0,.883,-.312,.145,.075,.095)
    }else if(extra===2){
      box(scooter,0x1b484b,0,.936,-.65,.52,.363,.478)
      box(scooter,0x376967,0,1.118,-.65,.542,.045,.5)
      box(scooter,0xd3b78e,0,.915,-.892,.52,.024,.012)
    }
    const w=.49+1.15*Math.abs(Math.sin(rot)),d=.49+1.15*Math.abs(Math.cos(rot))
    ctx.shadow(x,z,w+.16,d+.16,.8);ctx.block(x,z,w,d)
  }
  const colors=[0x2d3442,0x7b1720,0x93afb6,0xe2dacc,0x23272b,0x435360,0x1a414b]
  const tape=finish(0xbc9058,.42)
  const stamp=canvas(256,128,(c,w,h)=>{
    c.fillStyle='#af7645';c.fillRect(0,0,w,h);c.strokeStyle='#572619';c.lineWidth=4;c.strokeRect(6,6,w-12,h-12)
    c.fillStyle='#56251b';c.font='bold 46px Market';c.fillText('台灣鮮果',35,65)
    c.font='bold 20px Market';c.fillText('產地直送     請勿重壓',37,102)
  },0)
  function crate(parent,x,y,z,mat) {
    const p=group(parent,x,y,z,random(-.07,.07))
    if(!mat){
      box(p,0xb78753,0,.14,0,.48,.28,.342)
      box(p,tape,0,.28,0,.059,.004,.342)
      plane(p,stamp,0,.128,.172,.33,.165)
      return
    }
    box(p,mat,0,.016,0,.52,.031,.365)
    for(const s of [-1,1]){
      for(const y of [.123,.248,.27]){
        box(p,mat,0,y,.173*s,.526,.019,.021)
        box(p,mat,.253*s,y,0,.021,.019,.371)
      }
      for(let i=-5;i<=5;i++)box(p,mat,i*.049,.14,.172*s,.012,.253,.015)
      for(let i=-3;i<=3;i++)box(p,mat,.252*s,.14,i*.051,.017,.253,.014)
    }
  }
  function trolley(x,z,rot) {
    const p=group(street,x,0,z,rot)
    box(p,finish(0x236080,.54,.15),0,.128,0,.581,.073,.912)
    for(const d of [-1,1]){
      for(const q of [-1,1]){
        cylinder(p,black,d*.241,.061,.362*q,.061,.037).rotation.z=1.57
        cylinder(p,alloy,d*.241,.092,.362*q,.023,.052)
      }
      line(p,alloy,[d*.235,.133,-.42],[d*.235,.89,-.489],.016)
    }
    line(p,black,[-.248,.896,-.489],[.248,.896,-.489],.022)
    crate(p,0,.167,.219,0x245a9e)
    crate(p,0,.167,-.194,0x2f6350)
    crate(p,0,.45,.193,0)
    ctx.shadow(x,z,.85,1,.76);ctx.block(x,z,.74,.92)
  }
  const sign=canvas(320,128,(c,w,h)=>{
    c.fillStyle='#2a644c';c.fillRect(0,0,w,h)
    c.strokeStyle='#c9d8c8';c.lineWidth=3;c.strokeRect(5,5,w-10,h-10)
    c.font='bold 56px Market';c.fillStyle='#f5f6eb';c.fillText('饒 河 街',44,68)
    c.font='bold 26px Market';c.fillText('RAOHE ST.',84,108)
  },0)
  for(const side of [-1,1])for(const z of [-21.5,-44.9]){
    const even=z<-30
    const w=even?-1:1
    for(let n=0;n<4;n++){
      scooter((6.59+n*1.05)*side,z+w*1.12, (w===1?Math.PI:0)+random(-.36,.5),choose(colors),n%3)
    }
    scooter(12.68*side,z-w*1.11,Math.PI/2+.33,choose(colors),1)
    trolley(7.39*side,z-w*1.19,.75*side)
    ctx.light(7.5*side,2.32,z-w*1.39,even?0xffae57:0xa1caff,1.34,5)
    plane(street,sign,6.92*side,2.32,z-w*1.845,1.01,.4,w===1?0:Math.PI)
    for(let n=0;n<4;n++){
      const x=side*(9.195+n*.533),depth=z-w*1.499
      const p=group(street,x,0,depth,w>0?0:Math.PI)
      for(let j=0;j<1+n%3;j++)crate(p,0,j*.281,0,choose([0x27537c,0x146248,0x882923,0,0]))
      ctx.shadow(x,depth,.53,.48,.58);ctx.block(x,depth,.48,.38)
    }
    const pipe=group(street,5.83*side,0,z-w*1.842,w>0?0:Math.PI)
    cylinder(pipe,rust,0,1.62,0,.053,3.22)
    for(let n=0;n<7;n++)cylinder(pipe,0xdaa22c,0,.14+n*.179,0,.056,.085)
    for(let n=0;n<3;n++){
      box(pipe,alloy,side*.47,1.15+n*.285,.011,.34,.272,.177)
      box(pipe,black,side*.47,1.185+n*.285,.107,.164,.095,.022)
      curve(pipe,rubber,[[side*.465,1.1+n*.28,.071],[side*.514,.93,.133],[side*.37,.42,.123],[side*.245,.122,.085]],.009)
    }
  }
  for(let j=0;j<4;j++)scooter(16.28+j*.971,2.49+random(-.23,.23),-.34,choose(colors),j%3)
  scooter(8.17,3.97,1.06,0x435867,2)
  scooter(8.84,4.92,1.19,0xc7c9c5,0)
  scooter(-9.05,5.69,1.18,0x622530,1)
  trolley(-7.24,3.78,.55)
  trolley(6.81,1.97,-.29)
  // Rain-channel grates. Inset slots sit below the raised cast-iron lip.
  const gratemat=finish(0x514c47,.3,.74)
  function grate(x,z,rot){
    const p=group(street,x,.005,z,rot)
    box(p,0x0e1112,0,0,0,.326,.009,.582)
    for(const s of [-1,1]){
      box(p,gratemat,s*.156,.008,0,.022,.014,.592)
      box(p,gratemat,0,.008,s*.283,.31,.014,.024)
    }
    box(p,alloy,0,.008,0,.015,.015,.554)
    for(let i=-7;i<=7;i++)box(p,gratemat,0,.008,i*.036,.302,.016,.014)
    ctx.shadow(x,z,.395,.602,.56)
  }
  for(let j=0;j<10;j++)for(const side of [-1,1])grate(side*2.989,-j*7.38+.965*side,.01)
  for(const x of [-7.6,-3,.87,4.53,8.19,11.85,15.51])grate(x,8.85,Math.PI/2)
  for(const z of [-21.5,-44.9])for(const i of [-1,1])grate(i*5.97,z,1.57)
  // A few wet leaves, bamboo sticks and receipts caught near the kerb.
  const scrap=[finish(0x8f743c,.29),finish(0x726831,.24),finish(0x895737,.28),finish(0xcab9ac,.69)]
  for(let j=0;j<240;j++){
    const z=random(-65,10),x=(z<0?2.93:4.23)*(random()<.5?-1:1)+random(-.45,.45)
    if(j%6===0)line(street,tape,[x,.006,z],[x+random(-.112,.11),.006,z+.148],.0028)
    else box(street,choose(scrap),x,.005,z,random(.016,.063),.003,random(.04,.122)).rotation.y=random(-2,2)
  }
  // Kerb paint along Bade Road and the pedestrian crossing behind the viewer.
  const paint=finish(0x938d79,.52,.15)
  for(let j=0;j<9;j++)box(street,paint,-4.15,.002,10.43+j*.755,3.54,.003,.34)
  for(const x of [-12,9])box(street,finish(0x931b1a,.49),x,.002,9.42,x<0?11.71:22,.003,.099)
  for(const table of dining) diningCorner(ctx,k,table)
  accessCovers(ctx,k,street)
}

// Cast iron street covers. The raised tread and lettering use the same
// height field, with a real bevel, hinge and lifting holes around the rim.
function accessCovers(ctx,k,street){
  const {random,group,draw,box,finish}=k
  const face=k.canvas(768,768,g=>{
    g.translate(384,384)
    const disc=(r,c)=>{g.fillStyle=c;g.beginPath();g.arc(0,0,r,0,2*Math.PI);g.fill()}
    disc(386,'#302e2a');disc(378,'#897967');disc(364,'#211d19');disc(351,'#5e5146')
    disc(343,'#2f312f')
    for(let i=-9;i<=9;i++)for(let j=-8;j<=8;j++){
      const x=i*34,y=j*38+Math.abs(i%2)*19
      const d=Math.hypot(x,y)
      if(d<151||d>324)continue
      g.save();g.translate(x,y);g.rotate((Math.abs(i%2)-.5)*1.25)
      g.fillStyle='#0e0d0c';g.fillRect(-9,-14,18,30)
      g.fillStyle='#80776b';g.fillRect(-7,-16,15,27)
      g.fillStyle='#968779';g.fillRect(-7,-16,3,22);g.restore()
    }
    disc(140,'#9c8a76');disc(134,'#161719');disc(128,'#62564c');disc(118,'#272420')
    g.fillStyle='#b0a18f';g.textAlign='center';g.font='bold 45px Market'
    g.fillText('臺北市',0,-17);g.font='bold 64px Market';g.fillText('雨水',0,61)
    for(let i=0;i<24000;i++){
      g.fillStyle=i%7===1?'#c0814934':'#0d10122f'
      g.fillRect(random(-380,380),random(-380,380),random(1,5),random(1,5))
    }
  },0)
  face.bumpMap=face.map;face.bumpScale=.0034;face.roughness=.33;face.metalness=.62
  const disk=new T.CircleGeometry(.351,56).rotateX(-Math.PI/2)
  const socket=new T.CylinderGeometry(.377,.377,.007,56)
  const edge=new T.TorusGeometry(.362,.009,6,56).rotateX(-Math.PI/2)
  const iron=finish(0x504c43,.33,.71),gap=finish(0x181616,.58,.08)
  for(const [x,z] of [[-1.12,7.51],[1.78,3.81],[-2.08,-8.37],[2.28,-16.05],[.05,-21.66],[-1.84,-27.51],[1.65,-36.95],[3.42,-44.35],[-1.95,-52.87],[1.95,-61.1],[9.89,6.16]]){
    const base=group(street,x,0,z,random(-1.2,1.2))
    draw(base,socket,gap,0,.002,0)
    draw(base,disk,face,0,.009,0)
    draw(base,edge,iron,0,.006,0)
    for(const side of [-1,1]){
      box(base,gap,side*.245,.009,0,.037,.004,.068)
      box(base,iron,side*.245,.012,0,.044,.007,.009)
    }
    ctx.shadow(x,z,.88,.88,.63)
  }
}

function diningCorner(ctx,k,{x,z,color,roof}){
  const {group,finish,glow,canvas,draw,box,plane,orb,cylinder,line,random}=k
  const p=group(ctx.world,x,0,z)
  const steel=finish(0xa29f95,.36,.78),trim=finish(0x282429,.4,.28)
  const red=finish(0xcd271d,.37),blue=finish(0x194d92,.36)
  const ceramic=finish(0xf1e5d6,.17),wood=finish(0xd8b379,.68)
  const soup=finish(0x8a3917,.14)
  const bowl=new T.CylinderGeometry(.118,.069,.091,24,1,true)
  const lip=new T.TorusGeometry(.119,.004,5,28)
  const menu=canvas(512,288,(g,w,h)=>{
    g.fillStyle=x>0?'#16425b':'#c9301c';g.fillRect(0,0,w,h)
    g.strokeStyle='#ffe18c';g.lineWidth=4;g.strokeRect(8,8,w-16,h-16)
    g.font='bold 54px Brush';g.fillStyle='#ffe591';g.fillText('內 用 請 入 座',72,68)
    g.font='bold 46px Market';g.fillStyle='#fffaf0'
    const items=roof&&x<0?['酥炸臭豆腐','麻辣臭豆腐','滷肉飯']:['紅燒牛肉麵','牛肉湯麵','滷肉飯']
    const prices=roof&&x<0?[65,90,45]:[180,100,45]
    for(let i=0;i<3;i++){
      g.fillText(items[i],42,130+i*61)
      g.fillText(prices[i]+' 元',351,130+i*61)
    }
  },1.24)
  box(p,trim,0,.715,0,.784,.054,1.26)
  box(p,finish(color,.36),0,.743,0,.781,.015,1.259)
  for(const a of [-1,1]){
    for(const b of [-1,1]){
      line(p,steel,[a*.341,.021,b*.57],[a*.32,.704,b*.53],.019)
      line(p,steel,[a*.34,.132,b*.55],[a*.31,.669,b*.22],.009)
    }
    box(p,steel,0,.637,a*.537,.66,.06,.028)
  }
  for(const side of [-1,1]){
    for(const row of [0,1]){
      const s=group(p,side*(row?.555:.64),0,row?.396:-.18,random(-.19,.19))
      const m=side===1&&row===1?blue:red
      box(s,m,0,.376,0,.324,.04,.312)
      for(const a of [-1,1])for(const b of [-1,1]){
        line(s,m,[a*.156,.02,b*.146],[a*.129,.369,b*.122],.024,true)
        box(s,m,a*.14,.313,b*.077,.024,.089,.137)
      }
      for(const a of [-1,1]){
        box(s,m,a*.142,.141,0,.023,.037,.28)
        box(s,m,0,.141,a*.137,.28,.037,.023)
      }
      ctx.shadow(x+s.position.x,z+s.position.z,.59,.52,.75)
    }
    const bx=.209*side,bz=-.18
    draw(p,bowl,ceramic,bx,.802,bz)
    draw(p,lip,ceramic,bx,.847,bz).rotation.x=Math.PI*.5
    cylinder(p,soup,bx,.833,bz,.114,.009)
    for(let j=0;j<12;j++){
      const a=j*2.4,d=random(.02,.078)
      orb(p,j%3?0x78401e:0x4f8a35,bx+Math.sin(a)*d,.842,bz+Math.cos(a)*d,.017,.008,.014)
    }
    for(const d of [0,.012])line(p,wood,[bx-.106,.852,bz+.077+d],[bx+.141,.852,bz+.061+d],.003)
    cylinder(p,ceramic,side*.282,.813,.23,.04,.125)
    ctx.heat(x+bx,.854,z+bz,.084,.17)
  }
  // A tissue box, chopstick pot and hanging menu.
  box(p,finish(0x529383,.48),0,.801,.417,.224,.105,.121)
  orb(p,0xffede4,0,.858,.416,.073,.034,.02)
  cylinder(p,red,-.029,.823,.217,.055,.144)
  for(let i=0;i<21;i++){
    const dx=random(-.03,.03),dz=random(-.029,.029)
    line(p,wood,[-.029+dx,.854,.217+dz],[-.028+dx*1.63,random(.951,1.023),.217+dz*1.55],.003)
  }
  const facing=x>0?-1:1
  const height=roof?2.227:2.53
  const placard=group(p,roof?-.42*Math.sign(x):0,height-.273,.49,roof?-Math.sign(x)*1.09:0)
  placard.rotation.z=.036*facing
  box(placard,trim,0,0,0,.815,.478,.024)
  plane(placard,menu,0,0,.015,.8,.456)
  for(const a of [-1,1])line(placard,trim,[a*.322,.232,0],[a*.322,.46,0],.004)
  if(roof){
    const fabric=finish(roof,.5)
    fabric.side=T.DoubleSide
    const shade=new T.ConeGeometry(1.26,.42,8,1,true)
    draw(p,shade,fabric,0,2.415,0)
    cylinder(p,steel,0,1.32,0,.018,2.643)
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,u=Math.sin(a),v=Math.cos(a)
      line(p,steel,[0,2.608,0],[u*1.26,2.194,v*1.26],.009)
      line(p,steel,[0,2.054,0],[u*.53,2.442,v*.53],.007)
      const b=a+Math.PI/8
      box(p,fabric,Math.sin(b)*1.161,2.159,Math.cos(b)*1.161,.966,.101,.01).rotation.y=b
    }
    ctx.shelter(x,z,2.134,2.134,2.32)
  }
  line(p,trim,[0,height+.155,-.39],[0,2.054,-.39],.006)
  cylinder(p,trim,0,2.038,-.39,.031,.08)
  orb(p,glow(0xffedc9,3.01),0,1.969,-.39,.05,.066,.05)
  ctx.light(x,1.92,z-.39,0xffc680,3.63,3.31)
  ctx.light(x+.69*facing,1.94,z+.32,x>0?0x91e4ff:0xff6942,1,2.72)
  ctx.block(x,z,1.65,1.23)
  ctx.shadow(x,z,2.21,1.65,.72)
}
