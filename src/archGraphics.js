// Painted wood ornament, light boxes and woven lantern skin.
const ochre='#ffc675', china='#ffedc0', ink='#491820'
function polygon(c,pts,fill,line,w=2) {
  c.beginPath()
  for(const [x,y] of pts) c.lineTo(x,y)
  c.closePath()
  if(fill) { c.fillStyle=fill; c.fill() }
  if(line) { c.strokeStyle=line; c.lineWidth=w; c.stroke() }
}
function oval(c,x,y,rx,ry,col,line,w) {
  c.beginPath()
  c.ellipse(x,y,rx,ry,0,0,2*Math.PI)
  c.fillStyle=col
  c.fill()
  if(line) { c.strokeStyle=line;c.lineWidth=w;c.stroke() }
}
function strokes(c,pts,color,width) {
  c.beginPath()
  for(const p of pts) c.lineTo(...p)
  c.lineWidth=width
  c.strokeStyle=color
  c.stroke()
}
function band(c,x,y,w,h,color,width=3) {
  c.lineWidth=width
  c.strokeStyle=color
  c.strokeRect(x,y,w,h)
}
function gradient(c,x,y,w,h,...colors) {
  const g=c.createLinearGradient(x,y,w,h)
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
  return g
}
function corners(c,w,h,offset,s,color) {
  for(const u of [-1,1]) for(const v of [-1,1]) {
    c.save()
    c.translate(u>0?offset:w-offset,v>0?offset:h-offset)
    c.scale(u*s,v*s)
    strokes(c,[[0,100],[0,0],[100,0],[100,13],[58,13],[58,36],[70,36],[70,24],[88,24],[88,50],[50,50],[50,16],[16,16],[16,50],[50,50],[50,88],[24,88],[24,70],[36,70],[36,58],[13,58],[13,100],[0,100]],color,5)
    oval(c,32,32,6,6,color)
    c.restore()
  }
}
function scroll(c,x,y,scale,fg=ochre,bg=ink) {
  c.save()
  c.translate(x,y)
  c.scale(scale,scale)
  for(const dir of [-1,1]) {
    c.save()
    c.scale(1,dir)
    c.beginPath()
    c.moveTo(-22,0)
    c.bezierCurveTo(-72,5,-37,32,-70,40)
    c.bezierCurveTo(-96,53,-73,85,-54,67)
    c.bezierCurveTo(-65,105,-16,111,-20,82)
    c.bezierCurveTo(23,96,87,30,113,85)
    c.bezierCurveTo(79,22,1,35,68,2)
    c.fillStyle=bg
    c.fill()
    c.strokeStyle=fg
    c.lineWidth=7
    c.stroke()
    c.beginPath()
    c.moveTo(42,0)
    c.bezierCurveTo(6,27,9,57,-24,54)
    c.bezierCurveTo(-53,46,-29,16,-18,36)
    c.strokeStyle=china
    c.lineWidth=4
    c.stroke()
    c.restore()
  }
  c.restore()
}
function flower(c,x,y,r,fg=ochre,bg='#199a9e') {
  c.save()
  c.translate(x,y)
  c.scale(r/64,r/64)
  for(let a=0;a<8;a++) {
    c.rotate(Math.PI/4)
    oval(c,0,-39,13,26,bg,fg,3)
    oval(c,0,-29,5,15,fg)
  }
  oval(c,0,0,20,20,ink,fg,4)
  oval(c,0,0,8,8,fg)
  c.restore()
}

