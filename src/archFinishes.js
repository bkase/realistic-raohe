import * as T from 'three'

// Keep individual fabrication defects independent of the lot layout.
export function variation(seed) {
  return (a=0,b=1) => {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return a+(b-a)*seed/4294967296
  }
}

function wash(c,x,y,w,h,paint) {
  c.fillStyle=paint
  c.fillRect(x,y,w,h)
}

function fade(c,x,y,w,h,angle,colors) {
  const g=c.createLinearGradient(x,y,x+(angle?0:w),y+(angle?h:0))
  for(const [t,col] of colors)g.addColorStop(t,col)
  wash(c,x,y,w,h,g)
}

// Multi-scale mineral deposits, darkened edges and localized runs. These are
// authored in surface space so the same patterns can vary gloss and height.
export function weather(c,w,h,r,amount=1) {
  const layer=document.createElement('canvas')
  c.save()
  for(const [nx,ny,a] of [[8,8,.19],[22,18,.11],[77,14,.13],[126,158,.12],[394,372,.12]]){
    layer.width=nx;layer.height=ny
    const g=layer.getContext('2d'),im=g.createImageData(nx,ny)
    for(let i=0;i<im.data.length;i+=4){
      const v=r(0,252)
      im.data[i]=v+7; im.data[i+1]=v+2; im.data[i+2]=v-4; im.data[i+3]=255
    }
    g.putImageData(im,0,0)
    c.globalAlpha=a*amount
    c.globalCompositeOperation='multiply'
    c.drawImage(layer,0,0,w,h)
  }
  c.globalAlpha=.54*amount; c.globalCompositeOperation='source-over'
  for(let j=0;j<w*.3;j++){
    const x=r(0,w),y=r(-h*.15,h*.87),len=r(h*.06,h*.48),size=r(.3,6)
    fade(c,x,y,size,len,1,[[0,'#46241300'],[.18,'#4d2b133e'],[1,'#32190500']])
    if(j%4===0)wash(c,x+size,y+len*.14,1,len*.44,'#ffecbf27')
  }
  c.restore()
}

export function surfaceMaps(k) {
  const r=variation(226144)
  const map=k.canvas(512,512,(c,w,h)=>{
    wash(c,0,0,w,h,'#f8f5f1')
    weather(c,w,h,r,.81)
    for(let j=0;j<1744;j++) {
      const x=r(0,w),y=r(0,h)
      wash(c,x,y,r(.6,2.45),r(.6,2.45),r()>.75?'#776d5552':'#f8eece70')
    }
  },0).map
  const cache=new Map()
  return (color,rough=.56,metal=.28,glow=0x0,power=0)=>{
    const key=[color,rough,metal,glow,power].join('/')
    if(!cache.has(key))cache.set(key,new T.MeshStandardMaterial({
      color,map,roughness:rough,metalness:metal,bumpMap:map,bumpScale:.014,
      roughnessMap:map,emissive:glow,emissiveIntensity:power,emissiveMap:power?map:null
    }))
    return cache.get(key)
  }
}

export function atlasCell(i,cols,rows,inset=.004) {
  const geom=new T.PlaneGeometry()
  const uv=geom.attributes.uv
  for(let j=0;j<uv.count;j++) {
    const u=(uv.getX(j)*(1-inset*2)+inset+i%cols)/cols
    const v=1-((1-uv.getY(j))*(1-inset*2)+inset+Math.floor(i/cols))/rows
    uv.setXY(j,u,v)
  }
  return geom
}

