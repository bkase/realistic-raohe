import * as T from 'three'
import { variation,weather } from './archFinishes.js'

// Neighbourhood businesses, in the register typical of illuminated box signs.
export const shops = [
  ['韓國館','KOREAN BBQ',1],['健和藥局','PHARMACY',2],['永和鐘錶','WATCH & REPAIR',0],
  ['金生珠寶銀樓','JEWELLERY',6],['美夢成真','BEAUTY',7],['手機配件','MOBILE',3],
  ['饒河豆花','SINCE 1987',0],['路邊居酒屋','SAKE',4],['台灣伴手禮','TAIPEI',1],
  ['正宗藥燉排骨','HERBAL SOUP',3],['松山冰果室','FRESH JUICE',5],['幸福鞋店','SHOES',8],
  ['足體養生館','MASSAGE',2],['台灣茶行','TEA HOUSE',4],['金龍大旅社','HOTEL',9],
  ['花枝羹','LOCAL FOOD',1],['阿婆麵線','HANDMADE',0],['韓式拍貼機','PHOTO',7],
  ['美髮造型','HAIR SALON',8],['廣東粥','CONGEE',1],['傳統推拿','MASSAGE',3],
  ['明德眼鏡','OPTICAL',5],['寶島牛肉麵','BEEF NOODLE',0],['台北皮鞋','LEATHER',4],
  ['杏仁茶','ALMOND TEA',3],['彩虹冰屋','ICE DESSERT',6],['松山診所','CLINIC',5],
  ['老街茶坊','TEA',2],['饒河百貨','DEPARTMENT',9],['深夜食堂','SINCE 1996',1],
  ['冷飲專賣店','COLD DRINKS',7],['明新香舖','INCENSE',0],
]

// Atlas frames have gutters so the tube-light shading does not bleed across signs.
const plates = [
  ['#ae1313','#fff09a','#ffe076',0xff3920],
  ['#fff8d9','#c02115','#14317b',0xffc18a],
  ['#02563e','#fffdd3','#ffdc65',0x44ecac],
  ['#ffe031','#141427','#be2b11',0xffb636],
  ['#fffcf2','#170f0d','#ad1910',0xffdbcb],
  ['#1457a3','#f6ffff','#95fff1',0x6ebeff],
  ['#25164c','#ffd534','#e89614',0xac73ff],
  ['#ba1850','#ffebdc','#ffeb86',0xff4c76],
  ['#161614','#ffeec8','#e09d58',0xffb956],
  ['#6e0b12','#f65423','#ffe85d',0xff3816],
]

function crest(c,index,cx,cy,r,ink) {
  c.save();c.translate(cx,cy);c.scale(r/40,r/40)
  c.strokeStyle=ink;c.fillStyle=ink;c.lineWidth=5
  const ring=(x,y,r,col)=>{
    c.beginPath();c.arc(x,y,r,0,Math.PI*2)
    if(col){c.fillStyle=col;c.fill()}else c.stroke()
  }
  if(index===1||index===26){
    c.fillRect(-12,-37,24,74);c.fillRect(-37,-12,74,24)
  }else if(index===5) {
    c.lineWidth=7;c.strokeRect(-23,-32,46,64);c.fillRect(-9,-25,18,4)
    ring(0,21,3.6,ink)
  }else if(index===2){
    ring(0,0,33);c.beginPath();c.moveTo(-2,-24);c.lineTo(0,0);c.lineTo(16,9);c.stroke()
    c.fillRect(-15,-39,30,6);c.fillRect(-15,33,30,6)
  }else if(index===13||index===27||index===24){
    c.lineWidth=3;ring(0,0,37)
    for(const s of [-1,1]){
      c.beginPath();c.moveTo(0,18);c.bezierCurveTo(-3*s,-8,13*s,-17,24*s,-24)
      c.bezierCurveTo(23*s,12,0,17,0,18);c.fill()
    }
    c.fillRect(-2,-6,4,31)
  }else if(index===25||index===10){
    for(const [i,col] of ['#fe8c5f','#ffcf56','#539e94'].entries()){
      c.strokeStyle=col;c.beginPath();c.arc(0,3,34-i*8,Math.PI,2*Math.PI);c.stroke()
    }
    c.beginPath();c.arc(0,7,32,0,Math.PI);c.fill()
  }else if([0,7,9,15,16,19,22,29].includes(index)){
    c.beginPath();c.arc(0,3,34,0,Math.PI);c.fill()
    for(let x=-14;x<=15;x+=14){
      c.beginPath();c.moveTo(x,-3);c.bezierCurveTo(x+13,-18,x-12,-25,x,-36);c.stroke()
    }
  }else{
    c.rotate(Math.PI*.25);c.strokeRect(-20,-20,40,40)
    c.fillRect(-11,-11,22,22)
  }
  c.restore()
}