export function gateArt({canvas,random}) {
  const plaque=canvas(1536,512,(c,w,h)=>{
    c.fillStyle=gradient(c,0,0,0,h,'#efc79b','#fff6da','#ffffee','#fffef3','#f6cba5')
    c.fillRect(0,0,w,h)
    const carmine='#b21319'
    corners(c,w,h,26,.86,carmine)
    band(c,15,15,w-30,h-30,carmine,5)
    strokes(c,[[118,37],[w-118,37]],carmine,7)
    strokes(c,[[118,h-37],[w-118,h-37]],carmine,7)
    c.textAlign='center'
    c.font='bold 183px Market, sans-serif'
    c.fillStyle=gradient(c,0,60,0,290,'#64020a','#aa0404','#8f0102')
    const title='饒河街觀光夜市'
    c.strokeStyle='#950605';c.lineWidth=6
    for(let i=0;i<7;i++) {
      c.strokeText(title[i],w/2+(i-3)*190,252)
      c.fillText(title[i],w/2+(i-3)*190,252)
    }
    c.fillStyle='#071639'
    c.font='bold 115px Georgia, serif'
    c.strokeStyle='#071639';c.lineWidth=3
    c.strokeText('Raohe  St.  Night  Market',w/2,405,1304)
    c.fillText('Raohe  St.  Night  Market',w/2,405,1304)
  },.96)
  const mosaic=canvas(768,512,(c,w,h)=>{
    c.fillStyle=gradient(c,0,0,0,h,'#61140d','#dc210b','#a10e08','#fd2911','#671108')
    c.fillRect(0,0,w,h)
    for(let x=0;x<w;x+=42) for(let y=0;y<h;y+=42)
      polygon(c,[[x,y+21],[x+21,y],[x+42,y+21],[x+21,y+42]],null,'#fa934744',2)
    for(const [col,width] of [[ink,23],[ochre,14]]) {
      for(let x=235;x<=427;x+=96)
        strokes(c,[[x,-3],[x+226,h/2],[x,h+3]],col,width)
    }
    for(let i=0;i<3;i++) scroll(c,647,h/2+(i-1)*165,.87,i===1?china:ochre,i===1?'#334850':ink)
    for(let y=30;y<h;y+=58) flower(c,738,y,24)
    flower(c,559,121,63,ochre,'#8d220c')
    flower(c,559,h-121,63,ochre,'#8d220c')
  },.92)
  const owl=canvas(448,512,(c,w,h)=>{
    c.fillStyle=gradient(c,0,0,w,h,'#edc090','#fffff4','#fffff5','#ffffe8','#ffe7b1')
    c.fillRect(0,0,w,h)
    band(c,2,2,w-4,h-4,'#682918',18)
    c.translate(w/2,h/2)
    oval(c,0,0,172,172,'#195880','#cb7654',4)
    oval(c,0,0,145,145,'#c72415',china,5)
    oval(c,0,0,127,127,'#cd3416',ochre,3)
    for(const a of [-1,1]) {
      c.save()
      c.scale(a,1)
      polygon(c,[[0,-60],[82,-112],[68,-39],[96,65],[40,37]],'#54231a',china,5)
      c.restore()
    }
    oval(c,0,23,70,79,'#ffe79e',ink,6)
    for(let i=-2;i<=2;i++) for(let j=1;j<=3;j++)
      strokes(c,[[i*19-7,16+j*18],[i*19,25+j*18],[i*19+7,16+j*18]],ink,4)
    for(const x of [-33,33]) {
      oval(c,x,-20,38,41,'white',ink,8)
      oval(c,x,-20,19,23,ink)
      oval(c,x-6,-28,6,6,'white')
    }
    polygon(c,[[0,29],[-11,7],[11,7]],ochre,ink,3)
    c.textAlign='center'
    c.fillStyle='white'
    c.font='bold 19px Market, sans-serif'
    for(let i=-3;i<=3;i++) {
      c.save(); c.rotate(i*.25)
      c.fillText('饒河街觀光夜市'[i+3],0,-149)
      c.restore()
    }
    c.font='bold 18px sans-serif'; c.fillText('RAOHE',0,124)
  },1.6)
  const led=canvas(1024,100,(c,w,h)=>{
    c.fillStyle='#0a0806'
    c.fillRect(0,0,w,h)
    c.textAlign='center'
    c.font='bold 80px Market, sans-serif'
    c.fillStyle='#2beba8'; c.fillText('饒河街',147,79)
    c.fillStyle='#ff351d'; c.fillText('歡迎光臨',471,79)
    c.fillStyle='#ffb330'; c.fillText('觀光夜市',830,79)
    c.fillStyle='#1b0806'
    for(let x=0;x<w;x+=5)c.fillRect(x,0,1.7,h)
    for(let y=0;y<h;y+=5)c.fillRect(0,y,w,1.7)
  },2.9)
  const flutes=canvas(240,864,(c,w,h)=>{
    c.fillStyle=gradient(c,0,0,80,h,'#ee7352','#ef5780','#b084c8','#6689ff','#55b4f9','#7969e1','#ec5369')
    c.fillRect(0,0,w,h)
    for(let x=0;x<w;x+=10) for(let y=0;y<h;y+=10) {
      polygon(c,[[x,y+5],[x+5,y],[x+10,y+5],[x+5,y+10]],'rgba(255,245,211,'+random(.24,.52)+')','#501209',1.5)
    }
    c.fillStyle=gradient(c,0,0,w,0,'#420c0b99','#fbe6c033','#ffeec900','#8d2d2566')
    c.fillRect(0,0,w,h)
  },1.35)
  const skirt=canvas(512,512,(c,w,h)=>{
    c.fillStyle='#601820'
    c.fillRect(0,0,w,h)
    band(c,14,14,w-28,h-28,ochre,10)
    corners(c,w,h,27,1,china)
    for(let i=0;i<8;i++) {
      c.save()
      c.translate(w/2,h/2)
      c.rotate(i*Math.PI/4)
      scroll(c,0,-157,.63,ochre,i%2?'#1c3664':'#175b5e')
      c.restore()
    }
    flower(c,w/2,h/2,132,china,ink)
    flower(c,w/2,h/2,102,ochre,'#2e685d')
  },.64)
  const fascia=canvas(1536,176,(c,w,h)=>{
    c.fillStyle='#9b170f'
    c.fillRect(0,0,w,h)
    for(let i=0;i<8;i++) {
      scroll(c,i*192+83,86,.76,ochre,'#3f3032')
      flower(c,i*192+151,84,39,china,'#16414f')
    }
    band(c,5,5,w-10,h-10,'#fcc089',8)
  },.84)
  const filigree=canvas(1024,64,(c,w,h)=>{
    c.fillStyle='#6b1d10'
    c.fillRect(0,0,w,h)
    for(let i=0;i<16;i++){
      c.save(); c.translate(i*64,0)
      strokes(c,[[8,57],[8,8],[55,8],[55,46],[25,46],[25,25],[39,25]],ochre,8)
      c.restore()
    }
  },.77)
  return {plaque,mosaic,owl,led,flutes,skirt,fascia,filigree}
}