export function apartmentWindows(k) {
  const r=variation(347)
  const map=k.canvas(1536,768,c=>{
    for(let n=0;n<12;n++){
      const w=384,h=256
      c.save()
      c.translate(n%4*w,Math.floor(n/4)*h)
      c.beginPath();c.rect(0,0,w,h);c.clip()
      const dark=n<6
      const lamp=['#ffc97d','#fcdfb6','#f5e6c6','#c7e9e9','#e3f1fd','#ffe8aa'][n%6]
      const g=c.createRadialGradient(w*.53,67,34,w*.51,h*.36,w*.597)
      g.addColorStop(0,dark?'#456880':lamp)
      g.addColorStop(.64,dark?'#253746':'#b7aba0')
      g.addColorStop(1,dark?'#101318':'#5d5153')
      wash(c,0,0,w,h,g)
      // Interior casements, reflected blinds, shelves, and illuminated ceilings.
      wash(c,0,0,w,24,'#423b3699')
      if(n%2===1)wash(c,105,34,172,9,dark?'#7c90a466':'#ffffee')
      if(n%3!==2) {
        const x=r(21,268)
        wash(c,x,74,106,182,'#26232999')
        for(let i=0;i<4;i++){
          const y=103+i*38
          wash(c,x,y,103,6,'#161614a5')
          for(let j=0;j<8;j++) {
            const t=r(6,29)
            wash(c,x+7+j*11,y-t,r(4,10),t,r()>.6?'#2a202194':'#4c392189')
          }
        }
      }
      const curtainLeft=r(23,173),curtainRight=r(239,384)
      if(n%3===0){
        const length=r(91,235)
        for(let y=11;y<length;y+=8){
          wash(c,0,y,w,5,dark?'#070c12a2':'#796b60b2')
          wash(c,0,y,w,1,'#fadaac52')
        }
        for(const dx of [74,304])wash(c,dx,0,1,length,'#383127')
      }else{
        for(let x=0;x<w;x++){
          if(x>curtainLeft&&x<curtainRight)continue
          const t=.44+.16*Math.sin(x*.31)+.08*Math.sin(x*.11)+.07*Math.cos(.52*x)
          c.fillStyle='rgba('+(dark?'18,21,26,':'106,78,72,')+t+')'
          c.fillRect(x,0,1,h)
        }
      }
      for(let j=0;j<6;j++){
        const x=r(-21,w),a=r(8,65),d=r(19,50)
        wash(c,x,h-d,a,d,dark?'#171718c1':'#402b23b3')
      }
      fade(c,0,0,w,h,1,[[0,'#0d121ab8'],[.21,'#1722330b'],[.62,'#15304a10'],[1,'#120f178b']])
      fade(c,0,0,w,h,0,[[0,'#111217a8'],[.13,'#15171900'],[.75,'#19182000'],[1,'#16141aba']])
      for(let j=0;j<580;j++){
        const x=r(0,w),y=r(0,h)
        wash(c,x,y,1,r(1,7),'#b0c8da24')
        wash(c,x,y+1,1,1,'#08182339')
      }
      c.restore()
    }
  }).map
  const material=new T.MeshStandardMaterial({color:0x5a606b,roughness:.21,metalness:.39,map,
    emissiveMap:map,emissive:0xfbead6,emissiveIntensity:.69})
  const panes=Array.from({length:12},(_,n)=>{
    const shade=material.clone()
    shade.emissiveIntensity=n<6?.112:r(.33,.86)
    return [atlasCell(n,4,3),shade]
  })
  return (p,x,y,z,w,h,dim)=>{
    const [geo,mat]=panes[(dim?0:6)+Math.floor(r(0,6))]
    k.draw(p,geo,mat,x,y,z,w,h)
  }
}

