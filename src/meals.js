import * as T from 'three'
import {PI,tau} from './stall-kit.js'
import {leaf,vessel} from './kitchen.js'
import {noodleToppings} from './cooking.js'

const numbers=['06','12','03']
// Print the order pads, place markers, sleeves and packaging on one sheet.
export function tableSettings(k){
  const print=k.canvas(1536,1024,g=>{
    const rect=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)}
    const text=(msg,x,y,size,color,font='Market')=>{
      g.fillStyle=color;g.font='bold '+size+'px '+font;g.fillText(msg,x,y)
    }
    for(let i=0;i<3;i++){
      const x=i*384,ink=i===0?'#822621':'#244768',price=i===0?[65,90,45,20,35,30]:[180,100,45,20,35,30]
      const dishes=i===0?['酥炸臭豆腐','麻辣臭豆腐']:['紅燒牛肉麵','牛肉湯麵']
      rect(x,0,384,590,i%2?'#fbf5c7':'#ffdcda')
      text('饒河街  內用單',x+23,55,43,ink,'Brush')
      text('桌號   '+numbers[i]+'     人數   2',x+24,107,32,ink)
      for(let y=132;y<=496;y+=52)rect(x+16,y,351,2,ink)
      for(let a of [16,209,283,366])rect(x+a,132,2,365,ink)
      for(let [j,name] of ['品　項',...dishes,'滷肉飯','滷蛋','燙青菜','冰紅茶'].entries()){
        const y=170+j*52
        text(name,x+24,y,31,ink);text(j?price[j-1]:'單價',x+217,y,28,ink)
        if(!j)text('數量',x+296,y,28,ink)
        if(j&&j!==2&&j!==5){
          g.save();g.translate(x+316,y-1);g.rotate(.09+.04*j);text('1',0,0,38,'#2443a0','Brush');g.restore()
        }
      }
      text('謝謝惠顧',x+71,563,47,ink,'Brush')
      rect(x,590,384,300,'#fff0ce');rect(x+8,598,368,284,i===1?'#183b4d':'#ae170d')
      g.textAlign='center'
      text('桌　號',x+192,658,46,'#fff1b0')
      text(numbers[i],x+192,848,211,'#fffdef')
      g.textAlign='left'
    }
    rect(0,890,1152,134,'#fef2d4')
    for(let y of [899,910,1001,1012])rect(0,y,1152,3,'#ae2817')
    text('竹 筷',90,983,69,'#af2012')
    text('祝 您 用 餐 愉 快',340,983,64,'#af2012','Brush')
    rect(1152,0,384,1024,'#b92e21')
    for(let y=12;y<1024;y+=27)rect(1152,y,384,7,'#e24925')
    rect(1160,49,368,299,'#ffefca')
    text('古 早 味',1214,130,60,'#355538','Brush')
    text('茶 飲',1182,295,135,'#a81710')
    rect(1152,400,384,624,'#216969')
    for(let j=0;j<10;j++){
      g.strokeStyle='#51a5a1';g.lineWidth=6
      g.beginPath();g.arc(1380,600,56+34*j,0,tau);g.stroke()
    }
    rect(1167,484,354,388,'#ffefba')
    for(let [i,a] of ['餐','巾','紙'].entries())text(a,1275,598+i*119,121,'#194d52','Brush')
  },0)
  print.roughness=.62
  function label(x,y,w,h){
    const geo=new T.PlaneGeometry(1,1),uv=geo.attributes.uv
    for(let i=0;i<uv.count;i++)uv.setXY(i,(x+3+(w-6)*uv.getX(i))/1536,1-(y+3+(h-6)*(1-uv.getY(i)))/1024)
    return geo
  }
  return {print,ticket:n=>label(384*n,0,384,588),number:n=>label(n*384,590,384,300),
    sleeve:label(0,890,1152,134),tissue:label(1152,400,384,624),tea:label(1152,0,384,399)}
}