function plate(k,c,w,h,index,vertical) {
  const [text,sub,id]=shops[index]
  const [bg,fg,accent]=plates[id]
  c.save()
  c.beginPath();c.rect(0,0,w,h);c.clip()
  c.fillStyle=bg;c.fillRect(0,0,w,h)
  c.strokeStyle=fg;c.lineWidth=3
  if(index%3!==2)c.strokeRect(9,9,w-18,h-18)
  if(index%4===0){c.lineWidth=2;c.strokeRect(17,17,w-34,h-34)}
  c.textAlign='center';c.textBaseline='middle'
  const style=index%3===1?'Market, sans-serif':'Brush, Market, serif'
  if(vertical) {
    const interval=(h-194)/text.length
    const fs=Math.min(w*.795,interval*.948)
    const stamped=index%3===0
    c.font='bold '+fs+'px '+style
    for(let i=0;i<text.length;i++) {
      const y=91+(i+.5)*interval
      const tint=index===5?(i<2?'#1265bd':'#dc2b1b'):fg
      if(stamped){
        c.strokeStyle='#09080a96'
        c.lineWidth=10;c.strokeText(text[i],w*.5+1,y+4)
      }
      if(id===9){
        c.shadowColor='#fb2d15';c.shadowBlur=19
        c.lineWidth=7;c.strokeStyle=accent
        c.strokeText(text[i],w*.5,y)
        c.shadowBlur=0
      }
      c.fillStyle=tint
      c.strokeStyle=tint;c.lineWidth=4;c.strokeText(text[i],w*.5,y)
      c.fillText(text[i],w*.5,y)
    }
    const phrase={0:'韓 式 料 理',2:'專 業 維 修',5:'保 護 貼',8:'台 北 松 山',13:'高 山 茶',25:'新 鮮 現 做'}
    c.fillStyle=accent;c.font='bold 26px Market, sans-serif'
    if(index%4===0){
      c.fillRect(17,h-90,w-34,64);c.fillStyle=bg
    }
    c.fillText(phrase[index]||sub,w*.5,h-60,w*.78)
    crest(c,index,w*.5,51,31,index===13?'#366552':fg)
    if(index===1||index===2) {
      for(let j=1;j<text.length;j++){
        c.fillStyle='#23171761';c.fillRect(0,89+j*interval,w,7)
        c.fillStyle='#ffeed753';c.fillRect(0,89+j*interval,w,2)
      }
    }
  } else {
    const emblem=index%4===1||index%4===2||index===0
    const phrase=index===5?'專業貼膜':text
    const center=emblem?w*.573:w*.5
    const span=emblem?w*.757:w*.885
    if(index%3===0) {
      c.fillStyle=accent;c.fillRect(16,h-45,w-32,29)
    }
    if(emblem)crest(c,index,76,84,52,index===13?'#34593d':fg)
    c.font='bold 115px '+style
    c.fillStyle=fg
    c.strokeStyle=fg;c.lineWidth=3;c.strokeText(phrase,center,h*.431,span)
    c.fillText(phrase,center,h*.431,span)
    c.fillStyle=index%3===0?bg:accent
    c.font='bold 23px Market, sans-serif'
    const note={13:'阿里山高山茶　•　東方美人',22:'紅 燒　　清 燉　　牛 肉 湯',5:'手 機 維 修　 • 　配 件'}
    c.fillText(note[index]||[...sub].join(' '),center,h-29,span)
  }
  // Internal fluorescent tubes age at different rates. A darker end, panel
  // seams and washer shadows remain visible through the acrylic diffuser.
  const falloff=c.createLinearGradient(0,0,vertical?0:w,vertical?h:0)
  const edge=index%3===0?'#37190958':'#1b17282d'
  for(const [stop,tint] of [[0,edge],[.14,'#fee9c905'],[.362,'#60381c22'],[.72,'#ffebce0d'],[1,edge]])falloff.addColorStop(stop,tint)
  c.fillStyle=falloff;c.fillRect(0,0,w,h)
  for(const s of [13,w-13]) for(let i=0;i<=3;i++){
    const y=14+i*(h-28)/3
    c.fillStyle='#453a35a9';c.beginPath();c.arc(s,y,3.8,0,Math.PI*2);c.fill()
    c.fillStyle='#fff5e6';c.fillRect(s-1,y-2,2,2)
  }
  const shade=c.createLinearGradient(0,0,vertical?w:0,vertical?0:h)
  for(const [stop,color] of [[0,'#180e14a1'],[.11,'#451d060f'],[.31,'#ffffdf22'],[.53,'#302c460d'],[.72,'#ffecbd23'],[.95,'#260b1233'],[1,'#19090fb5']])shade.addColorStop(stop,color)
  c.fillStyle=shade
  c.fillRect(0,0,w,h)
  for(let i=0;i<115;i++) {
    c.fillStyle=k.random()>.7?'#87765942':'#1f150a23'
    c.fillRect(k.random(0,w),k.random(0,h),k.random(.5,1.9),k.random(.5,18))
  }
  for(let i=0;i<43;i++){
    c.fillStyle='#48261409'
    c.fillRect(k.random(0,w),0,k.random(.5,9),h*k.random(.05,.86))
  }
  if(id===9) {
    c.fillStyle='#1c0a065e'
    for(let i=0;i<w;i+=6)c.fillRect(i,0,2,h)
    for(let i=0;i<h;i+=6)c.fillRect(0,i,w,2)
  }
  c.restore()
}