function shutterArtwork(k) {
  const r=variation(10352)
  const mat=k.canvas(1536,1536,c=>{
    const size=768
    for(let id=0;id<4;id++) {
      const w=size,h=size
      c.save();c.translate(id%2*w,Math.floor(id/2)*h)
      c.beginPath();c.rect(0,0,w,h);c.clip()
      for(let j=0;j<48;j++){
        const v=j*16
        fade(c,0,v,w,16,1,[[0,'#473f37'],[.09,'#746d65'],[.19,'#bdbbb2'],[.36,'#cfcfc4'],[.5,'#bcbcb4'],[.87,'#a4a49b'],[1,'#494039']])
        wash(c,0,v,w,16,'rgba(44,46,40,'+r(0,.18)+')')
        if(j%3===1)for(const x of [17,w-22]) {
          wash(c,x,v+6,4,4,'#403d37');wash(c,x,v+7,4,1,'#d2cec4')
        }
      }
      if(id===1||id===2){
        c.globalAlpha=id===1?.28:.46
        c.textAlign='center'
        c.fillStyle=id===2?'#293b38':'#682111'
        c.font='bold 144px Brush, Market'
        c.fillText(id===1?'禁止停車':'台灣茶行',w/2,h*.511,w*.77)
        c.font='bold 40px Market'
        c.fillText(id===1?'請勿堆放雜物':'烏龍茶　東方美人　高山茶',w/2,h*.62,w*.69)
        c.globalAlpha=1
      }
      // Damp oxidation spreads from track fasteners and the shutter sill.
      for(let j=0;j<189;j++){
        const x=r()<.43?r(0,w):r()<.5?r(0,57):w-r(0,57)
        const y=r()<.5?r(h*.77,h):Math.floor(r(0,48))*16
        const len=r(7,131)
        fade(c,x,y,r(1,5),len,1,[[0,'#5624088e'],[.27,'#713b146a'],[1,'#63331400']])
      }
      for(let j=0;j<472;j++){
        const x=r(0,w),y=r(0,h)
        c.strokeStyle=j%2?'#f3e2bc4b':'#46240d46';c.lineWidth=r(.43,1.76)
        c.beginPath();c.moveTo(x,y);c.lineTo(x+r(1,39),y+r(-5,6));c.stroke()
      }
      fade(c,0,0,w,h,0,[[0,'#241b16d9'],[.069,'#26190b33'],[.2,'#26190b08'],[.799,'#1423290b'],[.922,'#40271e24'],[1,'#241911da']])
      fade(c,0,0,w,h,1,[[0,'#151418bd'],[.115,'#20202309'],[.738,'#17151d04'],[1,'#2c2119a9']])
      weather(c,w,h,r,.56)
      c.restore()
    }
  },0)
  mat.roughness=.63;mat.metalness=.29
  mat.bumpMap=mat.map;mat.bumpScale=.011
  const shades=[0xb4bdba,0xc9b5a8,0x7d9ca0,0xffede1].map(tint=>{
    const a=mat.clone();a.color.set(tint)
    return a
  })
  // A galvanized slat has a rolled join, a curved face and a shallow fold.
  const panels=Array.from({length:4},(_,n)=>{
    const profile=[0,.009,.018,.014,.012,.007]
    const g=new T.PlaneGeometry(1,1,2,48*profile.length)
    const uv=g.attributes.uv,pos=g.attributes.position
    for(let j=0;j<uv.count;j++) {
      const x=uv.getX(j),v=1-uv.getY(j)
      const depth=profile[Math.floor(j/3)%profile.length]
      const bow=x===.5?.021*Math.sin(v*5+n):0
      pos.setZ(j,depth+bow)
      uv.setXY(j,(n%2+.003+x*.994)*.5,1-(Math.floor(n/2)+.003+v*.994)*.5)
    }
    g.computeVertexNormals()
    return g
  })
  return [panels,shades]
}

