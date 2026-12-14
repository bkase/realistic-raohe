import {stallArt} from './stall-art.js'
import {createKit,PI,tau,ink,charcoal,paper,bamboo} from './stall-kit.js'
import {cook} from './cooking.js'
import {vessel,leaf} from './kitchen.js'
import {coverCart} from './awnings.js'

function stainlessCart(c){
  const {center,index,w,front,mat,steel,darkSteel,pick,box,rod,cyl,sign,H,shadow,light}=c
  const apron=mat(pick([0x6d1012,0xd1411b,0x214348,0x232325,0x8a1712,0x264a59,0x9e321b]),'coat')
  const mid=front-.378
  // Stainless wrap, inset drawers and caster wheels.
  box(darkSteel,0,.488,mid,w-.157,.635,.711)
  const surface=c.surface('table')
  c.rounded(surface,0,H-.044,mid,w-.075,.088,.764,.012).rotation.y=index%2?0:PI
  c.rounded(c.surface('brushed'),0,H-.091,front-.021,w-.143,.024,.047,.006)
  rod(darkSteel,[-w*.47,H-.078,front+.002],[w*.47,H-.078,front+.002],.003)
  box(steel,0,H-.121,front-.017,w-.143,.031,.034)
  for(let k=0;k<9;k++){
    const x=(k-4)*w*.109
    c.dot(darkSteel,x,H-.089,front+.003,.006,.006,.003)
  }
  box(apron,0,.465,front-.019,w-.188,.551,.024)
  box(steel,0,.184,front-.003,w-.143,.04,.039)
  for(const side of [-1,1]){
    const x=side*(w*.5-.139)
    box(steel,x,.461,front-.004,.07,.536,.036)
    for(const dir of [-1,1]){
      const zz=mid+.282*dir
      cyl(ink,x,.082,zz,.082,.06,.082,12).rotation.z=PI*.5
      cyl(steel,x,.082,zz,.052,.066,.052,10).rotation.z=PI*.5
      box(steel,x,.142,zz,.091,.116,.054)
    }
    for(let j=0;j<3;j++){
      cyl(darkSteel,x,.234+j*.233,front+.017,.01,.009,.01,6).rotation.x=PI*.5
    }
    // End-panel grille and tubular lifting handle.
    const edge=side*(w*.5-.072)
    box(steel,edge,.456,mid,.033,.512,.647)
    for(let j=0;j<8;j++)box(ink,edge+side*.018,.316+j*.034,mid,.018,.014,.322)
    rod(steel,[edge+side*.072,.734,mid-.21],[edge+side*.072,.734,mid+.21],.014)
    for(const s of [-1,1])rod(steel,[edge,.734,mid+s*.21],[edge+side*.072,.734,mid+s*.21],.017)
  }
  if(index%3===0){
    const tw=w*.657
    sign(0,0,.467,front+.003,tw,.471,0,2)
    light(0,.445,front+.065,0xff7947,.61,1.87)
  }else{
    const dx=index%3===1?-.487:0
    sign(1,dx,.457,front+.009,.943,.486,0,index%3===1?0:2)
    for(let k of [-1,1])box(darkSteel,dx+k*.434,.683,front+.015,.032,.073,.019)
    if(dx!==0)sign(0,.553,.461,front+.009,1.039,.31,0,index%4===0?2:0)
    for(const s of [-1,1]){
      for(let j=0;j<7;j++)box(darkSteel,s*(w*.5-.339),.337+j*.039,front+.004,.264,.013,.021)
    }
  }
  if(center){
    const rear=-front+.164
    box(darkSteel,0,.458,rear,w-.206,.638,.303)
    c.rounded(surface,0,.817,rear,w-.118,.079,.358)
    box(apron,0,.475,-front+.005,w-.224,.502,.034)
    sign(0,0,.467,-front-.014,w*.723,.46,PI,index%2===0?2:0)
    for(const side of [-1,1]){
      const x=side*(w*.5-.116)
      box(steel,x,.434,-front+.007,.061,.731,.041)
      cyl(ink,x,.081,rear,.081,.077,.081,10).rotation.z=PI*.5
      // A laminated menu is fitted to the short ends of the rolling cart.
      box(apron,side*(w*.5-.047),.466,-.268,.044,.462,.827)
      sign(1,side*(w*.5-.023),.466,-.268,.787,.422,side*PI*.5,2)
    }
  }else{
    box(darkSteel,0,.786,-front+.211,w-.115,.081,.44)
    for(let i=0;i<4;i++)box(darkSteel,(i-1.5)*(w-.221)/3,.384,-front+.04,.048,.768,.047)
  }
  shadow(0,mid,w+.28,1.316,.69)
}

