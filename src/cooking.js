import { PI, tau, charcoal, ink, paper, bamboo } from './stall-kit.js'
import { vessel, leaf, organic } from './kitchen.js'

// All preparation stations share the same worktop reference H. A second
// portion of each cooked dish lives in the illuminated case to the left.
export function cook(c){
  const {type,front,H,w,mat,surface,rounded,steel,darkSteel,glass,box,cyl,ring,ball,dot,bit,rod,bend,r,pick,light,heat,fxPoint,contact}=c
  const z=front-.375
  const display=-w*.5+.575
  const sx=mat(0xa76f38,'coat')
  const food=color=>mat(color,'food')
  const glaze=color=>mat(color,'glaze')
  const grilled=color=>mat(color,'grilled')
  // Keep fine seasoning on a separate random stream from the stall layout.
  let grain=997+c.index*671
  const jitter=()=>{grain=(Math.imul(grain,1664525)+1013904223)>>>0;return grain/4294967296}
  const stock=color=>mat(color,'stock')
  const burnt=surface('cast'), pot=surface('seasoned'), washed=surface('brushed')
  const beef=surface('beef'), brothBase=surface('broth')
  const bread=surface('bun'), oil=surface('oil')
  const copper=mat(0x93663a,'coat')
  const tofu=surface('fried')
  const coal=mat(0xeb3406,'glow'), lava=mat(0xff8a0c,'glow')
  const roast=[0xe6a044,0xf4bd65,0xd78c37,0xd0892d,0xf0bd70]
  const casing=mat(0xba2027,'coat')
  const white=glaze(0xfff3d9)
  function tray(x,y,z,w,d,rack=false){
    rounded(washed,x,y+.013,z,w,.026,d,.009)
    for(const side of [-1,1]){
      box(steel,x+side*(w*.5-.006),y+.033,z,.012,.042,d)
      box(steel,x,y+.033,z+side*(d*.5-.006),w,.042,.012)
    }
    if(rack)for(let i=1;i<w/.024;i++)box(darkSteel,x-w*.5+i*.024,y+.032,z,.003,.003,d-.018)
  }
  function burner(x,y,z,rad){
    contact(x,y,z,rad*3.08)
    cyl(darkSteel,x,y+.042,z,rad,.084,rad*1.06,18)
    cyl(ink,x,y+.09,z,rad*.88,.038)
    ring(mat(0x2477ff,'glow'),x,y+.11,z,rad*.71,.008,20,4)
    for(let i=0;i<18;i++){
      const a=i/18*tau
      fxPoint('fire',x+Math.cos(a)*rad*.71,y+.105,z+Math.sin(a)*rad*.71)
    }
    for(let i=0;i<4;i++){
      const a=i*PI/2
      box(ink,x+Math.cos(a)*rad*.85,y+.097,z+Math.sin(a)*rad*.85,rad*.43,.103,.022).rotation.y=-a
    }
    light(x,y+.12,z,0x327bff,.3,1.05)
  }
  function broth(x,y,z,radius,height,color){
    contact(x,y,z,2.79*radius)
    const R=radius,h=height+.044
    vessel(c,pot,x,y,z,[[R*.86,0],[R*.93,.007],[R*.946,.021],[R-.008,h-.065],
      [R-.007,h-.053],[R-.002,h-.048],[R-.002,h-.009],[R+.003,h],[R,h+.006],
      [R-.009,h+.005],[R-.014,h-.009],[R-.018,h-.07]]).rotation.y=x<0?2.9:.42
    const liquid=radius>.22?brothBase:stock(color)
    cyl(liquid,x,y+height+.008,z,R-.013,.01,R-.019,44)
    ring(washed,x,y+h-.056,z,R-.007,.0045,44)
    ring(steel,x,y+h+.003,z,R,.006,44)
    for(let j=0;j<37;j++){
      const a=j*2.4,d=R-.022-jitter()*.011
      const size=.003+jitter()*.008
      dot(glaze(j%3===0?0x643112:0xc68b41),x+Math.cos(a)*d,y+height+.014,z+Math.sin(a)*d,size,.002+jitter()*.002,size*.85)
    }
    for(const side of [-1,1]){
      const h=y+height*.83
      for(const s of [-1,1]){
        const xx=x+side*(radius-.015)
        rounded(darkSteel,xx,h,z+.07*s,.008,.044,.032,.004)
        for(const k of [-1,1])dot(steel,xx+side*.005,h+.014*k,z+.07*s,.005,.005,.005)
      }
      bend(steel,[[x+side*(radius-.01),h,z-.07],[x+side*(radius+.045),h,z-.067],[x+side*(radius+.045),h,z+.067],[x+side*(radius-.01),h,z+.07]],.007,6)
    }
    // A ladle set across the rolled lip. Its scoop hooks over one side,
    // while the worn lacquer grip extends past the opposite edge.
    if(R>.22){
      const handle=y+h+.017
      const dx=R*.764
      const scoopX=x+dx, scoopZ=z-.037
      vessel(c,washed,scoopX,handle-.065,scoopZ,[[.009,0],[.041,.009],[.064,.029],[.073,.068],
        [.068,.07],[.058,.033],[.039,.014],[.005,.006]],21)
      ring(steel,scoopX,handle+.004,scoopZ,.071,.0045,20)
      cyl(brothBase,scoopX,handle-.038,scoopZ,.052,.003,.05,18)
      const gripX=x-R-.132, gripZ=z-.127
      rod(steel,[scoopX-.065,handle,scoopZ],[gripX,handle,gripZ],.0085,8)
      rod(mat(0x441a12,'coat'),[x-R+.033,handle,z-.101],[gripX,handle,gripZ],.016,8)
      ring(steel,gripX-.019,handle,gripZ-.003,.014,.004,11)
    }else{
      // Short-handled wire strainer resting on the noodle pot.
      const sx=x+.028,sz=z-.039
      const by=y+h+.014
      ring(washed,sx,by,sz,.108,.004,24)
      for(let i=1;i<5;i++)ring(darkSteel,sx,by-.012*i,sz,.108-i*.008,.0017,16,4)
      for(let i=0;i<9;i++){
        const a=i*2.4
        rod(steel,[sx+.107*Math.cos(a),by,sz+.107*Math.sin(a)],
          [sx+.043*Math.cos(a),by-.107,sz+.043*Math.sin(a)],.0015)
      }
      for(const a of [-.019,.019])rod(steel,[sx+.105,by,sz+a],[sx+.173,by,sz+a*.6],.004)
      rod(mat(0x623818,'coat'),[sx+.16,by,sz],[sx+.289,by+.005,sz],.013,8)
      rod(steel,[sx-.102,by,sz],[x-R-.011,by,sz],.005)
    }
  }
  function bubbles(x,y,z,rad,count){
    for(let i=0;i<count;i++){
      const a=r()*tau,d=Math.sqrt(r())*rad
      fxPoint(rad>.27?'foam':'bubbles',x+Math.cos(a)*d,y,z+Math.sin(a)*d,{rate:1.3+3*r(),r:.003+r()*.01,dx:.012*r()-.006,dz:.012*r()-.006})
    }
  }
  const shower=scatter.bind(null,c)
  function bun(x,y,z){
    const size=.061+.008*r()
    const color=pick(roast)
    const crust=organic(c,'bun',color===roast[2]?surface('bun',0xffd6ae):bread,x,y,z,size,.046,size*.91,Math.floor(jitter()*4))
    crust.rotation.set(.06,r()*tau,r()*.25)
    for(let i=0;i<26;i++){
      const a=tau*r(),d=Math.sqrt(r())*.87
      const sy=.044*Math.sqrt(1-d*d)
      bit(i%8===0?0x402212:0xffdf95,x+Math.cos(a)*d*size,y+sy,z+Math.sin(a)*d*size*.91,.0031,.0019,.002).rotation.y=r()*PI
    }
  }
  function oven(x,y,z,radius){
    const R=radius
    contact(x,y,z,R*2.63)
    vessel(c,pot,x,y,z,[[R*.948,.003],[R*.975,.009],[R*.979,.023],[R-.004,.178],[R,.193],[R,.219],[R*.98,.23],[R*.951,.229]],48)
      .rotation.y=R>.3?1.79:4.48
    ring(washed,x,y+.222,z,R*.969,.012,48)
    const seam=R>.3?-.46:.64
    for(const a of [seam,seam+1.8]){
      const xx=x+Math.sin(a)*(R-.003),zz=z+Math.cos(a)*(R-.003)
      box(washed,xx,y+.099,zz,.035,.145,.007).rotation.set(.026,a,0,'YXZ')
      for(let i=0;i<3;i++)dot(steel,xx+.005*Math.sin(a),y+.041+i*.057,zz+.005*Math.cos(a),.006)
    }
    const latchX=x+R*Math.sin(-seam),latchZ=z+R*Math.cos(-seam)
    rounded(washed,latchX,y+.117,latchZ,.079,.039,.021,.006).rotation.y=-seam
    rod(darkSteel,[latchX,y+.101,latchZ],[latchX,y+.053,latchZ+.018],.009,7)
    ring(steel,x,y+.022,z,R*.973,.009,30)
    ring(steel,x,y+.18,z,R-.001,.0045,39)
    ring(surface('seasoned',0xb45428),x,y+.23,z,R*.821,.162*R,48,12)
    ring(burnt,x,y+.252,z,R*.7,.027,44,8)
    ring(steel,x,y+.24,z,R*.969,.013,34)
    ring(darkSteel,x,y+.263,z,R*.922,.008,34)
    vessel(c,burnt,x,y,z,[[R*.697,.225],[R*.675,.142],[R*.641,.017]],32)
    cyl(coal,x,y+.025,z,R*.7,.016,R*.7,25)
    for(let i=0;i<38;i++){
      const a=r()*tau,d=Math.sqrt(r())*R*.65
      bit(pick([charcoal,coal,lava,ink]),x+d*Math.cos(a),y+.047,z+d*Math.sin(a),.04,.028,.051).rotation.y=r()*PI
    }
    ring(burnt,x,y+.267,z,R*.665,.021,48)
    ring(sx,x,y+.285,z,R*.742,.006,32)
    for(let i=0;i<8;i++){
      const a=tau*i/8
      const tint=pick(roast)
      const o=organic(c,'bun',tint===roast[2]?surface('bun',0xffdda2):bread,
        x+Math.cos(a)*R*.553,y+.129+r()*.057,z+Math.sin(a)*R*.553,.061,.041,.059,i%4)
      o.rotation.set(.06,-a,1.77+jitter()*.16,'YXZ')
      for(let k=0;k<24;k++){
        const phi=tau*jitter(),d=.92*Math.sqrt(jitter())
        const u=.059*d*Math.cos(phi), v=.055*d*Math.sin(phi)
        const w=-.035*Math.sqrt(1-d*d)
        const dx=w*Math.cos(.29)-u*Math.sin(.29),dy=w*Math.sin(.29)+u*Math.cos(.29)
        bit(k%7?0xffecbc:0x561e09,o.position.x+Math.cos(a)*dx-Math.sin(a)*v,
          o.position.y+dy,o.position.z+Math.sin(a)*dx+Math.cos(a)*v,.0025,.002,.0035).rotation.y=jitter()*PI
      }
    }
    for(let i=0;i<12;i++){
      const a=i*tau/12
      box(0x3f2116,x+Math.cos(a)*R*.823,y+.28,z+Math.sin(a)*R*.823,R*.161,.003,.004).rotation.y=-a
      cyl(steel,x+Math.cos(a)*R*.685,y+.287,z+Math.sin(a)*R*.685,.006,.008,.006,7)
    }
    light(x,y+.145,z,0xff7115,1.08,1.2)
    heat(x,y+.22,z,R*.6,.45,'smoke')
  }
  function griddle(){
    const y=H+.109
    rounded(pot,.025,H+.044,z,1.16,.088,.633)
    rounded(burnt,.025,y-.011,z,1.16,.022,.64)
    for(const s of [-1,1]){
      box(steel,.025+s*.576,y+.018,z,.01,.047,.64)
      cyl(ink,.025+s*.36,H+.043,z+.322,.023,.036,.024,12).rotation.x=PI*.5
      box(0xdab67b,.025+s*.36,H+.052,z+.34,.005,.012,.004)
    }
    box(steel,.025,y+.025,z-.315,1.16,.05,.016)
    for(let i=0;i<36;i++){
      dot(glaze(0x64401d),r()*1.07-.51,y+.001,z+r()*.54-.27,.009+.029*r(),.0018,.008+.011*r())
    }
    box(washed,.474,y+.007,z-.096,.104,.004,.124).rotation.x=-.06
    rod(darkSteel,[.474,y+.009,z-.13],[.509,y+.049,z-.245],.009)
    rod(ink,[.508,y+.049,z-.245],[.539,y+.083,z-.368],.017)
    heat(0,y+.03,z,.34,.72,'oil')
    heat(-.147,y+.026,z-.03,.14,.44,'steam')
    return y
  }
  function omelet(x,y,z,sauce){
    const rad=.126
    ball(tofu,x,y+.008,z,rad,.017,rad*.91).rotation.y=jitter()*tau
    for(let i=0;i<13;i++){
      const a=i*tau/13
      dot(food(i%3?0xf5ce6e:0xc88027),x+Math.cos(a)*.099,y+.009,z+Math.sin(a)*.088,.023+r()*.016,.011,.025+r()*.01)
    }
    for(let i=0;i<6;i++){
      const a=i*PI/3+jitter()*.391
      dot(food(0xe7d4ac),x+Math.cos(a)*.066,y+.024,z+Math.sin(a)*.066,.023,.011,.014).rotation.y=-a
      dot(0xa18a60,x+Math.cos(a)*.065,y+.031,z+Math.sin(a)*.067,.012,.005,.009)
    }
    shower(x,y+.028,z,.086,garnish,22,.012)
    if(sauce){
      for(let j=0;j<3;j++)bend(glaze(0xd1381e),[[x-.08,y+.028,z-.055+.044*j],[x,y+.035,z-.028+.045*j],[x+.083,y+.026,z-.058+.045*j]],.008,5)
    }else{
      ball(glaze(0xffeec8),x,y+.023,z,.069,.009,.058)
      ball(glaze(0xff9909),x-.017,y+.033,z+.013,.03,.019,.03)
    }
  }
  function pancake(x,y,z){
    const crust=pick(roast)===roast[2]?surface('fried',0xf9c491):tofu
    cyl(crust,x,y+.009,z,.124,.017,.128,25).rotation.y=jitter()*tau
    for(let i=0;i<4;i++)ring(crust,x+r()*.015-.007,y+.018,z+.001*i,.027+i*.026,.0043,16,4)
      .rotation.set(PI*.5+jitter()*.034,jitter()*tau,.12,'YXZ')
    shower(x,y+.019,z,.115,[0x51431b,0x407329,0x805627,0xa35313,0xffe49a],24)
  }
  function charcoalGrill(){
    rounded(pot,0,H+.078,z,1.07,.15,.545,.012)
    box(charcoal,0,H+.156,z,1.033,.02,.507)
    for(let i=0;i<90;i++){
      const x=-.464+i%15*.066+(jitter()-.5)*.042
      const zz=z-.196+Math.floor(i/15)*.08+(jitter()-.5)*.036
      const ember=pick([ink,0x531c0b,0x382121,coal,lava,0x52443c])
      const hot=ember===coal||ember===lava
      const thick=.016+r()*.014
      bit(ember,x,H+.171,zz,.025+jitter()*.022,thick,.032+jitter()*.015).rotation.set(.24*jitter(),r()*PI,.12)
      // The orange core is mostly buried under an irregular ashy shell.
      if(hot || jitter()>.25){
        const ash=jitter()>.71?0x645449:charcoal
        bit(ash,x+.011*jitter(),H+.185,zz-.009,
          .018+.023*jitter(),.013+.009*jitter(),.024+jitter()*.023).rotation.set(.26,jitter()*PI,.24)
        if(hot){
          c.cut(surface('cast',ash===charcoal?0x968477:0xfaf8d5),x-.012,H+.198,zz+.007,
            .024+jitter()*.022,.013+jitter()*.006,.029).rotation.set(.24,jitter()*PI,.22)
          for(let j=0;j<4;j++){
            bit(j%2?0x62534d:charcoal,x+.055*(jitter()-.5),H+.212,zz+.038*(jitter()-.5),
              .008,.003,.005+jitter()*.006).rotation.y=PI*jitter()
          }
        }
      }
    }
    for(let i=0;i<18;i++){
      const zz=z-.243+i*.028
      rod(burnt,[-.535,H+.228,zz],[.535,H+.228,zz],.0048,6)
    }
    // Sticky lacquer and crumbs adhere to the outside of the hot grate.
    for(let k=0;k<83;k++){
      const xx=jitter()-.5,zz=z-.243+Math.floor(jitter()*18)*.028
      bit(k%4?0x2a170f:0x7d3b17,xx,H+.23,zz,.007+.02*jitter(),.002+.005*jitter(),.004).rotation.y=jitter()*.2
    }
    for(let side of [-1,1])for(let j=0;j<5;j++){
      const x=side*(.073+.094*j)
      rounded(ink,x,H+.067,z+.273,.059,.019,.008,.004)
      box(copper,x,H+.083,z+.277,.06,.004,.004)
    }
    for(let i=0;i<4;i++)box(steel,-.51+i*.34,H+.218,z,.012,.019,.552)
    rounded(pot,0,H+.184,z+.263,1.093,.052,.013)
    box(steel,0,H+.184,z-.263,1.093,.052,.013)
    heat(-.195,H+.23,z,.24,.83,'smoke')
    heat(.23,H+.24,z-.11,.12,.36,'oil')
    light(0,H+.257,z,0xff650b,.72,1.66)
    return H+.232
  }
  // Turn the complete portion so grill marks, tentacles and skewers
  // share the same rotation, including bends in the tube geometry.
  function turn(start,x,z,a){
    const cos=Math.cos(a),sin=Math.sin(a)
    for(let k=start;k<c.group.children.length;k++){
      const o=c.group.children[k]
      const dx=o.position.x-x,dz=o.position.z-z
      o.position.x=x+dx*cos+dz*sin
      o.position.z=z-dx*sin+dz*cos
      o.rotation.reorder('YXZ')
      o.rotation.y+=a
    }
  }
  function sausage(x,y,z){
    const start=c.group.children.length
    const m=grilled(pick([0xcd381c,0xea5332,0xe04027,0xb92c17,0xf95a34]))
    x+=(jitter()-.5)*.014;z+=(jitter()-.5)*.026
    const bendX=.007+jitter()*.014
    const b=[x-bendX*.61,y+.023,z-.077-jitter()*.015],e=[x+.007,y+.023,z+.079+jitter()*.011]
    bend(m,[b,[x+bendX,y+.025,z-.044],[x+bendX+.004,y+.025,z+.032],e],.023,7,8)
    dot(m,...b,.023);dot(m,...e,.023)
    for(let k=0;k<3;k++){
      const zz=z-.04+k*.037+.008*jitter()
      dot(0x6b210d,x+bendX,y+.047,zz,.008+jitter()*.005,.0019,.0027).rotation.y=.34+jitter()*.17
    }
    turn(start,x,z,(jitter()-.5)*.192)
  }
  function squid(x,y,z){
    const start=c.group.children.length
    const m=surface('squid',jitter()>.5?0xffede9:0xf7d6bb)
    const width=.063+.016*jitter(),len=.117+.014*jitter()
    const variant=Math.floor(jitter()*4)
    rod(bamboo,[x,y+.018,z-.138],[x,y+.018,z+.27+.053*jitter()],.004)
    organic(c,'squid',m,x,y+.025,z+.045,width,.032,len,variant)
    for(let i=-3;i<=3;i++){
      const w=(i*tau-variant)/28
      const zz=z+.045+w*len
      const top=y+.025+.032*Math.sqrt(1-w*w)
      const half=width*(1-.33*w)*Math.sqrt(1-w*w)*.76
      const angle=.087+jitter()*.086
      // A knife cut curls up at one edge as the mantle contracts.
      const dx=x+.007*w*w
      dot(m,dx,top-.004,zz-.008,half,.008,.009).rotation.y=angle
      dot(food(i%2?0x49180d:0x75311a),dx-.004,top-.004,zz,half*.94,.002,.0027).rotation.y=angle
      for(let k=0;k<6;k++){
        const d=jitter()*1.6-.8
        bit(k%3?0x431a0d:0xfecb85,dx+half*d,top+.004-.009*d*d,zz-.008-angle*half*d,.002+.004*jitter(),.0017,.002)
      }
    }
    dot(m,x,y+.022,z-.087,.042,.024,.045)
    for(let i=0;i<7;i++){
      const tip=x+(i-3)*.022+(jitter()-.5)*.033
      const twist=(i%3===0?-1:1)*(.01+jitter()*.013)
      const end=z-.19+jitter()*.036
      bend(m,[[x,y+.022,z-.107],[x+(i-3)*.018,y+.011,z-.145],
        [tip,y+.013,z-.197+.026*r()],[tip+twist,y+.031,z-.21+.025*r()],
        [tip+twist*1.24,y+.019+jitter()*.02,end]],.005+jitter()*.004,9)
      for(let j=0;j<3;j++)bit(food(0xffca8b),x+(i-3)*.018+j*.002,y+.018,z-.145-.006*j,.0028,.0021,.0029)
    }
    for(let i of [-1,1]){
      dot(m,x+i*.041,y+.013,z+.114,.03,.011,.06).rotation.y=-i*.55
      dot(0x29211e,x+i*.024,y+.04,z-.091,.008)
    }
    turn(start,x,z,(jitter()-.5)*.218)
  }
  function meat(x,y,z){
    const start=c.group.children.length
    z+=(jitter()-.5)*.077
    const skew=(jitter()-.5)*.062
    rod(bamboo,[x-.181*skew,y+.022,z-.181],[x+.317*skew,y+.022,z+.317],.004)
    for(let i=0;i<8;i++){
      const zz=z-.163+i*.043+.01*(jitter()-.5)
      const xx=x+(zz-z)*skew+(jitter()-.5)*.008
      const m=surface(i%3===0?'squid':'beef',pick([0xf7c19c,0xffe1aa,0xffd9cc,0xffffff]))
      const h=.016+.016*jitter()
      c.cut(m,xx,y+.022,zz,.026+jitter()*.007,h,.025).rotation.set(jitter()*.46,r()*.62,jitter()*.65)
      dot(grilled(0xffcd83),xx+.012,y+.032,zz,.011,.009,.016)
      if(i%4===1){
        const stripe=[]
        for(let n=-2;n<=2;n++)stripe.push([xx+.011*n,y+.022+h*(1-.1*n*n),zz+.007*Math.sin(n*2)])
        bend(glaze(i===1?0xd57432:0xf1ac6f),stripe,.0045,6,4)
      }
      for(let k=0;k<5;k++){
        const a=tau*jitter(),rho=.74*Math.sqrt(jitter())
        dot(k%3?0x491b0e:0xffdda1,xx+.026*rho*Math.cos(a),y+.022+h*(1-.57*rho*rho),
          zz+.021*rho*Math.sin(a),.002+jitter()*.004,.0017,.0028)
      }
      if(i%3===0)shower(xx,y+.022+h,zz,.022,garnish,3)
    }
    turn(start,x,z,(jitter()-.5)*.101)
  }
  function fry(sweet){
    const y=H+.285
    burner(-.104,H,z,.194)
    vessel(c,burnt,-.104,H,z,[[.155,.128],[.202,.148],[.256,.191],[.298,.254],
      [.324,.306],[.325,.323],[.317,.323],[.292,.274],[.236,.214]],48)
    cyl(oil,-.104,y,z,.301,.013,.284,46)
    ring(steel,-.104,y+.038,z,.325,.0065,48)
    for(let i=0;i<28;i++){
      const a=i*2.399963+jitter()*.19,d=.245*Math.sqrt((i+.6)/28)
      const x=-.104+Math.cos(a)*d,zz=z+Math.sin(a)*d
      const toast=pick(roast)
      const m=toast===roast[2]?surface('fried',0xffc590):tofu
      if(sweet) ball(m,x,y+jitter()*.014,zz,.026,.024,.027)
      else rounded(m,x,y-.003+jitter()*.019,zz,.058,.042,.067,.009)
        .rotation.set(r()*.74-.37,tau*r(),r()*.65-.3)
      for(let k=0;k<9;k++){
        const theta=k*2.4
        const xx=x+.037*Math.cos(theta),tz=zz+.037*Math.sin(theta)
        const R=.002+jitter()*.007
        dot(glaze([0xffe392,0xb5680c,0xfff3c6][k%3]),xx,y+.007,tz,R,.76*R,R)
      }
    }
    bubbles(-.104,y+.008,z,.29,145)
    heat(-.104,y+.049,z,.21,.85,'oil')
    heat(-.104,y+.049,z,.13,.4,'steam')
    const x=.399
    // Shallow wire basket and a long-handled round skimmer.
    vessel(c,washed,x,H,z,[[.072,0],[.084,.015],[.124,.055],[.163,.142],[.169,.16],[.165,.172],[.159,.17],[.148,.13]],28)
    ring(steel,x,H+.162,z,.166,.009,30)
    for(let i=0;i<9;i++){
      const a=tau*i/9
      rod(darkSteel,[x+Math.cos(a)*.108,H+.057,z+Math.sin(a)*.108],[x+Math.cos(a)*.162,H+.162,z+Math.sin(a)*.162],.004)
    }
    for(let i=0;i<26;i++){
      const a=i*2.4,d=Math.sqrt(i/26)*.127
      const xx=x+Math.cos(a)*d,yy=H+.222-d*.35,zz=z+Math.sin(a)*d
      const m=pick(roast)===roast[1]?surface('fried',0xffdba9):tofu
      if(sweet)ball(m,xx,yy,zz,.025)
      else rounded(m,xx,yy-.008,zz,.062,.047,.053,.008).rotation.set(.6*r(),tau*r(),r())
    }
    ring(steel,-.073,y+.016,z-.144,.089,.004,25)
    for(let k=1;k<5;k++)ring(darkSteel,-.073,y-.024+k*.01,z-.144,.019*k,.0015,14,4)
    for(let k=0;k<8;k++){
      const a=k*tau/8
      rod(steel,[-.073,y-.029,z-.144],[-.073+.089*Math.sin(a),y+.016,z-.144+.089*Math.cos(a)],.0015)
    }
    rod(steel,[.009,y+.016,z-.16],[.294,y+.068,z-.281],.008)
    rod(ink,[.202,y+.048,z-.25],[.368,y+.081,z-.32],.015)
  }
  function bowl(x,y,z,rad=.118){
    contact(x,y,z,.24)
    vessel(c,white,x,y,z,[[.053,.002],[.056,.016],[rad*.65,.03],[rad*.836,.061],
      [rad*.948,.096],[rad,.12],[rad,.125],[rad-.005,.126],[rad-.012,.11],[rad*.846,.082]],36)
    ring(glaze(0x1a4f77),x,y+.115,z,rad*.992,.002,32,4)
    ring(glaze(0x146d91),x,y+.109,z,rad*.978,.003,28,4)
    ring(white,x,y+.008,z,.056,.008,19)
    return y+.12
  }
  function rice(x,y,z){
    const height=bowl(x,y,z)
    ball(food(0xffeddb),x,height-.004,z,.114,.032,.114)
    for(let i=0;i<29;i++){
      const a=tau*r(),d=Math.sqrt(r())*.068
      box(food(pick([0x863311,0x873817,0xf6ad65,0xb05415])),x+Math.cos(a)*d,height+.035-d*.15,z+Math.sin(a)*d,.026,.021,.023)
        .rotation.set(.48*r(),r()*PI,.34*r())
    }
    shower(x,height+.046,z,.055,garnish,14)
    dot(food(0xfdcb88),x+.055,height+.022,z+.058,.038,.024,.025)
    dot(glaze(0xf28a0a),x+.055,height+.04,z+.058,.02,.009,.015)
  }
  function noodles(x,y,z){
    const height=bowl(x,y,z,.137)
    cyl(brothBase,x,height-.018,z,.128,.012,.126,36)
    noodleToppings(c,x,height,z,jitter)
    heat(x,height+.022,z,.067,.22)
  }
  function soupStand(noodle){
    const color=noodle?0xd45221:0xa3460d
    burner(-.21,H,z,.186)
    broth(-.21,H+.14,z,.262,.254,color)
    bubbles(-.21,H+.407,z,.237,47)
    shower(-.21,H+.41,z,.215,garnish,37,.009)
    for(let i=0;i<21;i++){
      const a=tau*r(),d=Math.sqrt(r())*.201
      const xx=-.21+Math.cos(a)*d,zz=z+Math.sin(a)*d
      c.cut(beef,xx,H+.389+jitter()*.025,zz,.018+.02*jitter(),.014+jitter()*.012,.028)
        .rotation.set(jitter()*.46,a,jitter()*.46)
    }
    heat(-.21,H+.417,z,.22,1.1)
    if(noodle){
      broth(.327,H,z-.115,.19,.302,0xffca92)
      bubbles(.327,H+.313,z-.115,.164,27)
      for(let k=0;k<14;k++){
        const a=k*.74
        const d=.043+.055*jitter(),phase=jitter()*tau
        const points=[]
        for(let j=0;j<10;j++)points.push([.32+.03*Math.sin(k)+Math.cos(a+j*.72)*(d+.012*Math.sin(j+phase)),
          H+.309+.014*Math.cos(phase+j*.93),z-.115+.018*Math.cos(k)+(d+.019*Math.sin(phase+j*2))*Math.sin(a+j*.63)])
        bend(glaze(0xfbd794),points,.0037,12,4)
      }
      heat(.327,H+.324,z-.115,.134,.67)
      noodles(.352,H,z+.22)
    }else{
      for(let i=0;i<4;i++){
        cyl(food(0xe6a94e),.33,H+.065+i*.108,z-.107,.2,.104,.197,22)
        ring(sx,.33,H+.014+i*.108,z-.107,.198,.006,20)
        ring(sx,.33,H+.11+i*.108,z-.107,.199,.006,20)
      }
      cyl(bamboo,.33,H+.451,z-.107,.19,.029,.21,23)
      for(let i=0;i<11;i++)box(sx,.33,H+.47,z-.107+(i-5)*.028,Math.sqrt(.19**2-((i-5)*.028)**2)*1.9,.007,.006)
      bend(sx,[[.282,H+.47,z-.107],[.32,H+.505,z-.107],[.381,H+.47,z-.107]],.011)
      heat(.33,H+.47,z-.107,.149,.72)
      rice(.34,H,z+.22)
    }
  }

  function fruitStand(){
    const species=['guava','mango','apple','citrus','watermelon','pineapple','dragon','mango']
    // Heights taper independently of diameter so the bins read as different
    // crops, with the softer fruit piled more loosely and less deeply.
    const scale=[1.13,1.34,.98,.984,1.03,1.52,1.26,1.09]
    const tint=[0xffffff,0xeacbbe,0xe0ffdf,0xffedd6,0xffffff,0xe4eddf,0xffd2c2]
    function melon(x,y,z,radius){
      organic(c,'watermelon',surface('watermelon'),x,y,z,radius,radius*.956,radius*.91)
        .rotation.set(.28,.3,-.52)
      dot(0x593918,x+.055,y+radius*.793,z+.038,.008,.005,.008)
    }
    function cutMelon(x,y,z){
      const m=surface('watermelon',0xdaf8bc)
      const points=[]
      for(let k=0;k<=10;k++){
        const a=k*PI*.05
        points.push([.121*Math.sin(a),-.117*Math.cos(a)])
      }
      const tilt=.737
      vessel(c,m,x,y,z,points,30).rotation.x=tilt
      cyl(0xd9f2ab,x,y,z,.118,.005,.118,31).rotation.x=tilt
      cyl(surface('slice'),x,y+.002,z+.002,.108,.005,.108,40).rotation.x=tilt
      for(let j=0;j<28;j++){
        const a=j*2.4,r=.033+.059*jitter()
        const dx=r*Math.cos(a),dz=r*Math.sin(a)
        bit(0x351e0e,x+dx,y+.006-Math.sin(tilt)*dz,z+.006+Math.cos(tilt)*dz,.0025,.002,.004)
          .rotation.set(tilt,a,0)
      }
    }
    for(let col=0;col<4;col++){
      const x=-.472+col*.314
      for(let row=0;row<2;row++){
        const z0=z+.16-row*.331,y=H+.134*row
        const m=mat(row?[0x157060,0x1a587c][col%2]:[0xb42c29,0xb6451e][col%2],'plastic')
        if(row)box(darkSteel,x,H+.064,z0,.302,.134,.293)
        const depth=.309
        rounded(m,x,y+.046,z0,.303,.092,depth,.009)
        box(ink,x,y+.047,z0+.155,.266,.048,.002)
        for(let k=0;k<11;k++)box(m,x+(k-5)*.025,y+.048,z0+.158,.007,.054,.008)
        for(let j=-1;j<=1;j++)box(m,x,y+.049+j*.023,z0+.157,.274,.007,.006)
        rounded(m,x,y+.09,z0,.314,.016,.319,.006)
        box(0x443e24,x,y+.099,z0,.29,.003,.296)
        // Folded anti-bruising foam sheets lining the crate, with one curled corner.
        for(let k=0;k<4;k++){
          const tip=.138-.01*k
          box(k%2===1?0x6d8252:0x837453,x,y+.104,z0+tip,.283,.003,.012)
            .rotation.x=-.17+.029*k
        }
        if(row&&col===0){
          melon(x-.03,y+.213,z0-.031,.115)
          cutMelon(x+.035,y+.346,z0+.031)
        }
        if(row&&col===1)for(let k=0;k<3;k++){
          const xx=x+(k-1)*.093,zz=z0+(k%2===0?-.058:.064)
          const h=.095+.023*jitter()
          organic(c,'pineapple',surface('pineapple'),xx,y+.101+h*.87,zz,.07,h,.07,k).rotation.y=1.75*k
          for(let j=0;j<16;j++)leaf(c,xx,y+.072+1.88*h,zz,j*2.399,-.62-.804*jitter(),
            .087+.119*jitter(),.014,j%2?0x51652c:0x6b7c41,j%4)
        }
        const kind=col+4*row
        for(let layer=0;layer<3;layer++)for(let a=0;a<4-layer;a++)for(let b=0;b<4-layer;b++){
          const angle=layer>0?r():0
          if(row&&col<2)continue
          if(layer===2&&(kind===7||jitter()<.46))continue
          const name=species[kind]
          const xx=x+(a-1.5+.5*layer)*.071+.013*(jitter()-.5)
          const yy=y+.104+scale[kind]*(.029+layer*(kind===1?.043:.051))+.006*(jitter()-.5)
          const zz=z0+(b-1.5+.5*layer)*.071+.021*(jitter()-.5)
          const h=(.031+jitter()*.007)*scale[kind]
          const radius=.031+jitter()*.0073
          const color=tint[Math.floor(jitter()*tint.length)]
          const fruit=organic(c,name,surface(name,color),xx,yy,zz,radius,h,.035,(a+b+layer)%3)
          fruit.rotation.set(jitter()*.54-.29,jitter()*tau,jitter()*.83-.42)
          if(kind===1)fruit.rotation.z+=.38*Math.sin(a*1.92+b*.88+layer)
          if(layer===0)contact(xx,y+.101,zz,radius*3.06,.086)
          if(kind===6){
            for(let n=0;n<5;n++){
              const a=2.4*n+xx
              leaf(c,xx+.027*Math.sin(a),yy+.011,zz+.027*Math.cos(a),a,-1.1,.024,.006,
                n%2?0xc88554:0xb7ba48,n%3)
            }
          }
          if(layer>0&&kind===2){
            rod(0x4b3620,[xx,yy+h*.63,zz],[xx+.003,yy+h+.007,zz+.005],.0023)
          }
          if(layer>0&&jitter()>.48){
            leaf(c,xx,yy+h-.005,zz,angle*tau,-.26,.032,.009,kind===6?0x827b29:0x427224,layer)
          }
        }
      }
    }
    const tagX=.202
    rod(bamboo,[tagX,H+.017,z+.33],[tagX,H+.17,z+.33],.004)
    box(0xc18b5d,tagX,H+.136,z+.336,.217,.138,.004).rotation.z=-.096
    c.sign(2,tagX,H+.136,z+.34,.211,.132,0,0,0,-.096)
    box(bamboo,display,H+.022,z,.67,.041,.526)
    for(let i=0;i<4;i++){
      for(let j=0;j<4;j++){
        const x=display-.228+i*.15,zz=z-.173+j*.115
        const tint=i===1?0xf72731:i===3?0xefe9ab:0xffb219
        cyl(glass,x,H+.11,zz,.059,.14,.048,14)
        ring(white,x,H+.181,zz,.059,.0018,12,3)
        for(let l=0;l<7;l++){
          const a=l*2.4
          box(i===1?surface('slice'):glaze(tint),x+Math.cos(a)*.027,H+.119+l*.012,zz+Math.sin(a)*.027,.039,.04,.04).rotation.set(r(),r(),r())
        }
        rod(bamboo,[x,H+.159,zz],[x+.026,H+.297,zz-.029],.002)
      }
    }
  }
  function tanghulu(){
    for(let row=0;row<3;row++){
      const y=H+.061+.113*row,zz=z+.215-.22*row
      box(casing,.023,H+(y-H)*.5,zz,1.083,y-H,.197)
      for(let i=0;i<10;i++){
        const x=(i-4.5)*.102
        const dx=.025*(i-4.5)+.03*(jitter()-.5),dz=.045*(1-row)+.021*(jitter()-.5)
        rod(bamboo,[x,y,zz],[x+dx,y+.378,zz+dz],.0026)
        for(let j=0;j<5;j++){
          const offset=.146+j*.047
          const tint=j===2 && row===1?0xa6b615:row===0?0xff301c:jitter()>.34?0xd20c13:0xf92d0e
          const xx=x+dx*offset/.378,z1=zz+dz*offset/.378
          ball(mat(tint,'sugar'),xx,y+offset,z1,.022+jitter()*.005,.026,.025).rotation.z=.3*jitter()
          if(jitter()>.63)dot(mat(0xff932a,'sugar'),xx+.016,y+offset-.021,z1+.012,.005,.009,.005)
        }
      }
    }
    tray(display,H,z,.682,.54)
    for(let i=0;i<8;i++){
      const x=display-.25+.071*i
      rod(bamboo,[x,H+.039,z-.21],[x,H+.039,z+.247],.003)
      for(let k=0;k<6;k++)dot(glaze(i%3?0xe0161b:0xff7611),x,H+.055,z-.178+.057*k,.028)
    }
  }
  function milkTea(x,y,z,color){
    cyl(glaze(color),x,y+.094,z,.056,.184,.042,16)
    for(let i=0;i<18;i++){
      const a=i*2.4
      dot(glaze(0x281313),x+Math.cos(a)*.041,y+.013+.034*r(),z+Math.sin(a)*.041,.008)
    }
    ring(white,x,y+.185,z,.056,.0025,14)
    for(let j=0;j<4;j++){
      const a=j*.61-.93
      bend(glaze(0x9a5c31),[[x+.043*Math.sin(a),y+.029,z+.043*Math.cos(a)],
        [x+.048*Math.sin(a+.16),y+.072,z+.048*Math.cos(a+.16)],
        [x+.051*Math.sin(a),y+.1+jitter()*.038,z+.051*Math.cos(a)]],.002,5,4)
    }
    cyl(white,x,y+.189,z,.059,.006,.059,16)
    cyl(glaze(0xc34d28),x,y+.194,z,.05,.004)
    rod(mat(pick([0x9f1336,0x4689c0,0x242631]),'plastic'),[x,y+.19,z],[x+.021,y+.306,z-.02],.006)
  }
  function drinks(){
    for(let i=0;i<3;i++){
      const x=-.407+i*.287
      cyl(ink,x,H+.06,z-.105,.121,.114)
      cyl(steel,x,H+.295,z-.105,.126,.38,.126,18)
      cyl(ink,x,H+.513,z-.105,.129,.052)
      box(darkSteel,x,H+.162,z+.051,.036,.041,.107)
      cyl(ink,x,H+.143,z+.102,.012,.037,.012,8)
      box(casing,x,H+.206,z+.075,.055,.094,.011).rotation.x=-.45
      cyl(ink,x,H+.555,z-.105,.04,.031)
    }
    // Cup sealer with a film spool and a cup in the lower cradle.
    box(casing,.491,H+.303,z-.083,.284,.603,.327)
    box(darkSteel,.491,H+.195,z+.093,.226,.296,.042)
    box(steel,.491,H+.045,z+.162,.225,.056,.198)
    box(casing,.491,H+.372,z+.124,.228,.094,.169)
    cyl(paper,.492,H+.688,z-.126,.104,.168,.104,18).rotation.z=PI/2
    cyl(ink,.492,H+.688,z-.126,.024,.28).rotation.z=PI/2
    box(mat(0x77faaf,'glow'),.491,H+.496,z+.089,.132,.046,.006)
    for(let k=0;k<4;k++)milkTea(-.422+.195*k,H,z+.209,k%2?0xd4a269:0xf9d09b)
    for(let k=0;k<3;k++)milkTea(display+(k-1)*.183,H,z+.14,0xe6b782)
    for(let k=0;k<3;k++){
      const x=display+(k-1)*.18
      cyl(steel,x,H+.111,z-.105,.077,.22,.047,13)
      cyl(darkSteel,x,H+.242,z-.105,.035,.052,.073,13)
      cyl(steel,x,H+.292,z-.105,.032,.046)
    }
  }
  function shavedIce(x,y,z){
    const h=bowl(x,y,z,.129)
    ball(white,x,h,z,.12,.118,.12)
    for(let i=0;i<26;i++){
      const a=2.4*i,b=i*.056
      const dx=Math.cos(a)*Math.sin(b)*.114,dz=Math.sin(a)*Math.sin(b)*.114
      box(glaze(pick([0xffa90e,0xffc02a,0xffd341])),x+dx,h+Math.cos(b)*.112,z+dz,.038,.033,.038)
        .rotation.set(b,a,r())
    }
    ball(food(0xffdd65),x,h+.126,z,.055,.052,.055)
  }
  function iceStand(){
    const blue=mat(0x73a9ad,'coat')
    box(blue,-.277,H+.054,z-.04,.462,.104,.499)
    for(const s of [-1,1])cyl(steel,-.277+s*.185,H+.346,z-.049,.021,.561)
    cyl(blue,-.277,H+.573,z-.049,.158,.177)
    cyl(steel,-.277,H+.333,z-.049,.023,.306)
    cyl(steel,-.277,H+.391,z-.049,.13,.036)
    cyl(white,-.277,H+.318,z-.049,.122,.112)
    cyl(darkSteel,-.277,H+.251,z-.049,.137,.029)
    ring(darkSteel,-.076,H+.584,z-.042,.113,.011).rotation.y=PI*.5
    rod(ink,[-.078,H+.656,z-.126],[.032,H+.656,z-.126],.017)
    for(let i=0;i<2;i++)for(let j=0;j<3;j++){
      const x=.163+i*.241,zz=z+.237-j*.237
      const tint=[0xffc110,0xb01a1a,0xdd9b47,0x471010,0xe4d984,0x341821][i*3+j]
      cyl(steel,x,H+.06,zz,.105,.119,.081)
      cyl(glaze(tint),x,H+.117,zz,.10,.008)
      for(let k=0;k<23;k++){
        const a=tau*r(),d=Math.sqrt(r())*.081
        bit(glaze(tint),x+Math.cos(a)*d,H+.131,zz+Math.sin(a)*d,.015,.017,.014)
      }
    }
    for(let i=0;i<2;i++)shavedIce(display+(i-.5)*.307,H,z+.029)
  }

  if(type===0){
    oven(-.258,H,z,.319)
    oven(.35,H,z-.013,.281)
    if(c.center){
      // Stainless lid, tipped aside, and the long-handled oven tongs.
      cyl(washed,.35,H+.292,z-.051,.216,.019,.222,45)
      ring(steel,.35,H+.303,z-.051,.198,.005,42)
      ring(washed,.35,H+.303,z-.051,.161,.0025,42)
      for(const x of [.277,.423]){
        rounded(darkSteel,x,H+.304,z-.051,.036,.009,.05,.004)
        for(const s of [-1,1])dot(steel,x,H+.31,z-.051+s*.015,.0055)
      }
      bend(steel,[[.277,H+.303,z-.051],[.284,H+.351,z-.051],[.416,H+.351,z-.051],[.423,H+.303,z-.051]],.011,9)
    }
    tray(display,H,z,.727,.542,true)
    for(let row=0;row<3;row++)for(let i=0;i<5;i++){
      bun(display+(i-2)*.135+r()*.009,H+.07,z-.16+row*.159+r()*.012)
    }
    // Folded tongs laid diagonally across the closed oven's metal lid.
    const rest=H+(c.center?.313:.299)
    for(const s of [-1,1]){
      const ax=.13,az=z+.024,ex=.542,ez=z+.165+s*.026
      rod(washed,[ax,rest,az+s*.008],[ex,rest,ez],.007,7)
      rod(mat(0x472e1d,'coat'),[ax,rest,az+s*.008],[.282,rest,z+.076+s*.013],.009,6)
      dot(darkSteel,ex,rest-.003,ez,.028,.008,.012).rotation.y=-.313
      for(let k=0;k<4;k++)bit(steel,ex+.009*k-.014,rest+.004,ez+.003*k-.004,.002,.003,.008)
    }
    bend(steel,[[.16,rest,z+.026],[.12,rest,z+.018],[.121,rest,z+.035],[.15,rest,z+.04]],.006,7)
    // Fallen sesame seeds and flour collect in the narrow strip of
    // steel in front of the ovens, with gaps where the worktop was wiped.
    for(let i=0;i<67;i++){
      const a=tau*jitter(),d=.113*Math.sqrt(jitter())
      const xx=(i<45?.014:-.461)+Math.cos(a)*d
      const zz=z+.285+Math.sin(a)*d*.67
      bit(i%9===0?0x5d3317:0xe6bf78,xx,H+.0015,zz,.0013+.0027*jitter(),.0013,.0016).rotation.y=a*.71
    }
  }else if(type===1||type===7){
    const y=griddle()
    for(let i=0;i<3;i++)for(let j=0;j<2;j++){
      if(type===1)omelet(-.381+i*.307,y,z-.147+.294*j,i===0)
      else pancake(-.381+i*.307,y,z-.147+.294*j)
    }
    for(let k=0;k<2;k++){
      const x=display+(k-.5)*.32
      cyl(white,x,H+.016,z,.15,.031,.103)
      if(type===1)omelet(x,H+.031,z,true)
      else for(let layer=0;layer<4;layer++)pancake(x,H+.031+layer*.023,z)
    }
  }else if(type===2||type===8){
    fry(type===8)
    tray(display,H,z,.693,.491,true)
    for(let i=0;i<7;i++)for(let j=0;j<5;j++)for(let k=0;k<2;k++){
      const x=display+(i-3)*.089+.009*r(),zz=z+(j-2)*.085
      if(type===2)box(pick(roast)===roast[0]?surface('fried',0xffc693):tofu,x,H+.061+k*.047,zz,.074,.048,.068).rotation.set(.36*r(),.84*r(),.19*r())
      else dot(food(pick(roast)),x,H+.061+k*.059,zz,.033)
    }
  }else if(type===3||type===4){
    const y=charcoalGrill()
    tray(display,H,z,.674,.509,true)
    for(let i=0;i<49;i++){
      const xx=(jitter()-.54)*.92,zz=z+.281+.08*jitter()
      const d=.001+.008*jitter()**3
      bit(glaze(i%2?0x502310:0x8f4622),xx,H+.0013,zz,d,.0014,d*.73).rotation.y=jitter()*PI
    }
    if(type===3){
      for(let k=0;k<3;k++)squid(-.401+k*.206,y,z+(jitter()-.5)*.068)
      for(let k=0;k<5;k++)meat(.159+k*.077,y,z)
      for(let k=0;k<3;k++)squid(display+(k-1)*.203,H+.042,z)
    }else{
      for(let i=0;i<13;i++)for(let j=0;j<2;j++)sausage((i-6)*.076,y,z+(j-.5)*.247)
      for(let i=0;i<8;i++)for(let j=0;j<2;j++)sausage(display+(i-3.5)*.076,H+.038,z+(j-.5)*.223)
    }
  }else if(type===5||type===6){
    soupStand(type===6)
    for(const k of [-1,1]){
      if(type===6)noodles(display+k*.166,H,z+.074)
      else rice(display+k*.157,H,z+.058)
    }
  }else if(type===9)fruitStand()
  else if(type===10)tanghulu()
  else if(type===11)drinks()
  else iceStand()
}