export function serviceFronts(k) {
  const {box,draw,line,dot,plane,group,finish,curve}=k
  const [panels,shades]=shutterArtwork(k)
  const zinc=finish(0x8a8277,.42,.57),rust=finish(0x704433,.66,.26),dark=finish(0x2d2d2a)
  const r=variation(731)
  const labels=k.canvas(768,512,(c,w,h)=>{
    const legend=['門前禁止停車','私人車位','小心階梯','內有住戶','請勿堆放雜物','今日公休','暫停營業','請按門鈴']
    for(let n=0;n<8;n++) {
      const x=n%2*384,y=Math.floor(n/2)*128
      const bg=n%3===1?'#87211a':n===3?'#32777b':'#ede2bd'
      const fg=n%3===1||n===3?'#fff4e4':n%2?'#222629':'#86251c'
      wash(c,x,y,384,128,bg)
      c.strokeStyle=fg;c.lineWidth=4;c.strokeRect(x+8,y+8,368,112)
      c.font='bold 68px Market';c.fillStyle=fg;c.textAlign='center'
      c.fillText(legend[n],x+192,y+88,331)
    }
  },0)
  const decals=Array.from({length:8},(_,n)=>atlasCell(n,2,4))
  let seq=0
  function notice(p,n,x,y,z,width) {
    const q=group(p,x,y,z)
    q.rotation.z=r(-.061,.061)
    box(q,dirty,0,0,-.006,width+.018,width/3+.018,.012)
    draw(q,decals[n],labels,0,0,.002,width,width/3)
    for(const s of [-1,1])box(q,zinc,s*(width*.5-.021),0,.005,.014,.014,.006)
  }
  const dirty=finish(0xb3ab8e)
  function shutter(p,x,y,z,w,h,id=null) {
    const index=id??[0,3,1,0,1,3,0][seq%7]
    draw(p,panels[index],shades[(seq+index)%4],x,y,z,w,h,1)
    const left=x-w*.5,bottom=y-h*.5
    for(const t of [-1,1]){
      const u=x+t*(w*.5-.026)
      box(p,rust,u,y,z+.046,.086,h,.071)
      box(p,zinc,u-t*.035,y,z+.09,.021,h,.031)
      for(let j=0;j<4;j++)dot(p,dark,u,bottom+.198+j*(h-.394)/3,z+.092,.013)
    }
    box(p,zinc,x,bottom+.042,z+.047,w,.082,.093)
    box(p,dark,x,bottom+.016,z+.098,w,.014,.022)
    box(p,rust,x,y+h*.5-.035,z+.062,w+.124,.157,.233)
    box(p,zinc,x,y+h*.5-.079,z+.182,w+.142,.077,.021)
    const lock=left+w*r(.24,.71)
    box(p,zinc,lock,bottom+.179,z+.072,.122,.137,.044)
    box(p,dark,lock,bottom+.177,z+.103,.067,.015,.013)
    for(const t of [-1,1])line(p,dark,[lock+t*.022,bottom+.182,z+.109],[lock+t*.022,bottom+.124,z+.117],.007)
    box(p,dirty,lock,bottom+.11,z+.125,.07,.061,.037)
    if(index!==1&&index!==2&&seq%3!==1)notice(p,seq%4===0?0:seq%4===2?4:5,left+w*r(.24,.78),y+r(-.065,.423),z+.062,r(.454,.782))
    seq++
  }
  function entry(p,num,side) {
    const t=side*(.83+.06*num)
    // Domestic intercom, mail flap, buzzer and key cylinder.
    box(p,zinc,t,1.463,.118,.192,.338,.092)
    box(p,dark,t,1.476,.17,.156,.275,.02)
    for(let j=0;j<6;j++)box(p,zinc,t,1.53+j*.009,.186,.123,.004,.012)
    for(let i=0;i<3;i++){
      box(p,dirty,t-.027,1.38+i*.049,.185,.062,.025,.018)
      dot(p,zinc,t+.038,1.38+i*.049,.195,.015)
    }
    box(p,zinc,0,.697,.159,.416,.092,.061)
    box(p,dark,0,.709,.199,.367,.018,.025)
    line(p,zinc,[.434,.82,.22],[.434,1.231,.22],.018)
    for(const y of [.82,1.231])line(p,zinc,[.434,y,.132],[.434,y,.227],.019)
    notice(p,num%2?3:7,0,1.61,.187,.391)
    curve(p,zinc,[[t,1.612,.059],[t,2.241,.064],[t*.92,2.613,.074],[0,2.68,.097]],.012,8)
    for(const s of [-1,1]) {
      box(p,rust,.573*s,1.093,.121,.052,2.144,.052)
      box(p,zinc,.538*s,1.093,.141,.011,2.144,.021)
    }
  }
  return {entry,shutter}
}

// A glaze over the clay pantiles. One repeat spans eight raised barrels;
// dark horizontal laps catch runoff while convex crowns retain highlights.
export function pantiles(k) {
  const r=variation(37221)
  const glaze=k.canvas(768,512,(c,w,h)=>{
    wash(c,0,0,w,h,'#c78c58')
    for(let i=0;i<8;i++) {
      const x=96*i
      for(let j=0;j<8;j++){
        const y=64*j
        fade(c,x,y,96,64,0,[[0,'#94654c'],[.076,'#ad977c'],[.25,'#dfbc9f'],[.428,'#fff2df'],[.54,'#ffead1'],[.775,'#d9b590'],[.946,'#936844'],[1,'#674833']])
        fade(c,x,y,96,64,1,[[0,'#2d1d11a5'],[.038,'#6439178c'],[.08,'#fffbd644'],[.144,'#ffffff02'],[.95,'#311d110c'],[1,'#281c1454']])
        wash(c,x,y,96,64,'rgba(75,43,22,'+r(0,.223)+')')
      }
    }
    weather(c,w,h,r,.35)
  },0)
  glaze.map.wrapS=T.RepeatWrapping
  glaze.bumpMap=glaze.map;glaze.bumpScale=.023
  glaze.roughnessMap=glaze.map;glaze.roughness=.49;glaze.metalness=.18
  glaze.side=T.DoubleSide
  glaze.emissiveMap=glaze.map
  return glaze
}

export function relief(paint,amount,roughness=.42){
  return new T.MeshStandardMaterial({
    color:0xe8d5bc,roughness,metalness:.25,map:paint.map,bumpMap:paint.map,bumpScale:.017,
    emissive:0xffeccf,emissiveMap:paint.map,emissiveIntensity:amount
  })
}