function casework(c){
  const {w,H,front,index,type,sign,mat,box,cyl,rod,dot,glass,steel,darkSteel,r,light}=c
  const x=-w*.5+.575,z=front-.375
  const height=type===10||type===0?.462:.417+r()*.209
  const lid=H+height
  for(let s of [-1,1]){
    for(let k of [-1,1])box(steel,x+s*.414,H+height*.5,z+k*.298,.029,height,.027)
    box(glass,x+s*.414,H+height*.5,z,.004,height,.591)
    box(steel,x,lid-.034,z+.305*s,.882,.048,.029)
  }
  c.rounded(c.surface('brushed'),x,lid,z,.894,.031,.658,.007)
  box(glass,x,lid-.5*height,z+.297,.828,height-.033,.004)
  box(darkSteel,x,H+.022,z+.304,.848,.045,.035)
  const tint=type===6||type>8?0xeaeeff:0xffc575
  box(mat(tint,'glow'),x,lid-.039,z+.264,.788,.016,.024)
  light(x,lid-.09,z+.139,tint,.84,1.51)
  const angle=.069*r()-.039
  const tagX=x+.138-r()*.42
  box(0x98774a,tagX,H+.138,z+.337,.241,.166,.006).rotation.z=angle
  sign(2,tagX,H+.138,z+.341,.236,.159,0,0,0,angle)
  for(let s of [-1,1])box(0xdfd2b0,tagX+.092*s,H+.213,z+.347,.035,.036,.004).rotation.z=s*.117
  if(index%3===2){
    const y=lid+.137
    box(ink,x,y,z+.023,.539,.261,.023).rotation.x=-.155
    sign(1,x,y,z+.041,.519,.242,0,2,-.155)
    for(let s of [-1,1])rod(steel,[x+s*.167,lid+.016,z-.121],[x+s*.167,y,z+.003],.01)
  }else if(index%3===1){
    // Takeaway boxes with nested flared sides.
    for(let j=0;j<2;j++)for(let k=0;k<6;k++){
      const dx=x+(j-.5)*.298
      box(paper,dx,lid+.042+k*.021,z,.243,.049,.149)
      box(0xdfd6c0,dx,lid+.064+k*.021,z,.251,.008,.156)
    }
  }else{
    for(let k=0;k<3;k++){
      const dx=x+(k-1)*.193
      cyl(steel,dx,lid+.105,z,.078,.185,.076,12,true)
      cyl(darkSteel,dx,lid+.208,z,.079,.021,.079,12)
      dot(ink,dx,lid+.227,z,.017,.014,.017)
    }
  }
}