export function lightBoxes(k) {
  function atlas(vertical) {
    const w=vertical?216:696, h=vertical?864:192, cols=vertical?8:4,rows=shops.length/cols
    const material=k.canvas(cols*w,rows*h,c=>{
      shops.forEach((_,i)=>{
        c.save(); c.translate(i%cols*w,Math.floor(i/cols)*h)
        plate(k,c,w,h,i,vertical)
        c.restore()
      })
      weather(c,cols*w,rows*h,variation(1257),.28)
    })
    material.map.anisotropy=k.ctx.mobile?2:8
    const geos=shops.map((_,i)=>{
      const g=new T.PlaneGeometry(), uv=g.attributes.uv
      for(let j=0;j<uv.count;j++) {
        const u=(uv.getX(j)*(1-4/w)+2/w+i%cols)/cols
        const v=1-((1-uv.getY(j))*(1-4/h)+2/h+Math.floor(i/cols))/rows
        uv.setXY(j,u,v)
      }
      return g
    })
    const grades=[.45,.73,1.26,1.85,2.52].map(m=>{
      const clone=material.clone()
      clone.color.setScalar(m)
      return clone
    })
    return function sign(p,index,x,y,z,width,height,brightness,angle=0) {
      const mesh=k.draw(p,geos[index],grades[brightness],x,y,z,width,height,1)
      mesh.rotation.y=angle
    }
  }
  return {vertical:atlas(true), horizontal:atlas(false), tint:i=>plates[shops[i][2]][3]}
}

