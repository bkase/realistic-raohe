import * as T from 'three'
import { asset } from './assets.js'
import { kitchenMaterials } from './kitchen.js'

// The sequence is shared with the cart layout, prices in NT$.
const menus = [
  ['福州世祖胡椒餅','炭火現烤','胡椒餅','招牌胡椒餅',65, '黑胡椒鮮肉',65,'#191310','#ffbc3b','#be2713'],
  ['蚵仔煎','東石鮮蚵','蚵仔煎','蚵仔煎',85,'雞蛋煎',65,'#eee6c9','#c7241a','#163d6d'],
  ['臭豆腐','下港老店','臭豆腐','炸臭豆腐',65,'麻辣臭豆腐',90,'#f6bc18','#201b25','#b00b1a'],
  ['炭烤大魷魚','現點現烤','烤魷魚','炭烤魷魚',150,'鹽烤肉串',45,'#74131b','#fff2ac','#191016'],
  ['烤香腸','純豬肉','香腸','原味香腸',50,'大腸包小腸',80,'#d62c18','#ffed96','#311d12'],
  ['古早味滷肉飯','阿嬤的','滷肉飯','滷肉飯',45,'滷蛋',15,'#f2e2b8','#331912','#891a12'],
  ['紅燒牛肉麵','老張','牛肉麵','紅燒牛肉麵',180,'牛肉湯麵',100,'#841a10','#ffdb84','#232226'],
  ['宜蘭蔥油餅','手工現做','蔥油餅','蔥油餅',45,'加蛋蔥油餅',60,'#f7eabf','#125728','#c13918'],
  ['地瓜球','阿伯','地瓜球','地瓜球小份',40,'地瓜球大份',60,'#f6b421','#5a1a37','#b12413'],
  ['現切水果','台灣鮮果','鮮水果','綜合水果',100,'西瓜汁',60,'#007745','#ffef8d','#a5141a'],
  ['糖葫蘆','傳統手作','糖葫蘆','草莓糖葫蘆',100,'番茄糖葫蘆',60,'#db3c60','#fff1c6','#9a1529'],
  ['珍珠奶茶','手搖茶飲','珍珠奶茶','黑糖珍奶',65,'四季春茶',35,'#02434a','#f6edc3','#aa381f'],
  ['芒果雪花冰','冰品專賣','雪花冰','芒果雪花冰',150,'花生刨冰',80,'#dcefd8','#15569a','#ea6626'],
]
// Secondary storefronts keep a common menu vocabulary but vary the
// painted sign, lettering style and colour of the lightbox.
const shopNames=[
  ['炭烤胡椒餅','老街胡椒餅'],
  ['海味蚵仔煎','阿珠蚵仔煎'],
  ['酥炸臭豆腐','阿婆臭豆腐'],
  ['大魷魚串燒','魷魚大王'],
  ['炭火大香腸','台灣香腸'],
  ['阿松滷肉飯','滷肉飯'],
  ['老店牛肉麵','家傳牛肉麵'],
  ['手作蔥油餅','三星蔥油餅'],
  ['黃金地瓜球','酥脆地瓜球'],
  ['現打果汁','鮮切水果'],
  ['草莓糖葫蘆','冰糖葫蘆'],
  ['手搖珍奶','黑糖珍珠'],
  ['水果刨冰','台灣雪花冰'],
]
const PI = Math.PI