function bottle(c,x,y,z,color,cap,scale=1){
  const {mat,cyl}=c
  const m=mat(color,'plastic'),top=mat(cap,'plastic')
  c.contact(x,y,z,.117*scale)
  if(y>1.6){
    cyl(m,x,y+.085*scale,z,.036*scale,.171*scale,.038*scale,9,true)
    cyl(m,x,y+.188*scale,z,.017*scale,.035*scale,.036*scale,9,true)
  }else{
    vessel(c,m,x,y,z,[[.031,0],[.037,.004],[.038,.012],[.036,.151],
      [.035,.171],[.032,.184],[.017,.197],[.016,.205]],14).scale.setScalar(scale)
  }
  cyl(top,x,y+.209*scale,z,.019*scale,.02*scale,.019*scale,14)
  cyl(top,x,y+.236*scale,z,.004*scale,.039*scale,.012*scale,9)
  if(y<1.6)c.ring(top,x,y+.207*scale,z,.019*scale,.002,10,3)
  c.dot(0x662509,x+.004,y+.252*scale,z,.003,.003,.004)
  const flavor=[0xb92116,0xf7ab11,0x4d200d,0xa17629].indexOf(color)
  const variant=flavor<0?color%4:flavor
  c.mesh(c.wraps[variant+(c.type>=9?4:0)],c.labelStock,x,y+.101*scale,z,scale,scale,scale)
    .rotation.y=PI+.51*Math.sin(x*55+c.index)
}
function bowls(c,x,y,z,n,metal=false){
  const {cyl,steel,darkSteel}=c
  const rim=metal?darkSteel:0xd6c6af
  const cup=metal?steel:paper
  c.contact(x,y,z,.18)
  cyl(cup,x,y+.04,z,.082,.079,.057,12)
  for(let i=0;i<n;i++){
    cyl(cup,x,y+.085+i*.017,z,.083,.018,.076,9,true)
    cyl(rim,x,y+.094+i*.017,z,.085,.005,.085,9,true)
  }
  cyl(rim,x,y+.067+n*.017,z,.079,.005,.076,12)
}
function basket(c,x,y,z,w,d,tint,produce){
  const {box,mat,r,pick,bit}=c
  const m=mat(tint,'plastic')
  box(m,x,y+.013,z,w,.026,d)
  box(ink,x,y+.056,z,w-.021,.071,d-.024)
  for(const s of [-1,1]){
    box(m,x,y+.096,z+s*d*.5,w+.023,.024,.018)
    box(m,x+s*w*.5,y+.096,z,.02,.024,d)
    for(let i=0;i<9;i++)box(m,x+(i/8-.5)*w,y+.059,z+s*d*.5,.017,.089,.01)
    for(let i=0;i<5;i++)box(m,x+s*w*.5,y+.059,z+(i/4-.5)*d,.01,.089,.013)
  }
  for(let i=0;i<24;i++){
    const xx=x+(r()-.5)*(w-.058),zz=z+(r()-.5)*(d-.059)
    if(produce==='greens'){
      const col=pick([0x93bf3a,0x488325,0x3a5c11,0x538327])
      const height=y+.109+r()*.027
      const pitch=-.86*r(),yaw=tau*r()
      bit(col,xx,height-.013,zz,.031,.021,.031).rotation.y=yaw
      leaf(c,xx,height,zz,yaw,pitch,.071,.033,col,i%5)
    }else if(produce==='fruit'){
      c.dot(c.mat(pick([0xf38124,0xc0da27,0xfecc2a]),'peel'),xx,y+.107+r()*.045,zz,.041,.037,.036)
    }else{
      box(0xeaca94,xx,y+.13,zz,.078,.084,.029).rotation.set(.13,r(),-.15)
    }
  }
}