function band(c,x,y,z,lo,hi,h,count=6){
  // Arc length across each flower follows the flare of the porcelain.
  const geo=new T.LatheGeometry([new T.Vector2(lo,0),new T.Vector2(hi,h)],count*12)

  // Duplicate boundary vertices for the seam on each repeat.
  const strip=geo.toNonIndexed(),p=strip.attributes.uv
  for(let i=0;i<p.count;i+=3){
    const cell=Math.floor((p.getX(i)+p.getX(i+1)+p.getX(i+2))*count/3)
    for(let j=i;j<i+3;j++)p.setXY(j,p.getX(j)*count-cell,.335+.328*p.getY(j))
  }
  c.mesh(strip,c.surface('china'),x,y,z)
}
function bowl(c,x,y,z,r,h,china=true){
  const white=c.mat(0xeceadb,'glaze'),blue=c.mat(0x183d72,'glaze')
  const material=china?white:c.surface('brushed')
  c.contact(x,y,z,r*2.44)
  c.contact(x+.025,y,z-.013,r*2.25,r*2.12)
  vessel(c,material,x,y,z,[[r*.43,.0004],[r*.452,.008],[r*.61,.023],[r*.799,h*.433],
    [r*.916,h*.72],[r,h-.005],[r,h],[r-.003,h+.0015],[r-.006,h-.004],[r*.85,h*.67],[r*.45,.025],[.002,.023]],52)
  if(china){
    band(c,x,y+h*.717,z,r*.918,r*.994,h*.239,8)
    vessel(c,blue,x,y,z,[[r*.998,h-.004],[r+.0005,h-.003],[r+.0005,h],[r-.003,h+.0019],[r-.004,h+.0017]],48)
  }
  return y+h
}
function plate(c,x,y,z,r){
  const porcelain=c.mat(0xfdf8eb,'glaze'),blue=c.mat(0x0b417e,'glaze')
  c.contact(x,y,z,r*2.36)
  c.contact(x,y,z,r*2.05)
  vessel(c,porcelain,x,y,z,[[r*.54,0],[r*.56,.006],[r*.76,.013],[r*.87,.021],
    [r,.026],[r,.03],[r*.86,.028],[r*.74,.018],[r*.67,.015],[.00002,.015]],56)
  band(c,x,y+.0305,z,r*.992,r*.857,-.002,12)
  vessel(c,blue,x,y,z,[[r,.029],[r,.031],[r*.986,.031]],56)
  return y+.015
}
function onion(c,x,y,z,rad,n){
  for(let j=0;j<n;j++){
    const a=c.r()*tau,d=Math.sqrt(c.r())*rad
    const tint=c.pick([0xb1cb56,0x437a16,0x72a22b,0x36641b,0xb5d773,0x6aad36])
    const m=c.mat(j%9===3?0xc1270b:tint,'glaze')
    const u=x+d*Math.cos(a),v=z+d*Math.sin(a),h=y+.003*c.r()-.11*d
    if(j%3) c.ring(m,u,h,v,.0024+.00167*c.r(),.0008+.00057*c.r(),9,4).rotation.set(PI*(.23+.3*c.r()),c.r(),c.r()*2,'YXZ')
    else c.dot(m,u,h,v,.0027,.0029,.0052).rotation.set(.3,c.r()*PI,c.r())
  }
}
function egg(c,x,y,z,angle){
  // Slice a tea egg along its long axis. The tan edge protrudes around
  // the custard-coloured cut face and the marbled centre.
  const shell=c.mat(0xaf602c,'sugar'),white=c.mat(0xffe1a4,'glaze')
  const start=c.group.children.length
  c.mesh(new T.SphereGeometry(1,28,11,0,tau,PI/2,PI/2),shell,0,0,0,.021,.019,.031)
  c.mesh(new T.CircleGeometry(1,34),white,0,.0001,0,.0204,.0304).rotation.x=-PI/2
  c.mesh(new T.SphereGeometry(1,24,10),c.mat(0xee940f,'food'),0,.00012,.003,.0146,.0032,.0156)
  c.ball(c.mat(0xe87805,'sugar'),.001,.0023,.002,.011,.002,.012)
  const g=new T.Group()
  g.add(...c.group.children.slice(start))
  g.position.set(x,y,z);g.rotation.set(.26,angle,.237,'YXZ');c.group.add(g)
}
// A moist, uneven mound. Planar coordinates keep the texture density
// constant at the centre instead of pinching it around a sphere's pole.
function mound(c,surface,x,y,z,rx,rz,h,phase=0){
  const g=new T.BufferGeometry()
  const pts=[],coords=[],idx=[]
  for(let i=0;i<=15;i++)for(let j=0;j<48;j++){
    const a=j*tau/48,u=Math.cos(a),v=Math.sin(a)
    const t=i/15,r=t*(.926+t*(.051*Math.sin(7*a+phase)+.026*Math.sin(11*a)))
    const ideal=h*(1-t*t*.92)
    pts.push(rx*r*u,ideal+.0021*(Math.sin(9*r*u+phase)*Math.cos(11*r*v)+c.r()-.5),rz*r*v)
    coords.push(.5+.49*r*u,.5-.49*r*v)
    if(i){
      const p=i*48+j,q=i*48+(j+1)%48
      idx.push(p-48,q,p,p-48,q-48,q)
    }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(coords,2))
  g.deleteAttribute('normal');g.setIndex(idx);g.computeVertexNormals()
  c.mesh(g,surface,x,y,z)
}
function porkRice(c,x,y,z){
  const h=bowl(c,x,y,z,.088,.081)
  const {surface,mat,cut,r,dot}=c
  const grains=surface('rice'),pork=surface('mince')
  c.cyl(grains,x,h-.018,z,.08,.018,.066,32)
  mound(c,grains,x,h-.012,z,.087,.087,.025)
  // Loose grains around the edge of the gravy.
  for(let i=0;i<286;i++){
    const a=r()*tau,d=.039+.04*r()
    const b=h+.013-.022*(d/.081)**2
    dot(mat(i%4?0xffedd0:0xfff9e0,'glaze'),x+d*Math.cos(a),b,z+d*Math.sin(a),.00175,.00155,.0034).rotation.set(.37*r(),a*6,.48*r())
  }
  mound(c,pork,x-.01,h-.0008,z,.072,.069,.025,.73)
  for(let i=0;i<100;i++){
    const a=r()*tau,d=Math.sqrt(r())*.064
    const m=i%3?pork:c.pick([surface('beef'),mat(0xae5322,'sugar'),mat(0xe5a351,'grilled')])
    cut(m,x-.01+Math.cos(a)*d,h+.024-5.6*d*d,z+Math.sin(a)*d,
      .003+.005*r(),.003+.004*r(),.004+.007*r()).rotation.set(.63*r(),r()*PI,r()*.51)
  }
  egg(c,x+.041,h+.023,z+.024,.38)
  pickles(c,x+.026,h+.009,z-.041,.46)
  onion(c,x-.018,h+.031,z-.004,.022,21)
  c.heat(x,h+.023,z,.06,.065)
}
function pickles(c,x,y,z,k){
  const {surface,r}=c
  const m=surface('pickle')
  mound(c,m,x,y,z,.047*k,.044*k,.028*k)
  // Give the curled cabbage some thickness so the back of a wet fold
  // stays translucent-looking in grazing light.
  const ribbons=Array.from({length:7},(_,n)=>{
    const g=new T.SphereGeometry(1,12,8)
    const {position:p}=g.attributes
    for(let j=0;j<p.count;j++){
      const a=p.getX(j),b=p.getY(j),d=p.getZ(j)
      p.setXYZ(j,a+.145*Math.sin(d*6+n),b*.121+.38*d*d+.119*Math.sin(n+a*3+d*5)+a*.07,d)
    }
    g.computeVertexNormals()
    return g
  })
  for(let i=0;i<36;i++){
    const a=tau*r(),d=.037*Math.sqrt(r()),spin=r()*tau
    const w=.008+.008*r(),len=.015+.01*r()
    const sheet=c.mesh(ribbons[i%7],i%5?m:c.mat(0xffe7b3,'glaze'),
      x+Math.sin(a)*d*k,y+(.026-.55*d+.008*r())*k,z+Math.cos(a)*d*k,w*k,len*k,len*k)
    sheet.rotation.set(.5*r()-.25,spin,.92*r()-.46)
  }
  for(let i=0;i<14;i++){
    const a=tau*r(),d=.043*Math.sqrt(r()),u=x+k*d*Math.cos(a),v=z+k*d*Math.sin(a)
    const b=y+k*(.036-.37*d)
    c.bend(c.mat(i%4?0xef771c:0xc52905,'glaze'),[[u-.011*k,b-.004*k,v],[u,b,v+.005*k],[u+.015*k,b+.002*k,v-.001*k]],.00156*k,6,4)
  }
}
function skin(c,x,y,z,sx,sy,sz,yaw,pale=false){
  // Crust on one continuous volume, broken and indented at the centre.
  const g=new T.BoxGeometry(2,2,2,14,11,14)
  const {position:p,uv}=g.attributes
  const m=c.r()*tau
  const inset=v=>v-T.MathUtils.clamp(v,-.659,.659)
  for(let i=0;i<p.count;i++){
    const a=p.getX(i),b=p.getY(i),d=p.getZ(i)
    const da=inset(a),db=inset(b),dd=inset(d)
    const fillet=.341/Math.hypot(da,db,dd)-1
    const chip=.052*Math.sin(16*a+9*d+m)*Math.cos(19*b+2*d)+.041*Math.sin(16*d+b*7+m)
    const u=(a+da*fillet)*(1+chip+.022*b),v=(d+dd*fillet)*(1+chip-.072*a)
    const well=b>.95?.27*Math.exp(-2.8*(u*u+v*v)):0
    p.setXYZ(i,u,b+db*fillet+chip+.076*a-well,v)
    uv.setXY(i,.5+(uv.getX(i)-.5)*.91+.032*Math.cos(m),.5+(uv.getY(i)-.5)*.92+.035*Math.sin(m))
  }
  g.computeVertexNormals()
  const mtl=pale?c.surface('rice',0xffe6ae):c.surface(c.r()>.63?'fried':'tofu',0xffeabe)
  c.mesh(g,mtl,x,y,z,sx,sy,sz).rotation.set(.18*c.r()-.09,yaw,.25*c.r()-.145)
}
function crispTofu(c,x,y,z){
  const {mat,surface,dot,r}=c
  const h=plate(c,x,y,z,.138)
  c.mesh(new T.CircleGeometry(.1,44),surface('broth',0xab713d),x,h+.0012,z).rotation.x=-PI/2
  const pieces=[[-.051,.041,.43,0],[.006,.061,-.08,0],[.061,.021,-.36,0],
    [.058,-.04,.17,0],[-.001,-.003,.16,.007],[.005,.037,.55,.039]]
  for(const [i,[u,v,a,lift]] of pieces.entries()){
    const px=x+u,pz=z+v,py=h+.021+lift
    skin(c,px,py,pz,.028+r()*.007,.019+r()*.006,.026+r()*.006,a)
    c.ball(surface('chili'),px+.001,py+.018,pz,.011+r()*.009,.005,.01+r()*.008).rotation.y=r()*PI
    for(let j=0;j<18;j++){
      const t=j*2.41,d=.016*Math.sqrt(r())
      dot(mat(j%4?0xe9ba6c:0xd9440b,'glaze'),px+Math.cos(t)*d,py+.021+r()*.003,pz+d*Math.sin(t),.003,.0022,.0024)
    }
    if(i%3!==1)onion(c,px,py+.025,pz,.016,6+i)
  }
  pickles(c,x-.038,h+.004,z-.046,1.08)
  c.heat(x,h+.048,z,.07,.098)
}
// Twist a slightly flattened section about each noodle's tangent. Dip
// both ends in stock, and deepen the colour of the partially submerged part.
function handPulled(c,level){
  return (material,points,radius)=>{
    const spline=new T.CatmullRomCurve3(points.map(([x,y,z],i)=>{
      const t=i/(points.length-1)
      return new T.Vector3(x,Math.min(y,level-.011+.036*Math.sin(t*PI)),z)
    }))
    const steps=points.length*4,phase=c.r()*tau
    const geom=new T.TubeGeometry(spline,steps,radius,6,false)
    const p=geom.attributes.position,tones=[],axis=new T.Vector3(),v=new T.Vector3()
    for(let i=0;i<=steps;i++){
      const t=i/steps,center=spline.getPointAt(t),twist=.56*Math.cos(t*11+phase)
      axis.copy(geom.normals[i]).applyAxisAngle(geom.tangents[i],twist)
      for(let k=0;k<=6;k++){
        const j=i*7+k
        v.fromBufferAttribute(p,j).sub(center)
        v.addScaledVector(axis,-.54*v.dot(axis)).multiplyScalar(1+.1*Math.sin(t*18+phase)).add(center)
        p.setXYZ(j,v.x,v.y,v.z)
        const f=T.MathUtils.smoothstep(v.y-level,-.001,.009)
        tones.push(.67+.33*f,.42+.58*f,.29+.71*f)
      }
    }
    geom.computeVertexNormals()
    geom.setAttribute('color',new T.Float32BufferAttribute(tones,3))
    const dough=material.clone()
    dough.vertexColors=true
    c.mesh(geom,dough,0,0,0)
  }
}
function soup(c,x,y,z,spicy=false){
  const r=spicy?.112:.137,h=bowl(c,x,y,z,r,spicy?.098:.12,!spicy)
  const level=h-.012,rad=r*.925
  c.cyl(c.surface('broth'),x,level-.004,z,rad,.008,rad*.975,52)
  if(spicy){
    skin(c,x,level-.005,z,.066,.04,.058,-.38,true)
    pickles(c,x+.004,level+.026,z+.001,.81)
    onion(c,x+.009,level+.055,z+.002,.034,42)
    for(let i=0;i<21;i++){
      const a=tau*c.r()
      onion(c,x+.081*Math.cos(a),level+.001,z+.084*Math.sin(a),.006,2)
    }
  }else{
    c.ball(c.surface('ribbon'),x-.018,level-.005,z+.035,.083,.011,.066)
    noodleToppings(c,x,h-.007,z,c.r,handPulled(c,level))
    egg(c,x-.081,h+.009,z+.026,-.57)
  }
  for(let i=0;i<61;i++){
    const a=c.r()*tau,d=rad*(.25+.73*Math.sqrt(c.r()))
    const dx=x+d*Math.sin(a),dz=z+d*Math.cos(a),size=.0007+.0054*c.r()**3
    c.dot(c.mat(i%4?0xbe5310:0xe88c2e,'glaze'),dx,level+.0006,dz,size,.00069,size)
  }
  // A glazed soup spoon leans against the rim.
  const china=c.mat(0xf3e8d6,'glaze')
  c.ball(china,x+.032,level+.001,z-r*.564,.019,.007,.035).rotation.y=-.62
  c.bend(china,[[x+.039,level,z-r*.69],[x+.065,h+.003,z-r*.85],[x+.099,h+.047,z-r*1.13],
    [x+.105,h+.051,z-r*1.16]],.008,14,8)
  c.heat(x,h+.028,z,r*.6,.23)
}