export function lanternCloth({canvas},word='') {
  return canvas(512,192,(c,w,h)=>{
    c.fillStyle=gradient(c,0,0,0,h,'#350d04','#ad0602','#fc1a04','#ff300d','#f11c04','#bb0d04','#571004')
    c.fillRect(0,0,w,h)
    for(let i=0;i<w;i+=42.66) {
      c.fillStyle='#66140a72'; c.fillRect(i,0,2,h)
      c.fillStyle='#ffc89240'; c.fillRect(i+2,0,1,h)
    }
    for(let i=0;i<h;i+=4) {
      c.fillStyle='#5718063c'; c.fillRect(0,i,w,1.1)
    }
    c.textAlign='center'
    c.font='bold 99px Brush, Market, serif'
    c.fillStyle='#100200'
    c.strokeStyle='#150200'; c.lineWidth=6
    c.strokeText(word,128,132)
    c.strokeText(word,384,132)
    c.fillText(word,128,132)
    c.fillText(word,384,132)
    for(const y of [29,34,h-29,h-34]) {
      c.fillStyle='#ffb14c'; c.fillRect(0,y,w,2)
    }
  },1.72)
}

// Inlaid blue-green ceramic panel beneath the curved upper crest.
export function templeInlay({canvas}) {
  return canvas(1280,160,(c,w,h)=>{
    c.fillStyle=gradient(c,0,0,0,h,'#0e1c2a','#155158','#0c3036','#090e1c')
    c.fillRect(0,0,w,h)
    for(const y of [9,148]){
      c.fillStyle=ochre;c.fillRect(0,y,w,3)
      c.fillStyle='#927047';c.fillRect(0,y+5,w,1.5)
    }
    c.translate(w*.5,h*.5)
    for(const s of [-1,1]){
      c.save()
      c.scale(s,1)
      for(let j=0;j<4;j++) {
        const x=154*j+76
        const y=j%2?31:-34
        scroll(c,x+38,y,.285,'#e3cdab','#793625')
        flower(c,x+98,-y,18,'#ffd68f','#237373')
      }
      const crest=[]
      for(let i=0;i<86;i++) crest.push([84+i*6,Math.sin(i*.215)*31])
      const shift=(d)=>crest.map(([x,y])=>[x,y+d])
      strokes(c,crest,ink,32)
      strokes(c,crest,ochre,26)
      strokes(c,crest,'#b65b2a',19)
      strokes(c,shift(-3),'#d68624',11)
      strokes(c,shift(-3),'#fce696',3)
      for(let i=4;i<84;i+=3){
        const [x,y]=crest[i]
        oval(c,x,y-6,5,6,'#f2b265',ink,1)
        polygon(c,[[x-3,y-10],[x+9,y-26],[x+6,y-10]],'#d59651','#fad6a0',1)
      }
      oval(c,92,2,32,16,'#d59842',ink,5)
      oval(c,69,6,22,8,ochre,ink,3)
      oval(c,87,-5,8,7,china,ink,3)
      oval(c,85,-6,4,6,ink)
      for(let i=0;i<3;i++){
        strokes(c,[[83,23],[68,38-i*3],[48,40-i*5],[34,15-i*5]],ochre,2)
        strokes(c,[[86+i*9,-12],[107+i*9,-35],[126+i*9,-42]],china,3)
      }
      c.restore()
    }
    flower(c,0,0,53,ochre,'#e04714')
  },.94)
}