function prepArea(c){
  const {w,H,front,mat,r,pick,index,type,box,cyl,dot,rod,sign,steel,darkSteel}=c
  const near=w*.5-.394
  const z=front-.375
  const cold=type>=9
  const boardX=.855
  const board=mat([0xb18f70,0xdaba98,0x987553,0xe1d8ac][index%4],'board')
  const {rounded,bend,bit,surface}=c
  const turn=Math.sin(index*6.58+1.27)*.115
  rounded(board,boardX,H+.019,z+.052,.354,.038,.387,.014).rotation.y=turn
  c.contact(boardX,H,z+.052,.513,.439)
  // Loose produce and flour on cutting boards. Use a small local stream
  // so changing the scattering does not rearrange later stalls.
  let seed=(index+1)*701
  const rnd=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
  if(!cold){
    const spice=type===3||type===4
    const leaves=spice?[0xa71e09,0xdc3214,0xffb44b]:[0x76aa39,0x398031,0xd0d78c]
    for(let i=0;i<27;i++){
      const a=r()*tau,d=r()*.093
      const shade=pick(leaves),yy=H+.043+.01*r()*(1-d*9),yaw=tau*r()
      const x=boardX+.027+d*Math.cos(a),zz=z+.021+Math.sin(a)*d
      if(i%4===0)c.ring(shade,x,yy,zz,.005,.0019,7,3).rotation.set(PI*.5+rnd()*.6,yaw,.34,'YXZ')
      else box(shade,x,yy,zz,.005+.003*rnd(),.005,.004+.011*rnd()).rotation.y=yaw
    }
    if(type===0){
      for(let i=0;i<49;i++){
        const x=.752+rnd()*.092,zz=z+rnd()*.201-.116
        bit(0xf5e8c7,x,H+.039,zz,.002+rnd()*.006,.001,.003)
      }
      for(let i=0;i<3;i++){
        const x=.755+rnd()*.018,zz=z-.083+.082*i
        c.cut(mat(0xffebcf,'food'),x,H+.06,zz,.041,.024,.039).rotation.y=i*1.31
        dot(0xf5e5c7,x,H+.08,zz,.016,.009,.015)
      }
    }else if(spice){
      for(let i=0;i<4;i++){
        const dx=.735+.026*i
        bend(mat(0xc42f16,'glaze'),[[dx,H+.047,z-.084],[dx+.014,H+.049,z-.031],
          [dx-.007,H+.046,z+.054],[dx+.007,H+.05,z+.071]],.009,6)
        rod(0x577324,[dx-.009,H+.045,z-.109],[dx,H+.047,z-.084],.004)
      }
    }else{
      for(let i=0;i<6;i++){
        const x=.719+i*.015
        const zz=z-.097+rnd()*.052
        bend(mat(i%2===0?0x46811a:0x73a336,'glaze'),[[x+.026*rnd(),H+.045,zz],
          [x+.012,H+.047,zz+.073],[x-.009+i*.002,H+.046,zz+.156]],.004+rnd()*.002,5)
        rod(0xdceaab,[x-.009+i*.002,H+.046,zz+.156],[x-.018+i*.002,H+.044,zz+.195],.006)
      }
    }
    const bladeY=H+.043
    rounded(surface('brushed'),boardX,bladeY,z+.176,.143,.006,.067,.002).rotation.y=.153
    rod(steel,[boardX-.074,bladeY,z+.218],[boardX+.071,bladeY,z+.196],.002)
    rod(darkSteel,[boardX+.05,bladeY,z+.194],[boardX+.129,bladeY+.005,z+.18],.007)
    rod(ink,[boardX+.073,bladeY+.005,z+.19],[boardX+.173,bladeY+.009,z+.174],.013,8)
    for(const i of [0,1])dot(steel,boardX+.095+.051*i,H+.061,z+.185-.006*i,.003)
  }else{
    for(let j=0;j<3;j++){
      const zz=z-.071+j*.128
      cyl(surface('brushed'),boardX,H+.102,zz,.061,.123,.044,15)
      cyl(mat([0x381917,0xfb8919,0xad2438][j],'glaze'),boardX,H+.166,zz,.059,.006)
      c.ring(steel,boardX,H+.169,zz,.06,.003)
      rod(steel,[boardX,H+.159,zz],[boardX+.081,H+.221,zz-.036],.004)
    }
  }
  const count=type===0||type===9?2:type===6||type===3?3:4
  for(let j=0;j<4;j++){
    const scale=.86+r()*.32
    if(j>=count)continue
    bottle(c,.716+j*.111+.017*rnd(),H,z-.235+.043*rnd(),[0xb92116,0xf7ab11,0x4d200d,0xa17629][j],j%2===0?0xd8261c:0xeacb35,scale)
  }
  const holder=mat(pick([0xa31310,0x316459,0xe54414]),'plastic')
  const bx=near+.018
  cyl(holder,bx,H+.082,z+.199,.063,.16,.049,12)
  cyl(ink,bx,H+.161,z+.199,.06,.006,.06,12)
  for(let k=0;k<31;k++){
    const a=r()*tau,d=.041*r()
    const dx=Math.sin(a)*d,dz=Math.cos(a)*d
    rod(cold?pick([0xfc4142,0xefead4,0xffb637]):bamboo,[bx+dx,H+.147,z+.199+dz],[bx+dx*1.36,H+.257+.057*r(),z+.199+dz*1.26],cold?.0045:.0033,4)
  }
  bowls(c,bx,H,z-.037,6+Math.floor(9*r()),index%5===1)
  if(w>3.5){
    bowls(c,bx-.202,H,z+.121,6+Math.floor(6*r()))
    bowls(c,bx-.192,H,z-.098,6+Math.floor(6*r()))
  }
  // Menu is propped against the outer steel lip, preserving the sightline
  // to both the cooktop and the glass display from a low camera position.
  const x=w*.5-.558
  const tilt=-.214
  box(darkSteel,x,H+.148,front+.013,.559,.301,.017).rotation.x=tilt
  sign(1,x,H+.148,front+.026,.539,.287,0,index%3===0?2:0,tilt)
  rod(steel,[x,H+.077,front-.134],[x,H+.165,front-.006],.012)
  if(index%4===1 && count===2){
    const m=mat(0x92361b,'plastic')
    cyl(m,.967,H+.045,z-.219,.049,.076,.043,12)
    dot(paper,.967,H+.086,z-.219,.047,.017,.047)
  }
}