function drink(c,L,x,y,z,milk){
  const {mat,rod,mesh,dot,ball,r}=c
  const cup=mat(0xe5e1ce,'glaze')
  const body=milk?mat(0xd3985a,'glaze'):mat(0x792b0f,'glaze')
  c.contact(x,y,z,.154)
  c.contact(x+.016,y,z,.149,.124)
  vessel(c,body,x,y,z,[[.029,.0001],[.032,.005],[.033,.022],[.044,.126],[.046,.158],[.045,.163],[.001,.163]],36)
  for(let j=0;j<32;j++){
    const a=j*2.4,radius=.028+r()*.003
    ball(mat(0x261416,'glaze'),x+Math.cos(a)*radius,y+.008+r()*.022,z+Math.sin(a)*radius,.0053)
  }
  for(let i=0;i<7;i++){
    const a=i*tau/7
    c.rounded(mat(milk?0xf3d5a6:0xbd7036,'glaze'),x+.024*Math.cos(a),y+.164,z+.023*Math.sin(a),.019,.014,.02,.004).rotation.set(.2,a,.24)
  }
  const plastic=new T.MeshStandardMaterial({color:0xfffaf3,metalness:.44,roughness:.18,transparent:true,opacity:.205,depthWrite:false})
  vessel(c,plastic,x,y,z,[[.032,.003],[.047,.164],[.05,.17],[.05,.182],[.04,.187],[.002,.187]],36)
  vessel(c,cup,x,y,z,[[.049,.169],[.051,.172],[.051,.175],[.047,.177]],36)
  const decal=L.tea,uv=decal.attributes.uv
  const sleeve=new T.CylinderGeometry(.043,.0375,.058,48,1,true).toNonIndexed()
  const tex=sleeve.attributes.uv
  for(let i=0;i<tex.count;i+=3){
    const cell=Math.floor((tex.getX(i)+tex.getX(i+1)+tex.getX(i+2))*4/3)
    for(let j=i;j<i+3;j++){
      tex.setXY(j,T.MathUtils.lerp(uv.getX(0),uv.getX(1),tex.getX(j)*4-cell),
        T.MathUtils.lerp(uv.getY(2),uv.getY(0),tex.getY(j)))
    }
  }
  mesh(sleeve,L.print,x,y+.083,z)
  for(let i=0;i<52;i++){
    const h=.037+.126*r(),radius=.032+.095*h,a=r()*tau
    const b=.00061+.00086*r()
    dot(cup,x+Math.sin(a)*radius,y+h,z+Math.cos(a)*radius,b,.0008+r()*.002,b)
  }
  rod(mat(milk?0x711214:0x128b87,'glaze'),[x,y+.148,z],[x+.025,y+.256,z+.027],.006,9)
  dot(0x54131a,x+.025,y+.256,z+.027,.004,.001,.004)
}