// Lacquered door panels for the ground storey.
export function shrineArt({canvas}) {
  const door=canvas(384,768,(c,w,h)=>{
    c.fillStyle=gradient(c,0,0,w,0,'#3c1008','#98220e','#bc300c','#931d09','#37100a')
    c.fillRect(0,0,w,h)
    band(c,8,8,w-16,h-16,ochre,8)
    for(const [y,dy] of [[30,156],[217,328],[575,155]]){
      c.fillStyle='#301a15'; c.fillRect(32,y,w-64,dy)
      band(c,29,y,w-58,dy,ochre,8)
      if(dy<200) {
        flower(c,190,y+75,69,ochre,'#78230c')
        for(const dx of [-1,1])scroll(c,190+dx*98,y+75,.48,ochre,'#3e5555')
      } else {
        for(let x=66;x<=330;x+=42)strokes(c,[[x,y],[x,y+dy]],'#7a2820',9)
        for(let z=254;z<=510;z+=42)strokes(c,[[30,z],[w-30,z]],'#7a2820',9)
        flower(c,190,y+166,141,'#bd863c','#551813')
        oval(c,190,y+166,94,94,'#9e2312',ochre,4)
        c.font='bold 133px Brush, serif'; c.textAlign='center'; c.fillStyle=china
        c.fillText('福',190,y+202)
      }
    }
    for(let i=0;i<10;i++) {
      for(const x of [15,w-15]) oval(c,x,37+i*76,7,7,china,ochre,3)
    }
  },.55)
  return {door}
}