function sideEquipment(c){
  const {w,H,front,center,index,type,pick,mat,steel,darkSteel,r,box,ball,dot,rod,bend,cyl,ring,sign,shadow}=c
  const side=index%2===0?-1:1
  const x=side*(w*.5-.283)
  const tank=mat(pick([0x818e92,0x817563,0x629d95,0x858c92]),'coat')
  const z=-.112
  cyl(tank,x,.309,z,.156,.477,.156,14,true)
  ball(tank,x,.551,z,.157,.093,.157)
  cyl(darkSteel,x,.046,z,.142,.088,.152,12,true)
  cyl(darkSteel,x,.647,z,.053,.073,.072,11)
  ring(tank,x,.708,z,.098,.012,14)
  for(const angle of [0,2,4])rod(tank,[x+.109*Math.cos(angle),.605,z+.109*Math.sin(angle)],[x+.098*Math.cos(angle),.708,z+.098*Math.sin(angle)],.012)
  cyl(0xb92719,x,.711,z,.034,.027,.034,8)
  bend(0x362520,[[x,.661,z],[x-side*.16,.701,z-.04],[x-side*.24,.106,z],[x-side*.32,.231,front-.703]],.012,12)
  shadow(x,z,.53,.51,.47)
  const stoolX=-x
  const stool=mat(index%2?0xd91416:0x154dae,'plastic')
  const stacked=index%4===0?3:1
  for(let j=0;j<stacked;j++){
    const h=.397+.056*j
    box(stool,stoolX,h,z,.329,.051,.326)
    box(ink,stoolX,h+.027,z,.086,.002,.028)
    for(let s of [-1,1]){
      for(let a of [-1,1]){
        rod(stool,[stoolX+.132*s,h-.011,z+.132*a],[stoolX+.177*s,h-.397,z+.177*a],.027,5)
      }
      box(stool,stoolX,h-.243,z+.158*s,.328,.037,.017)
      box(stool,stoolX+.158*s,h-.243,z,.017,.037,.318)
    }
  }
  shadow(stoolX,z,.559,.552,.49)
  // Bundles of pink or ivory takeaway bags on a hook.
  if(index%3!==1){
    const bx=side*(w*.5-.159),bz=front-.226
    const bag=mat(pick([0xf2c9b9,0xeeb6b4,0xffe9cf]),'fabric')
    rod(steel,[bx,1.837,bz],[bx,1.927,bz-.089],.011)
    for(let k=0;k<3;k++){
      const xx=bx-side*k*.046
      ball(bag,xx,1.584,bz-.092,.064,.164,.121).rotation.z=r()*.113
      for(let s of [-1,1]){
        bend(bag,[[xx,1.712,bz-.092+s*.065],[bx,1.856,bz-.064],[xx,1.702,bz-.092+s*.044]],.012,5)
      }
    }
  }
  const middle=-front+.171
  const level=center?.859:.828
  const height=1.828+.113*r()
  if(!center){
    box(darkSteel,0,height,middle,w-.209,.043,.274)
    for(let k=0;k<7;k++){
      const hue=pick([0x8a250c,0xb22010,0xb87913,0xdb9052]),scale=.739+r()*.526
      const x=(k-3)*.223+.047*Math.sin(1.63*k+index)
      if((k+index)%4===0){
        const h=.091+.037*scale
        cyl(c.surface('brushed'),x,height+.023+h*.5,middle,.062,h,.062,12)
        cyl(ink,x,height+.03+h,middle,.063,.014,.063,12)
      }else bottle(c,x,height+.023,middle+.042*Math.sin(k*7.3),hue,k%2?0xdda723:0xa21211,scale)
    }
    for(let s of [-1,1]){
      const sx=s*(w*.5-.429)
      if(s===(index%2?1:-1)){
        box(ink,sx,1.388,middle-.129,.607,.695,.039)
        sign(1,sx,1.391,middle-.102,.586,.347,0,2)
        box(darkSteel,sx,1.166,middle-.103,.577,.105,.015)
      }else{
        // Greaseproof order slips and clips on a wall rail opposite the menu.
        box(steel,sx,1.627,middle-.103,.617,.041,.028)
        for(let i=0;i<4;i++){
          const dx=sx+(i-1.5)*.136
          const angle=.115*Math.sin(i*8.11+index)
          const paperColor=[0xf4db9b,0xf6e2d4,0xf5ddaa,0xf4efdf][i]
          box(paperColor,dx,1.527,middle-.087,.116,.192,.003).rotation.z=angle
          box(darkSteel,dx,1.61,middle-.08,.028,.036,.012)
          for(let j=0;j<6;j++){
            box(0x777876,dx,1.575-j*.019,middle-.084,.04+.018*Math.sin(i+j),.002,.001).rotation.z=angle
          }
        }
        sign(2,sx,1.237,middle-.09,.301,.225,0,0,0,.086)
        box(0xb9865b,sx,1.237,middle-.095,.311,.235,.006).rotation.z=.086
        rod(ink,[sx,1.333,middle-.102],[sx,1.615,middle-.101],.004)
      }
    }
  }
  basket(c,w*.5-.431,level,middle,.507,.286,pick([0xc51c15,0x1470a8,0x117144]),type>=9?'fruit':'greens')
  basket(c,-w*.5+.438,level,middle,.481,.286,pick([0x18859c,0xc51c15,0xea7919]),type===0?'greens':'packaging')
  bowls(c,-.696,level,middle,7+Math.floor(9*r()),true)
  bowls(c,.704,level,middle,6+Math.floor(8*r()))
  if(center){
    for(let i=0;i<3;i++){
      const bx=(i-1)*.189
      cyl(steel,bx,level+.096,middle,.079,.193,.073,12,true)
      cyl(ink,bx,level+.197,middle,.074,.008,.074,12)
      for(let j=0;j<5;j++)rod(steel,[bx,level+.179,middle],[bx+.093*r()-.042,level+.329+.106*r(),middle+.048*r()],.006)
    }
  }
}