function housekeeping(c,L,H){
  const {rounded,steel,mat,r,mesh,rod,index,contact}=c
  const x=.498,z=-.025
  // Wire caddy, two sauce bottles with printed wraps, a stainless
  // chopstick pot, and an opened jar of chili paste with a teaspoon.
  contact(x,H,z,.282,.434)
  contact(x,H,z+.061,.231,.357)
  contact(x,H,z-.062,.231,.357)
  rounded(c.surface('brushed'),x,H+.011,z,.183,.02,.327,.007)
  for(const i of [-1,1]){
    for(const j of [-1,1])rod(steel,[x+.088*i,H+.014,z+.159*j],[x+.088*i,H+.079,z+.159*j],.0023)
    for(const h of [.042,.078]){
      rod(steel,[x-.088,H+h,z+.159*i],[x+.088,H+h,z+.159*i],.002)
      rod(steel,[x+.088*i,H+h,z-.159],[x+.088*i,H+h,z+.159],.002)
    }
    const u=x+i*.043,v=z-.108
    const cap=mat(i>0?0xe52112:0xc31909,'plastic'),sauce=mat(i>0?0xb42e0d:0x331711,'glaze')
    vessel(c,sauce,u,H+.02,v,[[.033,0],[.037,.008],[.037,.127],[.033,.147],[.02,.159],[.02,.173]],24)
    vessel(c,cap,u,H+.02,v,[[.022,.161],[.022,.182],[.009,.183],[.004,.209],[.003,.21]],20)
    mesh(c.wraps[i>0?0:2],c.labelStock,u,H+.086,v).rotation.y=index===1?-.21:.86
  }
  const u=x+.025,v=z+.072
  vessel(c,steel,u,H+.02,v,[[.047,0],[.052,.133],[.056,.136],[.056,.14],[.046,.14],[.044,.024]],30)
  for(let i=0;i<42;i++){
    const a=i*2.4,d=.038*Math.sqrt(i/42),dx=Math.sin(a)*d,dz=Math.cos(a)*d
    rod(mat(i%3?0xd7a66a:0xa87748,'plastic'),[u+dx*.66,H+.072,v+dz*.66],
      [u+dx*1.36,H+.231+r()*.032,v+dz*1.36],.0032,6)
  }
  const a=x-.051,b=z+.049
  vessel(c,mat(0x7c210f,'glaze'),a,H+.02,b,[[.026,0],[.032,.009],[.031,.074],[.034,.075],[.034,.081],[.029,.082],[.029,.06]],22)
  mesh(new T.CircleGeometry(.031,28),c.surface('chili'),a,H+.096,b).rotation.x=-PI/2
  rod(steel,[a,H+.085,b],[a-.043,H+.17,b+.049],.0035,6)
  // Pleated tissue emerging from the slot of the enamel dispenser.
  const dx=.311
  contact(dx,H,-.003,.216,.326)
  contact(dx,H,-.003,.173,.295)
  rounded(mat(0x21756f,'plastic'),dx,H+.056,0,.122,.112,.217,.014)
  rounded(steel,dx,H+.109,0,.121,.012,.215,.005)
  rounded(mat(0x1f2926,'plastic'),dx,H+.115,0,.024,.003,.144,.001)
  for(const sign of [-1,1])mesh(L.tissue,L.print,dx+.0612*sign,H+.059,0,.094,.087).rotation.y=sign*PI*.5
  const paper=mat(0xf7eee2,'matte').clone()
  paper.emissive.setScalar(.128)
  paper.side=T.DoubleSide
  for(let i=0;i<3;i++){
    const g=new T.PlaneGeometry(1,1,20,6),attr=g.attributes.position
    for(let j=0;j<attr.count;j++){
      const a=g.attributes.uv.getX(j),t=g.attributes.uv.getY(j)
      attr.setXYZ(j,(t*t*.024+.002)*Math.sin(a*15+i*.76)+.014*t,
        .114+t*(.037+.034*Math.sin(PI*a)+.013*Math.cos(a*11+i)),(a-.5)*(.132+.035*t))
    }
    g.computeVertexNormals()
    mesh(g,paper,dx,H,0)
  }
  // A two-part order slip and a matching table number on the rim.
  const left=-.542
  c.box(0xe3d5a2,left-.002,H+.0007,-.112,.112,.0013,.172).rotation.y=.029
  mesh(L.ticket(index),L.print,left,H+.0017,-.112,.112,.172).rotation.set(-PI/2,0,.083-.12*index,'YXZ')
  mesh(L.number(index),L.print,left,H+.0015,.272,.096,.074).rotation.x=-PI/2
  mesh(L.number(index),L.print,-.42,H-.025,.395,.058,.045)
}