const garnish=[0x8aaf3e,0x358029,0x709c31,0xd6e894,0x4e9437]
function scatter(c,x,y,z,rad,palette,count,size=.008){
  const {r,box,pick}=c
  for(let i=0;i<count;i++){
    const a=r()*tau,d=Math.sqrt(r())*rad
    box(pick(palette),x+Math.cos(a)*d,y+r()*.003,z+Math.sin(a)*d,size*.63,size*.6,size*(1+r()))
      .rotation.set(.26*r(),tau*r(),.24*r())
  }
}

// One recipe for the stall display and the bowls under the umbrellas.
export function noodleToppings(c,x,height,z,jitter=c.r,strand=c.bend){
  const {r,pick,mat,surface,bend,ring}=c
  const beef=surface('beef')
  const food=color=>mat(color,'food'),glaze=color=>mat(color,'glaze')
  // Ribbon noodles diving into the stock and emerging at different angles.
  for(let i=0;i<8;i++){
    const a=r()*PI
    const radius=.034+r()*.057,phase=r()*tau
    const width=.0028+r()*.0018,off=(r()-.5)*.044
    let points=[]
    for(let j=0;j<14;j++){
      const phi=a+j*.469
      const rad=radius+.013*Math.cos(phase+.87*j)
      points.push([x+Math.cos(phi)*rad+off,
        height+.004+.014*Math.sin(phase+.87*j)-.021*Math.abs((j-6.5)/6.5),
        z+.74*Math.sin(phi)*rad+.014*Math.sin(phase+.36*j)])
    }
    strand(glaze(i%3===0?0xf6c579:0xeedba2),points,width,18,5)
  }
  for(let i=0;i<8;i++){
    const points=[]
    const start=(i-4)*.013
    for(let k=0;k<11;k++){
      const a=.286*k
      const d=.066+.025*Math.sin(i*1.1+a*2.1)+.006*Math.sin(k*2.4+i)
      points.push([x+(d+.012)*Math.cos(a)+start*.39,
        height-.014+.017*Math.sin(a)+.009*Math.cos(k*1.42+i*2.3),
        z+d*Math.sin(a)+.016+.008*Math.sin(k*.64+i)])
    }
    strand(glaze(i%2?0xefd18a:0xebc07b),points,.0038,14,4)
  }
  for(let i=0;i<5;i++){
    const a=1.85+.673*i
    const xx=x+Math.sin(a)*.076,zz=z+Math.cos(a)*.071
    const m=pick([beef,beef,surface('beef',0xeac7aa)])
    const l=.029+jitter()*.012
    c.cut(m,xx,height+.004,zz,l,.019,.025).rotation.set(r()*.43,a+r()*.57,-.3+jitter()*.6)
    if(i%2===0){
      const stripe=[]
      for(let j=-2;j<3;j++)stripe.push([xx+.008*j,height+.021-.0015*j*j,zz+.006*Math.sin(j*2)])
      bend(food(0xd8935d),stripe,.002,6,4)
    }
  }
  for(let i=-1;i<3;i++){
    const angle=1.185+i*.233
    const ax=x+.004,az=z+.011
    const bx=ax+Math.sin(angle)*.067,bz=az+Math.cos(angle)*.067
    bend(glaze(i%2===0?0xc9df81:0xd3ebad),[[ax,height-.011,az],
      [ax+(bx-ax)*.65,height+.009,az+.01],[bx,height+.015,bz]],.009,5)
    leaf(c,bx,height+.015,bz,angle,.09-.11*i,.055,.023,surface('greens',i%2?0xd3ebba:0xffffff),i+1)
  }
  scatter(c,x-.014,height+.008,z,.037,garnish,21)
  for(let j=0;j<9;j++){
    const a=j*2.4
    ring(glaze(j===2?0xe5370a:0x659e1d),x-.028+.029*Math.sin(a),height+.018,
      z+.028*Math.cos(a),.005,.0015,7,3).rotation.z=jitter()*.65
  }
  for(let i=0;i<6;i++){
    const a=i*.52,d=.041+jitter()*.021
    const xx=x-d*Math.cos(a),zz=z+.011+d*Math.sin(a)
    ring(glaze(i%2?0xb31a0b:0x789f16),xx,height+.009,zz,.006,.0019,8,4).rotation.z=.7*jitter()
  }
}