function tools(c){
  const {w,index,front,box,rod,cyl,ring,dot,steel,darkSteel,mat,fxPoint}=c
  const x=w*.5-.525,z=front-.663
  const y=1.989
  rod(darkSteel,[x-.367,y,z],[x+.382,y,z],.012)
  for(let s of [-1,1])rod(ink,[x+s*.303,y,z],[x+s*.303,2.321,z+.064],.007)
  for(let i=0;i<4;i++){
    const xx=x-.24+.155*i
    ring(steel,xx,y-.02,z,.026,.003,10,4).rotation.x=0
    rod(i%2?steel:ink,[xx,y-.041,z],[xx,y-.201,z],.011)
    rod(steel,[xx,y-.18,z],[xx,y-.315,z],.006)
    if(i===0){
      ring(steel,xx,y-.359,z,.061,.006,13,4).rotation.x=0
      for(let k=0;k<7;k++)rod(darkSteel,[xx-.042+k*.014,y-.403,z],[xx-.042+k*.014,y-.314,z],.002,4)
    }else if(i===1){
      box(steel,xx,y-.347,z,.079,.084,.005)
    }else dot(steel,xx,y-.327,z,.054,.06,.024)
  }
  if(index%3===0)return
  const fx=-w*.5+.247,fy=1.794,fz=-.242
  const fan=mat(0x75979c,'coat')
  box(darkSteel,fx,fy-.206,fz,.224,.048,.183)
  rod(fan,[fx,fy-.193,fz],[fx,fy,fz-.043],.021)
  cyl(fan,fx,fy,fz-.038,.061,.138,.079,11).rotation.x=PI*.5
  for(let k=1;k<5;k++)ring(fan,fx,fy,fz+.071,k*.037,.0036,16,4).rotation.x=0
  ring(fan,fx,fy,fz-.027,.149,.009,19,4).rotation.x=0
  for(let i=0;i<12;i++){
    const a=tau*i/12
    rod(fan,[fx,fy,fz+.077],[fx+Math.cos(a)*.149,fy+Math.sin(a)*.149,fz+.053],.003,4)
    rod(fan,[fx+Math.cos(a)*.149,fy+Math.sin(a)*.149,fz+.053],[fx+Math.cos(a)*.149,fy+Math.sin(a)*.149,fz-.024],.003,4)
  }
  cyl(ink,fx,fy,fz+.079,.035,.019,.035,9).rotation.x=PI*.5
  for(let j=0;j<3;j++)fxPoint('fans',fx,fy,fz+.038,{side:c.side,seed:tau*j/3})
  rod(steel,[fx,fy-.206,fz],[fx-.162,fy-.206,front-.118],.014)
}

export function buildStalls(ctx){
  let seed=0xbef18
  function random(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296
  }
  const kit=createKit(ctx,stallArt(ctx,random),random)
  for(const stall of ctx.stalls){
    const cart=kit.cart(stall)
    stainlessCart(cart)
    coverCart(cart)
    casework(cart)
    cook(cart)
    prepArea(cart)
    sideEquipment(cart)
    tools(cart)
  }
  kit.animate()
}