function pair(c,L,x,y,z,angle,sleeve=true){
  const start=c.group.children.length
  if(sleeve)c.mesh(L.sleeve,L.print,.029,.0009,0,.195,.0225).rotation.x=-PI/2
  const light=c.mat(0xe5be82,'plastic')
  for(const sign of [-1,1]){
    const a=-.126+(sign>0?.006:0),b=.121
    c.rod(light,[a,.003,sign*.0052],[b,.0035,sign*.0064],.003,7)
    c.rod(c.mat(0xbd3610,'glaze'),[b-.023,.0035,sign*.0064],[b-.017,.0035,sign*.0064],.0033,7)
  }
  const g=new T.Group()
  g.add(...c.group.children.slice(start));g.position.set(x,y,z);g.rotation.y=angle
  c.group.add(g)
}
function saucer(c,x,y,z){
  const base=plate(c,x,y,z,.053)
  c.mesh(new T.CircleGeometry(.038,28),c.surface('chili'),x,base+.002,z).rotation.x=-PI/2
  onion(c,x,base+.004,z,.021,9)
}

// Blanched greens with stems, garlic and dark oyster sauce.
function greens(c,x,y,z){
  const h=plate(c,x,y,z,.134)
  c.mesh(new T.CircleGeometry(.096,42),c.surface('broth',0x8a6142),x,h+.001,z).rotation.x=-PI/2
  for(let i=0;i<27;i++){
    const xx=x+.038*c.r()-.018,yy=h+.005+.021*(i/27),zz=z+.11*c.r()-.055
    const a=4.32+.75*c.r()
    const m=c.mat(i%3===0?0x93c04a:0x649939,'glaze')
    c.bend(m,[[xx+.069,yy-.002,zz],[xx+.027,yy+.009,zz+.006],[xx-.01,yy+.004,zz]],.004,8,5)
    leaf(c,xx,yy,zz,a,.13-.18*i/27,.069+.033*c.r(),.019+.012*c.r(),c.surface('greens',0xa7cc80),i%4)
  }
  mound(c,c.surface('mince'),x,h+.023,z,.036,.061,.014)
  for(let i=0;i<31;i++)c.dot(c.mat(0xe2b06e,'food'),x+.046*c.r()-.023,h+.04-.006*c.r(),z+.089*c.r()-.045,.003,.002,.0029)
}

export function serve(c,H,L){
  housekeeping(c,L,H)
  const first=c.index===0
  const seat=c.index===1?-.028:0
  if(first)crispTofu(c,-.314,H,.157)
  else soup(c,-.291+seat,H,.156)
  porkRice(c,-.047,H,.201)
  pair(c,L,-.282,H,.334,.043,c.index!==1)
  drink(c,L,.134,H,.185,c.index!==1)
  saucer(c,-.115,H,.038)
  if(c.index!==0)saucer(c,.389,H,.244)
  if(c.index!==2){
    if(first)soup(c,-.279,H,-.173,true)
    else {
      greens(c,-.304,H,-.159)
      saucer(c,.112,H,-.099)
    }
    pair(c,L,-.251,H,-.332,3.099,false)
    drink(c,L,-.069,H,-.194,c.index===1)
    saucer(c,.114,H,-.28)
  }else{
    pair(c,L,-.303,H,-.197,-2.74)
    drink(c,L,.023,H,-.228,false)
  }
}