function canvas(w, h) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c.getContext('2d')
}
function texture(c) {
  const map = new T.CanvasTexture(c.canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
function wear(c,r,width,height,num,color) {
  c.fillStyle = color
  for(let i=0;i<num;i++) c.fillRect(r()*width,r()*height,r()*12+1,.4+r()*1.3)
}

function signAtlas(ctx, r) {
  const scale=(ctx.mobile||ctx.compact) ? .5 : 1
  const c=canvas(3072*scale, 256*menus.length*scale)
  c.scale(scale,scale)
  const map = texture(c)
  if(ctx.mobile)map.anisotropy=2
  const unlit = new T.MeshStandardMaterial({ map, roughness:.64 })
  const lit = new T.MeshBasicMaterial({ map, color:new T.Color(1.48,1.48,1.48) })
  const warm = new T.MeshBasicMaterial({ map, color:new T.Color(1.07,.99,.82) })
  function label(text,x,y,w,size,color,brush=false,outline=null){
    c.fillStyle=color
    c.font='bold '+size+'px '+(brush?'Brush':'Market')+',serif'
    if(outline){
      c.lineJoin='round'
      c.strokeStyle=outline
      c.lineWidth=size*.065
      c.strokeText(text,x,y,w)
    }
    c.fillText(text,x,y,w)
  }
  function circle(x,y,r,color){
    c.fillStyle=color
    c.beginPath();c.arc(x,y,r,0,PI*2);c.fill()
  }
  const photos = new Image()
  function renderAtlas() {
    menus.forEach(([title,sub,side,item,price,other,cost,bg,fg,accent],i)=>{
      c.save()
      c.translate(0,256*i)
      c.beginPath();c.rect(0,0,2048,256);c.clip()
      c.textAlign='center'
      c.textBaseline='middle'
      c.fillStyle=bg
      c.fillRect(0,0,2048,256)
      const photo = (x,y,w,h,round=false)=>{
        if(!photos.naturalWidth) return
        const sw=photos.naturalWidth/4,sh=photos.naturalHeight/4
        c.save()
        if(round){
          c.beginPath();c.arc(x+w*.5,y+h*.5,w*.5,0,PI*2);c.clip()
        }
        c.drawImage(photos,sw*(i%4)+5,sh*Math.floor(i/4)+5,sw-10,sh-10,x,y,w,h)
        c.restore()
      }
      if(i%3!==0){
        c.strokeStyle=fg
        c.lineWidth=7
        c.strokeRect(13,12,1126,232)
        c.lineWidth=2
        c.strokeRect(20,19,1112,218)
      }else{
        c.fillStyle=accent
        c.fillRect(0,218,1152,32)
        for(let x=18;x<1152;x+=34) circle(x,234,5,fg)
      }
      const withPhoto = i%3===2 || i===3
      if(withPhoto){
        circle(1006,124,97,fg)
        photo(912,30,188,188,true)
      }
      c.fillStyle=accent
      if(i%2===0){
        c.beginPath();c.roundRect(44,42,101,159,9);c.fill()
        label(sub.slice(0,2),94,sub.length>2?89:124,96,48,'#fff6d3', true)
        label(sub.slice(2),94,153,96,48,'#fff6d3', true)
      }else{
        circle(127,124,91,accent)
        label(sub,127,121,159,69,'#fff8d8',true)
      }
      let x0=i%2===0?160:235,x1=withPhoto?888:1122
      c.shadowColor='rgba(29,8,8,.7)';c.shadowOffsetY=i%4===0?6:2
      label(title,(x0+x1)/2,i%3===0?102:121,x1-x0,i%3===0?169:180,fg, !(i%3===1), i===2?'#fff2ba':i===10?'#8b122a':null)
      c.shadowOffsetY=0
      if(i===0){
        // Round, sixteen-panel red and gold seal of the entrance stall.
        c.fillStyle='#221d17';c.fillRect(0,0,1152,256)
        circle(239,128,105,'#fcd263')
        circle(239,128,101,'#a53119')
        c.strokeStyle='#f9d85c';c.lineWidth=4
        for(let k=0;k<16;k++){
          const t=k*PI/8
          c.beginPath();c.moveTo(239,128);c.lineTo(239+103*Math.cos(t),128+103*Math.sin(t));c.stroke()
        }
        circle(239,128,77,'#f6d151')
        label('福州',239,98,108,54,'#241809')
        label('世祖',239,153,108,54,'#241809')
        label('饒河街  福州世祖',700,33,423,30,'#f8cb58')
        label('胡   椒   餅',700,123,659,153,'#ffdb5b',true)
        label('饒 河 夜 市   炭 火 現 烤',700,223,440,27,'#f3cd62')
        for(const x of [34,1117]){
          c.fillStyle='#d99d27'
          c.fillRect(x-27,0,54,256)
          for(let k=0;k<4;k++)label('手工現烤'[k],x,42+56*k,48,42,'#982308',true)
        }
      }
      const shading=c.createLinearGradient(0,0,0,256)
      shading.addColorStop(0,'rgba(27,10,8,.35)');shading.addColorStop(.2,'rgba(255,255,249,.03)')
      shading.addColorStop(.7,'rgba(240,235,212,.04)');shading.addColorStop(1,'rgba(26,10,7,.35)')
      c.fillStyle=shading;c.fillRect(0,0,1152,256)
      c.fillStyle=accent;c.fillRect(1152,0,484,256)
      c.fillStyle='#fff1cf';c.fillRect(1160,8,468,240)
      photo(1170,18,206,218)
      label(sub,1505,50,204,36,accent,true)
      label(item,1505,113,222,42,'#261613')
      label('$'+price,1505,182,200,59,'#b22116')
      label(other+'  '+cost+'元',1505,226,215,24,'#411c13',true)
      c.fillStyle=i%3===0?'#c49767':i%3===1?'#eac238':'#f6eee1'
      c.fillRect(1636,0,285,256)
      c.save();c.translate(1774,121);c.rotate(-.079)
      label(item,0,-46,260,69,'#1f181e',true)
      label('$'+price,0,48,234,106,'#b3191d',true)
      c.restore()
      c.fillStyle=accent;c.fillRect(1921,0,127,256)
      const step=221/side.length
      for(let k=0;k<side.length;k++)label(side[k],1985,13+step*(k+.5),106,step,'#fff4c6',i%2===0)
      wear(c,r,2048,256,2700,'rgba(37,14,6,.08)')
      wear(c,r,2048,256,1300,'rgba(255,240,219,.08)')
      c.restore()

      c.save()
      c.translate(2048,i*256)
      c.beginPath();c.rect(0,0,1024,256);c.clip()
      c.textAlign='center';c.textBaseline='middle'
      const [first,second]=shopNames[i]
      c.fillStyle=accent
      c.fillRect(0,0,1024,128)
      c.fillStyle='#fed593'
      c.fillRect(0,9,1024,3);c.fillRect(0,117,1024,3)
      label(first,517,62,775,106,'#fff5d8',i%2===0)
      photo(21,16,96,96,true)
      circle(940,63,47,'#fff2d8')
      label('$'+price,940,62,84,41,'#b22310')
      c.fillStyle=i%2===0?'#f9e4aa':'#fffaf1'
      c.fillRect(0,128,1024,128)
      c.fillStyle=accent
      c.fillRect(18,148,158,87)
      label(sub,97,190,148,45,'#fffcf5',true)
      const width=798/second.length
      for(let k=0;k<second.length;k++){
        const x=198+width*(k+.5)
        label(second[k],x,188,width,107,i%2===0?'#962114':'#16333a',i%2===1)
      }
      wear(c,r,1024,256,1800,'rgba(38,32,22,.1)')
      c.restore()
    })
    map.needsUpdate=true
  }
  renderAtlas()
  photos.src=asset('food.webp')
  ctx.models.push(photos.decode().then(renderAtlas).catch(()=>{}))

  const geometries = new Map()
  return (group,type,style,x,y,z,w,h,angle=0,mode=1,tilt=0,roll=0)=>{
    const variant=style===0?group.userData.variant:0
    const key=type*12+variant*4+style
    if(!geometries.has(key)){
      const left=variant?2048:[0,1152,1636,1921][style], right=variant?3072:[1152,1636,1921,2048][style]
      const offset=variant===2?.5:0, span=variant?.5:1
      const g = new T.PlaneGeometry(1,1)
      const uv=g.attributes.uv
      for(let i=0;i<4;i++) uv.setXY(i,
        (left+4+(right-left-8)*uv.getX(i))/3072,
        1-(type+offset+span*(.98-.96*uv.getY(i)))/menus.length)
      g.userData.custom=true
      geometries.set(key,g)
    }
    const mesh = new T.Mesh(geometries.get(key),[unlit,lit,warm][mode])
    mesh.scale.set(w,h,1)
    mesh.position.set(x,y,z)
    mesh.rotation.set(tilt,angle,roll,'YXZ')
    group.add(mesh)
    return mesh
  }
}

// Materials with shared maps to allow instancing across many stalls.
export function stallArt(ctx,r){
  const sign=signAtlas(ctx,r)
  const cards=new Map()
  function card(type) {
    if(cards.has(type))return cards.get(type)
    const g=canvas(640,384),pepper=type===0
    const [,,name,item,price,other,second]=menus[type]
    const stock=g.createLinearGradient(0,0,74,374)
    stock.addColorStop(0,pepper?'#dbd5c9':type%2?'#ffd933':'#faf0d8')
    stock.addColorStop(.14,pepper?'#fffffb':type%2?'#fff771':'#fffef4')
    stock.addColorStop(1,pepper?'#f0efed':type%2?'#ffca3c':'#e7dfc6')
    g.fillStyle=stock;g.fillRect(0,0,640,384)
    g.fillStyle='#201b1a';g.textAlign='center'
    if(pepper){
      g.font='bold 222px Arial,Market';g.fillText('65',431,233,323)
      g.font='bold 119px Arial,Market';g.fillText('$',212,202)
      g.strokeStyle='#bd3729';g.fillStyle='#bd3729';g.lineWidth=6
      // A round bun sketched with the felt-tip price.
      g.beginPath();g.arc(99,102,41,0,2*PI);g.stroke()
      for(let j=0;j<10;j++)g.fillRect(71+(37*j%52),80+(13*j%41),5,4)
      g.beginPath();g.arc(99,249,51,0,2*PI);g.stroke()
      g.font='bold 55px Brush';g.fillText('福州',98,266)
      g.font='bold 37px Market';g.fillText('一個  ／  每日現烤',411,326,342)
    }else{
      g.translate(314,180);g.rotate(type%3===0?.037:-.06)
      g.font='bold 104px Brush';g.fillText(item||name,0,-39,547)
      g.fillStyle='#c81913';g.font='bold 174px Brush';g.fillText('$'+price,0,111,432)
      g.fillStyle='#30272c';g.font='bold 39px Brush';g.fillText(other+'   '+second+'元',0,167,514)
      g.resetTransform()
    }
    const map=texture(g)
    const m=new T.MeshStandardMaterial({map,roughness:.42,emissiveMap:map,emissive:new T.Color(.34,.325,.31)})
    cards.set(type,m)
    return m
  }
  const wrap=canvas(512,1024)
  const wraps=['辣椒醬','芥末醬','醬油膏','香油','草莓醬','芒果醬','黑糖蜜','蜂蜜'].map((name,i)=>{
    const color=['#af2718','#367342','#691312','#b15811','#ba1641','#df6c07','#662716','#a66822'][i]
    wrap.save();wrap.translate(0,i*128)
    wrap.fillStyle=color;wrap.fillRect(0,0,512,128)
    wrap.fillStyle='#fff3c8';wrap.fillRect(0,11,512,106)
    wrap.fillStyle=color;wrap.fillRect(159,35,194,71)
    wrap.textAlign='center';wrap.font='bold 22px Brush'
    wrap.fillText('台 灣 嚴 選',256,31)
    wrap.fillStyle='#fffce6';wrap.font='bold 56px Market'
    wrap.fillText(name,256,91,165)
    wrap.fillStyle='#2b1e1a'
    for(let k=0;k<36;k++)wrap.fillRect(32+k*2.78,40,1+Math.sin(k*3.42),50)
    wrap.fillStyle=color;wrap.font='bold 27px Market'
    wrap.fillText('淨重',416,64);wrap.fillText('500 g',416,94)
    wrap.restore()
    const geo=new T.CylinderGeometry(.0377,.0383,.068,24,1,true)
    const uv=geo.attributes.uv
    for(let k=0;k<uv.count;k++)uv.setY(k,1-(i+.978-.956*uv.getY(k))/8)
    return geo
  })
  const labelStock=new T.MeshStandardMaterial({map:texture(wrap),roughness:.38})
  const n=canvas(512,512)
  n.fillStyle='#edf0f2';n.fillRect(0,0,512,512)
  for(let i=0;i<1900;i++){
    n.fillStyle='rgba(38,27,17,'+(r()*.095)+')'
    n.fillRect(r()*670-220,r()*512,260*r(),.5+r())
  }
  for(let i=0;i<1200;i++){
    n.fillStyle='rgba(73,25,2,'+(.1*r())+')'
    n.beginPath();n.arc(r()*512,r()*512,12*r()**3,0,PI*2);n.fill()
  }
  const grain=texture(n)
  const steel = new T.MeshStandardMaterial({color:0xdde1de,roughness:.31,metalness:.81,map:grain,roughnessMap:grain,bumpMap:grain,bumpScale:.0008})
  const darkSteel=steel.clone();darkSteel.color.set(0x81827f)
  const baked=canvas(256,256)
  baked.fillStyle='#ffeeda';baked.fillRect(0,0,256,256)
  for(let i=0;i<1600;i++){
    baked.fillStyle='rgba(88,26,4,'+(r()*.23)+')'
    baked.beginPath();baked.arc(r()*256,r()*256,1+10*r()**4,0,PI*2);baked.fill()
  }
  const crust=texture(baked)
  // Oil lenses and seasoning share one relief texture across broths and fryers.
  // Use an independent stream so changes to a texture never shuffle the street.
  let seed=937
  const noise=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const soup=canvas(512,512)
  soup.fillStyle='#c48243';soup.fillRect(0,0,512,512)
  for(let i=0;i<4750;i++){
    const x=noise()*512,y=noise()*512,r=.4+noise()**6*19
    soup.beginPath();soup.arc(x,y,r,0,2*PI)
    soup.fillStyle=noise()>.34?'#ffe29929':'#5b180953'
    soup.fill()
    soup.strokeStyle='#62260a5a';soup.lineWidth=.74;soup.stroke()
    if(r>1.9){
      soup.beginPath();soup.arc(x,y,r-.66,1.1*PI,1.44*PI)
      soup.strokeStyle='#ffefaa95';soup.lineWidth=.65;soup.stroke()
    }
  }
  for(let i=0;i<1700;i++){
    soup.fillStyle=noise()<.5?'#fff4b18a':'#280f08ae'
    soup.fillRect(noise()*512,noise()*512,noise()*3,noise()*2)
  }
  const decoction=texture(soup)
  // Lacquered sauce, mottled grill marks and toasted flecks, at two scales.
  const sear=canvas(256,256)
  sear.fillStyle='#ffead5';sear.fillRect(0,0,256,256)
  for(let k=0;k<740;k++){
    const x=noise()*256,y=noise()*256,sz=3+noise()**4*23
    const g=sear.createRadialGradient(x,y,0,x,y,sz)
    g.addColorStop(0,noise()<.36?'#5c1d078c':'#ffecb844')
    g.addColorStop(1,'#74290600')
    sear.fillStyle=g;sear.fillRect(x-sz,y-sz,sz*2,sz*2)
  }
  for(let i=0;i<2500;i++){
    const x=noise()*256,y=noise()*256
    const stripe=Math.abs(Math.sin(x*.085+.73*Math.sin(y*.05)))
    sear.fillStyle=stripe<.3?'#200e06b3':noise()<.64?'#4117084f':'#fff6cb8c'
    sear.beginPath();sear.ellipse(x,y,noise()*2+.25,1+noise()**5*6,.51*noise(),0,2*PI);sear.fill()
  }
  const caramel=texture(sear)
  const rind=canvas(256,256)
  const tone=rind.createLinearGradient(0,0,0,256)
  tone.addColorStop(0,'#f6de77');tone.addColorStop(.32,'#fffee9')
  tone.addColorStop(.68,'#fff2cc');tone.addColorStop(1,'#bba367')
  rind.fillStyle=tone;rind.fillRect(0,0,256,256)
  for(let i=0;i<5500;i++){
    rind.fillStyle=noise()<.55?'#fefaca75':'#3f32093b'
    rind.fillRect(noise()*256,noise()*256,noise()*1.9,noise()*2.4)
  }
  const skin=texture(rind)
  const board=canvas(512,512)
  board.fillStyle='#ffdda3';board.fillRect(0,0,512,512)
  for(let i=0;i<1100;i++){
    board.fillStyle=noise()<.3?'#fff1bf38':'#46190417'
    board.fillRect(noise()*512,noise()*768-256,noise()*3,noise()*365)
  }
  for(let i=0;i<1600;i++){
    const x=noise()*512,y=noise()*512
    board.beginPath();board.moveTo(x,y)
    board.lineTo(x+noise()*169-52,y+noise()*189-103)
    board.strokeStyle=noise()<.47?'#82341e31':'#ffe4b043'
    board.lineWidth=noise()*1.3+.3;board.stroke()
  }
  const butcher=texture(board)
  const contact=canvas(64,64)
  const fade=contact.createRadialGradient(32,32,0,32,32,32)
  fade.addColorStop(0,'#100900e9');fade.addColorStop(.54,'#100900a0');fade.addColorStop(1,'#10090000')
  contact.fillStyle=fade;contact.fillRect(0,0,64,64)
  const shade=new T.MeshBasicMaterial({map:texture(contact),transparent:true,depthWrite:false})
  const wet=canvas(512,512)
  wet.clearRect(0,0,512,512)
  for(let i=0;i<70;i++){
    const x=r()*512
    wet.beginPath();wet.moveTo(x,0)
    wet.quadraticCurveTo(x+30*r()-15,201,x+24*r()-12,512)
    wet.lineWidth=1+5*r()
    wet.strokeStyle='rgba(202,229,235,'+(.025+.105*r())+')';wet.stroke()
  }
  for(let i=0;i<2150;i++){
    const x=r()*512,y=r()*512,size=.35+3.7*r()**4
    wet.fillStyle='#90a4aa66';wet.beginPath();wet.ellipse(x,y,size,1.24*size,0,0,2*PI);wet.fill()
    wet.fillStyle='#fffff7dd';wet.beginPath();wet.arc(x-.23*size,y+.42*size,.42*size,0,2*PI);wet.fill()
  }
  wet.fillStyle='rgba(180,204,213,.087)';wet.fillRect(0,0,512,512)
  const drops=texture(wet)
  ctx.sheetDrops=drops
  const glass = new T.MeshStandardMaterial({map:drops,roughness:.13,metalness:.24,bumpMap:drops,bumpScale:.007,transparent:true,depthWrite:false,side:T.DoubleSide})
  glass.forceSinglePass=true
  glass.userData.refract=true

  const cloth=canvas(512,256)
  for(let i=0;i<8;i++){
    cloth.fillStyle=i%2===0?'#ffffed':'#f0e9d7'
    cloth.fillRect(i*64,0,64,256)
    cloth.fillStyle='#8e816631';cloth.fillRect(i*64,0,1,256)
  }
  wear(cloth,r,512,256,5900,'#2917130f')
  // Water tracks collect at the seams and leave a dirty tide mark on the hem.
  for(let i=0;i<512;i++){
    const b=173+19*Math.sin(.023*i)+6*Math.cos(i*.1)+9*Math.sin(.043*i)
    const wash=cloth.createLinearGradient(0,b,0,256)
    wash.addColorStop(0,'#48342100');wash.addColorStop(.3,'#62513e18');wash.addColorStop(1,'#251b1661')
    cloth.fillStyle=wash;cloth.fillRect(i,b,1,256-b)
    if(i%3===0){cloth.fillStyle='#32221714';cloth.fillRect(i,0,1,256)}
  }
  for(let i=0;i<140;i++){
    cloth.fillStyle='#3f2e1814'
    cloth.fillRect(r()*512,205+r()*48,1+r()*8,r()*45)
  }
  const tarp=texture(cloth)
  const materials=new Map()
  const mat=(color,style='matte')=>{
    if(color?.isMaterial) return color
    const id=style+color
    if(!materials.has(id)){
      const options={
        food:{roughness:.31,map:crust,bumpMap:crust,bumpScale:.0034},
        grilled:{roughness:.235,map:caramel,bumpMap:caramel,bumpScale:.0021},
        peel:{roughness:.28,map:skin,bumpMap:skin,bumpScale:.0018},
        leaf:{roughness:.325,map:skin,bumpMap:skin,bumpScale:.0007,vertexColors:true,side:T.DoubleSide},
        stock:{roughness:.16,map:decoction,bumpMap:decoction,bumpScale:.0029},
        board:{roughness:.59,map:butcher,bumpMap:butcher,bumpScale:.0021},
        glaze:{roughness:.18},
        sugar:{roughness:.105,map:skin,bumpMap:skin,bumpScale:.00034},
        plastic:{roughness:.4},
        fabric:{roughness:.54,map:tarp,bumpMap:tarp,bumpScale:.003,side:T.DoubleSide},
        coat:{roughness:.47,metalness:.32,map:grain},
        matte:{roughness:.86},
      }
      const m=style==='glow'?new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(2.3)}):new T.MeshStandardMaterial({color,...options[style]})
      materials.set(id,m)
    }
    return materials.get(id)
  }
  return {mat,glass,steel,darkSteel,sign,shade,wraps,labelStock,card,...kitchenMaterials(ctx)}
}
