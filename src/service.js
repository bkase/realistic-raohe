import * as T from 'three'
import {architectureTools} from './archTools.js'
import {scooterParts} from './archScooter.js'
import {streetDetails} from './archStreetLife.js'
import {variation,weather} from './archFinishes.js'

// Ground-level service details in the recesses between the main cart rows.
export function streetFurniture(ctx) {
  const k=architectureTools(ctx)
  const {random,choose,group,finish,box,plane,orb,line,curve,canvas,draw,cylinder}=k
  const street=group(ctx.world)
  const rubber=finish(0x161718,.73),chrome=finish(0xaca89d,.28,.86)
  const alloy=finish(0x77736b,.43,.68),mud=finish(0x392e29,.68,.32)
  const black=finish(0x0e1116,.41,.16),rust=finish(0x663830,.71,.34)
  const tyre=new T.TorusGeometry(.178,.049,7,19),rim=new T.TorusGeometry(.125,.013,5,18)
  const bodywork=scooterParts(k)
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
      ctx.shadow(x+Math.sin(rot)*dir*.594,z+Math.cos(rot)*dir*.594,.264,.308,.89)
    }
    line(scooter,black,[0,.269,-.2],[.219,.013,-.34],.019)
    line(scooter,alloy,[-.173,.233,-.31],[-.173,.288,-.783],.067)
    line(scooter,black,[-.173,.284,-.756],[-.173,.299,-.837],.036)
    box(scooter,black,0,.241,.057,.392,.07,.854)
    for(let i=-4;i<=4;i++)box(scooter,seat,i*.038,.281,.12,.011,.009,.486)
    bodywork(scooter,body,seat)
    curve(scooter,chrome,[[-.158,.68,-.65],[-.19,.751,-.818],[0,.777,-.865],[.19,.751,-.818],[.158,.68,-.65]],.016,10)
    for(const i of [-1,1]) {
      const grip=i*.35
      line(scooter,black,[.14*i,.957,.362],[grip,.963,.28],.023)
      line(scooter,chrome,[.13*i,.96,.372],[grip,.945,.368],.009)
      line(scooter,alloy,[.17*i,.977,.341],[.278*i,1.154,.368],.008)
      orb(scooter,black,.293*i,1.16,.36,.074,.051,.028)
      orb(scooter,chrome,.293*i,1.16,.346,.065,.043,.018)
      line(scooter,black,[.256*i,.964,.319],[.349*i,.964,.28],.028)
    }
    if(extra===1){
      const helmet=finish(choose([0xe1d1b7,0x9d2924,0x203144]),.12,.3)
      orb(scooter,helmet,0,.927,-.45,.144,.145,.167)
      orb(scooter,finish(0x313e47,.102,.48),0,.912,-.352,.145,.075,.095)
    }else if(extra===2){
      box(scooter,0x1b484b,0,.936,-.65,.52,.363,.478)
      box(scooter,0x376967,0,1.118,-.65,.542,.045,.5)
      box(scooter,0xd3b78e,0,.915,-.892,.52,.024,.012)
      for(const s of [-1,1]){
        box(scooter,black,s*.151,.943,-.891,.043,.386,.017)
        box(scooter,black,s*.151,1.145,-.647,.043,.013,.498)
        box(scooter,alloy,s*.151,1.055,-.905,.051,.069,.021)
        box(scooter,0xd3b78e,s*.262,.915,-.65,.01,.024,.474)
      }
    }
    const w=.49+1.15*Math.abs(Math.sin(rot)),d=.49+1.15*Math.abs(Math.cos(rot))
    ctx.shadow(x,z,w+.16,d+.16,.8);ctx.block(x,z,w,d)
  }
  const colors=[0x2d3442,0x7b1720,0x93afb6,0xe2dacc,0x23272b,0x435360,0x1a414b]
  const tape=finish(0xbc9058,.42)
  const wear=variation(8252)
  const parcel=canvas(384,224,(c,w,h)=>{
    c.fillStyle='#d4cdb8';c.fillRect(0,0,w,h)
    c.fillStyle='#211c18'
    c.fillRect(0,0,128,64)
    c.font='bold 38px Market';c.fillStyle='#f8f0d7';c.fillText('105',23,47)
    c.fillStyle='#30261f';c.font='bold 38px Market';c.fillText('松山 饒河街',152,47)
    c.fillRect(0,68,w,4)
    c.font='bold 27px Market';c.fillText('台北市  松山區   105',18,104)
    for(let j=17;j<w-20;j+=wear(5,12))c.fillRect(j,117,wear(2,6),53)
    c.font='27px monospace';c.fillText('043  5927   1841  63',24,207)
    weather(c,w,h,wear,.577)
  },0)
  const meter=canvas(288,160,(c,w,h)=>{
    c.fillStyle='#e2dbb6';c.fillRect(0,0,w,h)
    c.font='bold 24px Market'
    c.fillStyle='#335456';c.fillText('TAIPOWER',7,29)
    c.fillStyle='#2e2f28';c.fillRect(11,41,266,77)
    c.fillStyle='#b52316';c.fillRect(226,43,49,73)
    c.font='bold 59px monospace'
    c.fillStyle='#ede9d6';c.fillText('0 4 1 2 6 8',17,99,252)
    c.fillStyle='#1b1e1b';c.font='bold 24px Market';c.fillText('60 Hz       220V     kWh',12,149,264)
  },0)
  meter.roughness=.234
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
      box(p,tape,0,.231,0,.059,.098,.345)
      for(const dir of [-1,1]){
        plane(p,stamp,0,.114,.174*dir,.33,.165,dir>0?0:Math.PI)
        plane(p,parcel,.241*dir,.154,0,.191,.113,dir*Math.PI/2)
        box(p,0x614535,.246*dir*.964,.238,0,.012,.024,.091)
      }
      const label=plane(p,parcel,-.081,.284,.036,.178,.105)
      label.rotation.set(-Math.PI/2,0,-.128)
      box(p,0x885e39,0,.283,0,.002,.001,.335)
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
    for(const h of [.166,.461,1.898,2.901]){
      cylinder(pipe,chrome,0,h,0,.062,.027)
      box(pipe,alloy,0,h,-.103,.069,.058,.166)
    }
    curve(pipe,rubber,[[side*.584,1.767,.062],[side*.585,2.521,.072],
      [side*.494,2.763,.065],[side*.157,2.844,.077],[side*.136,3.378,.038]],.019,12)
    cylinder(pipe,alloy,.164*side,.128,.013,.052,.235)
    box(pipe,rubber,.162*side,.304,.111,.117,.022,.026)
    for(let n=0;n<7;n++)cylinder(pipe,0xdaa22c,0,.14+n*.179,0,.056,.085)
    for(let n=0;n<3;n++){
      box(pipe,alloy,side*.47,1.15+n*.285,.011,.34,.272,.177)
      box(pipe,black,side*.47,1.185+n*.285,.107,.164,.095,.022)
      const y=1.15+n*.285,u=side*.47
      plane(pipe,meter,u,y+.035,.119,.147,.082)
      plane(pipe,parcel,u+.021,y-.068,.105,.089,.052)
      box(pipe,rubber,u,y+.115,.11,.328,.014,.042)
      box(pipe,alloy,u,y+.12,.117,.339,.011,.055)
      k.dot(pipe,k.glow(n%2?0x71cb7c:0xca3821,1.08),u-.08,y-.061,.11,.009)
      for(const sign of [-1,1]){
        k.dot(pipe,chrome,u+sign*.139,y-.085,.101,.009)
        cylinder(pipe,rust,u+.166*sign,y,.09,.014,.079)
      }
      const splice=u-side*(.203+n*.033)
      curve(pipe,rubber,[[u-.133*side,y-.059,.112],[splice,y-.12,.143],
        [splice,.532,.127],[splice-.073*side,.264,.071],[splice-.07*side,.116,0]],.01,10)
    }
  }
  for(let j=0;j<4;j++)scooter(19.18+j*.942,2.57+random(-.23,.23),-.43,choose(colors),j%3)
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
  accessCovers(ctx,k,street)
  streetDetails(k,street)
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