export function streetMaterials(k) {
  const {canvas,random}=k
  const tiles=[0,1,2].map(t=>{
    const material=canvas(512,1024,(c,w,h)=>{
      c.fillStyle='#767874';c.fillRect(0,0,w,h)
      const col=t===0?13:t===1?8:25
      const row=t===0?9:t===1?16:13
      for(let i=0;i<w;i+=col) for(let j=0;j<h;j+=row){
        const value=random(.73,.88)
        c.fillStyle='hsl(32 10% '+(value*100)+'%)'
        c.fillRect(i,j,col-.71,row-.87)
        c.fillStyle='#fffee242'
        c.fillRect(i,j,col-.5,1)
        if(random()<.012) {
          c.fillStyle='#533c2bb2'
          c.fillRect(i+1,j+1,random(1,col-1),random(1,row-1))
        }
      }
      // Rain drains into vertical rust streaks below ledges and window mounts.
      for(let i=0;i<352;i++) {
        const x=random(0,w),y=random(-100,h),len=random(15,221)
        const a=c.createLinearGradient(x,y,x,y+len)
        a.addColorStop(0,i%5===0?'#7a411771':'#23252839');a.addColorStop(1,'#58432200')
        c.fillStyle=a;c.fillRect(x,y,random(.5,12),len)
      }
      for(let i=0;i<15;i++) {
        let x=random(0,w),y=random(0,h)
        c.beginPath();c.moveTo(x,y)
        for(let j=0;j<17;j++){x+=random(-6,6);y+=random(.5,7);c.lineTo(x,y)}
        c.lineWidth=random(.35,1.6);c.strokeStyle='#3b342e8a';c.stroke()
      }
      const image=c.getImageData(0,0,w,h)
      for(let j=0;j<image.data.length;j+=4) {
        const amt=random(-13,12)
        for(let i=0;i<3;i++)image.data[j+i]+=amt
      }
      c.putImageData(image,0,0)
      weather(c,w,h,variation(352+t),.82)
      const dark=c.createLinearGradient(0,0,0,h)
      dark.addColorStop(0,'#2525268c');dark.addColorStop(.19,'#26262811');dark.addColorStop(.82,'#2f2b251b');dark.addColorStop(1,'#2d2b2a99')
      c.fillStyle=dark;c.fillRect(0,0,w,h)
    },0)
    material.bumpMap=material.map
    material.bumpScale=.029
    material.roughness=.748
    return material
  })
  const condenser=canvas(224,144,(c,w,h)=>{
    c.fillStyle='#dfd7c2';c.fillRect(0,0,w,h)
    c.beginPath();c.arc(73,72,63,0,2*Math.PI);c.fillStyle='#171c1a';c.fill()
    c.translate(73,72)
    for(let i=0;i<4;i++) {
      c.rotate(Math.PI*.5)
      c.beginPath();c.moveTo(0,0);c.bezierCurveTo(6,59,48,55,49,21);c.lineTo(0,0)
      c.fillStyle='#514942';c.fill()
    }
    c.strokeStyle='#ada89e';c.lineWidth=2.15
    for(let r=7;r<=63;r+=6){c.beginPath();c.arc(0,0,r,0,2*Math.PI);c.stroke()}
    for(let j=0;j<8;j++){
      c.rotate(Math.PI*.25); c.fillStyle='#949590';c.fillRect(-1,-64,2,128)
    }
    c.translate(-73,-72)
    c.fillStyle='#756558';c.fillRect(149,0,2,h)
    c.fillStyle='#175180';c.fillRect(159,13,53,12)
    c.fillStyle='#b98145';c.fillRect(159,30,32,5)
    for(let y=62;y<h-13;y+=6){c.fillStyle='#716960';c.fillRect(162,y,40,2)}
    for(let j=0;j<24;j++) {
      c.fillStyle='#80340221';c.fillRect(random(0,w),random(0,h),random(.5,3),random(5,48))
    }
    c.fillStyle='#66391e46';c.fillRect(0,h-7,w,7)
    weather(c,w,h,variation(104),.47)
  },0)
  return {tiles,condenser}
}
