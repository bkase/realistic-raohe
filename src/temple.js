import * as T from 'three'
import {guardians} from './guardians.js'
import {pantiles,relief,variation,weather,atlasCell} from './archFinishes.js'
import { gateArt, lanternCloth, templeInlay, shrineArt } from './archGraphics.js'

// A continuous corrugated clay-tile roof. Each row follows both the sag of
// the eave and the changing roof pitch toward the ridge.
function ceramicSurface(point, rows, bays) {
  const positions=[], uv=[], faces=[]
  const segments = bays*6
  const tile=[0,.017,.056,.056,.017,0,0]
  for(let j=0;j<=rows;j++){
    for(let i=0;i<=segments;i++) {
      const p=point(i/segments*2-1,j/rows)
      positions.push(p[0],p[1]+tile[i%6],p[2])
      uv.push(i/48,j/rows)
      if(i>0 && j>0) {
        const a=j*(segments+1)+i
        faces.push(a-1,a,a-segments-2, a,a-segments-1,a-segments-2)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(faces)
  g.computeVertexNormals()
  return g
}

export function monuments(k) {
  const {ctx,group,box,draw,line,plane,orb,dot,curve,string,path,finish,glow,canvas,random}=k
  const art = gateArt(k)
  const patina=k.patina
  for(const name of ['mosaic','skirt','fascia','filigree']) {
    art[name]=relief(art[name],name==='mosaic'?.68:.29)
  }
  const lamp=glow(0xffc565,7.5), gold=patina(0xebb05b,.55,.44,0xd17b1d,.139),
    red=patina(0x9d2214,.61,.12), brass=patina(0xd99143,.56,.43),
    dark=patina(0x4d2519,.72,.1), jade=patina(0x207465,.49,.12), cream=patina(0xe9be88,.42,.12)
  const trim=glow(0xff9234,.93), warm=glow(0xff7f27,.6)
  const enamel=pantiles(k)
  enamel.color.set(0xeeb170)
  enamel.emissive.set(0xff972d)
  enamel.emissiveIntensity=.958
  const templeTile=enamel.clone()
  templeTile.color.set(0xbb7640)
  templeTile.emissive.set(0xff982a)
  templeTile.emissiveIntensity=.336
  const looseRed=lanternCloth(k)
  const inlay=relief(templeInlay(k),.37)
  // Dot-matrix welcome board pauses between right-to-left scroll cycles.
  const marquee=art.led.map
  marquee.wrapS=T.RepeatWrapping
  ctx.tick(time=>{
    const scroll=Math.max(0,((time+1)%14)-6)/8
    marquee.offset.x=Math.round(scroll*204)/204
  })

  function lantern(p,x,y,z,s,word) {
    const m=word?lanternCloth(k,word):looseRed
    const shade=orb(p,m,x,y,z,s*.49,s*.5,s*.49)
    shade.rotation.y=Math.PI
    for(const side of [-1,1]) {
      box(p,dark,x,y+s*.473*side,z,.29*s,.105*s,.28*s)
      box(p,gold,x,y+s*.436*side,z,.41*s,.032*s,.36*s)
    }
    dot(p,gold,x,y-.59*s,z,s*.062)
    line(p,red,[x,y-.5*s,z],[x,y-.79*s,z],.018*s)
    if(word) {
      for(let i=-4;i<=4;i++) line(p, i%2?red:brass,[x,y-.62*s,z],[x+.014*i,y-.91*s,z+.012*(i%3)],.007*s)
    }
  }

  function roof(parent,x,y,z,width,depth,rise,lift,lit=false,back=true) {
    const p=group(parent,x,y,z)
    const n=Math.round(width/(lit?.152:.185))
    const pitch=lit?.085:.155
    const point=(t,v)=>[
      t*(width*.5-(1-v)*pitch*width),
      rise*(1-v)**(lit?1.18:1.48) + lift*Math.pow(Math.abs(t),5)*(.65+.35*v),
      depth*v
    ]
    const g=ceramicSurface(point,7,n)
    const mat=lit?enamel:templeTile
    draw(p,g,mat,0,0,0)
    if(back) draw(p,g,mat,0,0,0).rotation.y=Math.PI
    const top=point(1,0), eave=point(1,1)
    // The lower ridge is carved. Each overhanging row ends in a round eave tile.
    const half=width*.5
    for(const dir of back?[1,-1]:[1]) {
      const face=dir>0?p:group(p,0,0,0,Math.PI)
      const row=(v,dy,dz=0,count=22)=>Array.from({length:count+1},(_,i)=>{
        const [u,a,b]=point(i/count*2-1,v)
        return [u,a+dy,b+dz]
      })
      path(face,dark,row(1,-.094,-.085),.16,true)
      path(face,brass,row(1,-.125,-.006),.035)
      path(face,lit?trim:gold,row(1,-.2,-.11),.035)
      path(face,red,row(.78,-.29,-.085),.18,true)
      path(face,lit?glow(0xff8923,1.92):glow(0xffb236,1.53),row(1,-.165,-.051),.022)
      if(!lit)path(face,glow(0xff8c23,1.34),row(.94,-.358,-.162),.028)
      for(let i=0;i<n;i++) {
        const t=(i+.5)/n*2-1
        const [u,a,b]=point(t,1)
        dot(face,i%3?brass:gold,u,a,b,.081,.083,.037)
        dot(face,lit?trim:warm,u,a,b+.03,.034,.035,.021)
        if(i%2===0) {
          const mid=point(t,.58)
          line(face,brass,[u,a-.18,b-.14],[mid[0],mid[1]-.32,mid[2]],.095,true)
          line(face,gold,[u,a-.207,b-.16],[mid[0],mid[1]-.357,mid[2]],.04,true)
          if(lit) {
            for(let j=0;j<9;j++) {
              const [r,h,q]=point(t,(j+.84)/9)
              dot(face,lamp,r,h+.112,q+.058,.039)
            }
          }
        }
      }
      for(const s of [-1,1]) {
        const tipX=s*half
        const border=Array.from({length:12},(_,i)=>{
          const [r,h,q]=point(s,i/11); return [r,h+.054,q]
        })
        path(face,brass,border,.102)
        curve(face,lit?gold:jade, [...border,[tipX+.07*s,eave[1]+.22,depth+.04],[tipX+.18*s,eave[1]+(lit?.36:.64),depth+.125]],.066)
        if(lit) {
          for(let j=0;j<12;j++) {
            const [u,h,q]=border[j]
            dot(face,lamp,u+.026*s,h+.125,q,.035)
          }
          string(face,lamp,[tipX,eave[1]+.16,depth],[tipX+.18*s,eave[1]+.49,depth+.125])
          // gilt zoomorphic finial with curling ridges and swept-up brow
          dot(face,gold,tipX-.12*s,eave[1]+.24,depth-.21,.18,.23,.115)
          dot(face,brass,tipX-.04*s,eave[1]+.31,depth-.17,.125,.12,.123)
          dot(face,cream,tipX-.062*s,eave[1]+.35,depth-.067,.042)
          curve(face,gold,[[tipX-.36*s,eave[1]+.13,depth-.26],[tipX-.27*s,eave[1]+.34,depth-.24],[tipX-.15*s,eave[1]+.47,depth-.2],[tipX-.04*s,eave[1]+.41,depth-.2]],.047,8)
        }
      }
    }
    const ridge=Array.from({length:25},(_,i)=>{
      const [r,h]=point(i/12-1,0)
      return [r,h+.08,0]
    })
    path(p,brass,ridge,.21,true)
    path(p,gold,ridge.map(([r,h])=>[r,h+.112,0]),.045)
    if(lit) {
      for(let i=0;i<ridge.length-1;i++)string(p,lamp,[ridge[i][0],ridge[i][1]+.18,0],[ridge[i+1][0],ridge[i+1][1]+.18,0],.035,.107)
      for(const s of [-1,1]) {
        const q=top[0]*s, h=top[1]
        for(let i=-1;i<=1;i++) dot(p,gold,q+i*.113,h+.22,0,.148,.21+(i===0?.13:0),.134)
        dot(p,brass,q,h+.44,0,.102,.118,.115)
        for(let i=0;i<=8;i++) dot(p,lamp,q+.24*Math.cos(i*.39),h+.19+.39*Math.sin(i*.39),.064,.033)
      }
    }
    return p
  }

  function gate() {
    const p=group(ctx.world)
    const foot=patina(0x6b594c,.87,.075)
    const trimSteel=finish(0xb5a38b,.28,.68)
    for(const s of [-1,1]){
      const x=s*4.57
      ctx.block(x,0,1.18,1.16)
      ctx.shadow(x,0,2.05,1.96,.94)
      box(p,foot,x,.3,0,1.23,.6,1.13)
      box(p,red,x,2.87,0,1.1,4.98,1)
      box(p,red,x,6.1,0,1.19,2.23,1.11)
      for(const [y,m,width,h] of [[.11,dark,1.29,.2],[.38,brass,1.25,.045],[1.42,trimSteel,1.145,.08],[4.91,trimSteel,1.14,.09],[5.08,dark,1.29,.17],[5.24,gold,1.25,.068]]){
        box(p,m,x,y,0,width,h,width*.91)
      }
      for(let i=0;i<4;i++){
        const face=group(p,x,0,0,i*Math.PI/2)
        const tz=i%2===0?.5:.55
        plane(face,art.skirt,0,.907,tz+.008,1,1)
        box(face,dark,0,3.18,tz,.957,3.43,.082)
        plane(face,art.flutes,0,3.18,tz+.045,.827,3.25)
        for(const u of [-1,1]){
          box(face,trimSteel,u*.444,3.18,tz+.046,.049,3.31,.038)
          box(face,trimSteel,0,3.18+u*1.65,tz+.046,.919,.05,.038)
          for(let j=0;j<=9;j++) dot(face,gold,u*.44,1.63+j*.34,tz+.072,.017)
        }
      }
      ctx.light(x,2.72,.88,0x797eff,1.83,5)
      ctx.light(x-s*.58,2.5,-.25,0x7398ff,1.18,4.6)
      ctx.light(x,5.93,.9,0xff9d43,3.6,5.5)
      for(let i=0;i<5;i++) {
        box(p,i%2?jade:brass,s*(3.93-i*.079),4.71+i*.079,0,.28+i*.171,.128,.79)
      }
      line(p,dark,[x-.2*s,4.53,0],[x-1.48*s,5.1,0],.16,true)
    }

    box(p,red,0,6.18,0,8.14,2.11,.86)
    box(p,red,0,7.53,0,5.82,.9,.91)
    box(p,dark,0,5.101,0,8.55,.17,1.018)
    box(p,brass,0,5.035,0,8.12,.053,1.05)
    // Walk-through facade, with a reverse light box over the return lane.
    for(const angle of [0,Math.PI]) {
      const f=group(p,0,0,0,angle)
      plane(f,art.fascia,0,7.513,.463,5.75,.61)
      for(const [h,w] of [[7.821,5.94],[7.203,10.18],[5.256,10.18]]) {
        box(f,brass,0,h,.56,w,.148,.145)
        plane(f,art.filigree,0,h,.638,w,.14)
        string(f,lamp,[-w*.5,h+.037,.68],[w*.5,h+.037,.68],.036,.105)
      }
      for(const s of [-1,1]) {
        const x=4.57*s
        const frame=group(f,x,6.212,.57)
        box(frame,dark,0,0,0,1.196,1.606,.176)
        plane(frame,art.owl,0,0,.092,.94,1.25)
        for(const dir of [-1,1]) {
          box(frame,gold,dir*.544,0,.105,.078,1.5,.052)
          box(frame,gold,0,dir*.719,.105,1.09,.079,.053)
          string(frame,lamp,[dir*.545,-.72,.17],[dir*.545,.72,.17])
          string(frame,lamp,[-.55,.72*dir,.17],[.55,.72*dir,.17])
        }
        // The two mirror-image mosaics flank the light box.
        const m=plane(f,art.mosaic,2.96*s,6.23,.447,2.004,1.847)
        if(s<0) {
          m.geometry=m.geometry.clone()
          const uv=m.geometry.attributes.uv
          for(let i=0;i<uv.count;i++) uv.setX(i,1-uv.getX(i))
        }
        for(let j=0;j<3;j++) {
          const x0=s*(2.51+j*.246), xe=x0+.61*s
          for(const dir of [-1,1]){
            const a=[x0,6.23+dir*.865,.505], b=[xe,6.23,.505]
            line(f,brass,a,b,.052)
            string(f,lamp,[a[0],a[1],.578],[b[0],b[1],.578],.036,.122)
          }
          dot(f,lamp,xe,6.23,.578,.036)
        }
      }
      box(f,dark,0,6.446,.64,3.897,1.574,.401)
      plane(f,art.plaque,0,6.446,.845,3.674,1.332)
      for(const s of [-1,1]) {
        box(f,gold,s*1.88,6.446,.84,.078,1.517,.131)
        box(f,gold,0,6.446+s*.712,.84,3.824,.085,.131)
        string(f,lamp,[s*1.88,5.735,.929],[s*1.88,7.158,.929],.038,.103)
        string(f,lamp,[-1.88,6.446+s*.712,.929],[1.88,6.446+s*.712,.929],.038,.103)
      }
      box(f,0x1a1716,0,5.437,.66,4.21,.464,.339)
      plane(f,art.led,0,5.437,.835,4.108,.389)
      ctx.light(0,6.36,angle===0?1.23:-1.23,0xffa962,4,7)
    }
    for(const s of [-1,1]) {
      roof(p,3.786*s,7.564,0,3.44,.885,.68,.152,true)
      ctx.light(s*3.57,7.7,.75,0xff9a34,3.1,5.3)
    }
    roof(p,0,8.19,0,6.74,.978,.855,.164,true)
    ctx.light(0,8.3,1.03,0xff9340,3,5.1)
    const chars='歡迎光臨'
    for(let i=0;i<4;i++) {
      const x=1.26*(i-1.5), y=4.366+Math.abs(x)*.024
      line(p,dark,[x,5.05,0],[x,y+.34,0],.017)
      lantern(p,x,y,0,.882,chars[i])
      ctx.light(x,y-.34,0,0xff3d09,1.75,5.5)
    }
    ctx.shelter(0,0,10.52,1.7,7.68)
  }

  // Ceramic dragons in silhouette on the curling swallowtail ridge.
  function dragon(p,x,y,z,s,sz) {
    const puppet=group(p,x,y,z)
    const gold=patina(0xfbb558,.49,.52,0xffa238,.683)
    const cream=patina(0xffe4b3,.44,.17,0xffc96e,.915)
    const brass=patina(0xca7132,.54,.31,0xec8218,.57)
    puppet.scale.setScalar(sz)
    const pts=[[-.62,-.19],[-.48,.23],[-.11,.28],[.17,.6],[-.04,.94],[-.425,.967],[-.55,.77]]
    const curvePoints=pts.map(([u,v],i)=>[u*s,v,.08*Math.sin(i*2)])
    curve(puppet,patina(0x278675,.42,.08,0x227d69,.61),curvePoints,.12,23)
    curve(puppet,gold,curvePoints.map(([a,b,c])=>[a,b-.075,c+.066]),.055,24)
    curve(puppet,cream,curvePoints.map(([a,b,c])=>[a,b+.064,c+.061]),.031,24)
    for(let i=0;i<12;i++){
      const theta=i/11*3.9-1.43
      const u=(Math.cos(theta)*.414-.151)*s, v=Math.sin(theta)*.446+.629
      line(puppet,gold,[u,v,0],[u+.209*s*Math.cos(theta+.59),v+.225*Math.sin(theta+.59),.07],.047)
      dot(puppet,brass,u,v,.123,.046)
    }
    dot(puppet,gold,-s*.49,.817,.09,.224,.16,.135)
    dot(puppet,cream,-s*.545,.875,.194,.066)
    dot(puppet,dark,-s*.554,.884,.247,.041)
    dot(puppet,gold,-s*.686,.754,.096,.21,.075,.131)
    dot(puppet,red,-s*.686,.66,.096,.21,.054,.094)
    line(puppet,gold,[-s*.46,.686,.088],[-s*.816,.53,.1],.054)
    for(let j=0;j<4;j++) curve(puppet,j%2?brass:cream,[[-s*.79,.791,.101],[-s*.996,.837-j*.074,.176],[-s*1.123,.968-j*.2,.386]],.019,7)
    for(let i=0;i<3;i++)
      line(puppet,cream,[-.56*s+i*.07*s,.935,.112],[-.36*s+i*.083*s,1.32-i*.055,.092],.035)
  }

  function incenseHall(p) {
    const artPanels=shrineArt(k)
    const door=relief(artPanels.door,.207,.56)
    const tablets=canvas(768,768,(c,w,h)=>{
      for(const [i,verse] of ['風調雨順','天上聖母','國泰民安'].entries()) {
        c.save()
        c.translate(i*256,0)
        const maroon=c.createLinearGradient(0,0,0,h)
        maroon.addColorStop(0,'#3a0d0a')
        maroon.addColorStop(.53,'#aa2b0b')
        maroon.addColorStop(1,'#320b07')
        c.fillStyle=maroon;c.fillRect(0,0,256,h)
        c.strokeStyle='#fcdc86'
        for(const t of [9,18,27]){
          c.lineWidth=t===18?6:2
          c.strokeRect(t,t,256-2*t,h-2*t)
        }
        for(const y of [38,h-38])for(const x of [38,218]){
          c.beginPath();c.arc(x,y,17,0,Math.PI*2);c.stroke()
        }
        c.textAlign='center';c.font='bold 159px Brush, serif'
        for(let j=0;j<4;j++){
          const y=187+164*j
          c.fillStyle='#440b07';c.fillText(verse[j],132,y+6)
          c.fillStyle='#ffdf8b';c.fillText(verse[j],128,y)
        }
        c.restore()
      }
      weather(c,w,h,variation(3819),.39)
    },1.47)
    const stone=patina(0xa59d88,.85,.07), granite=patina(0x70665e,.87,.07)
    const warmGold=glow(0xffb642,1.23)
    const column=new T.CylinderGeometry(1,1,1,14)
    const carved=(x,y,z,r,h,m)=>draw(p,column,m,x,y,z,r,h,r)
    const pitch=2.174
    box(p,granite,0,.255,-.256,16.77,.505,3.33)
    box(p,dark,0,4.044,-1.088,16.78,1.858,4.796)
    box(p,red,0,3.863,1.326,15.946,1.534,.343)
    for(const x of [-8.16,8.16]) {
      box(p,granite,x,2.218,-.283,.66,4.42,3.014)
      plane(p,door,x,2.008,1.231,.588,2.995)
    }
    for(let j=0;j<=7;j++) {
      const u=pitch*(j-3.5)
      const z=1.245
      carved(u,2.261,z,.202,3.712,stone)
      box(p,granite,u,.733,z,.566,.472,.6)
      box(p,stone,u,3.519,z,.57,.279,.613)
      for(const [h,r] of [[.513,.338],[.876,.326],[1.028,.261],[1.087,.268],[3.258,.263],[3.329,.271],[3.677,.313]]) {
        carved(u,h,z,r,.073,h>3?brass:granite)
      }
      // Twisting raised relief on carved limestone columns.
      const coil=Array.from({length:31},(_,i)=>{
        const theta=i*.451+j*Math.PI
        return [u+Math.sin(theta)*.209,1.178+i*.064,z+Math.cos(theta)*.209]
      })
      curve(p,granite,coil,.067,38)
      curve(p,stone,coil.map(([x,y,z])=>[x,y+.052,z+.009]),.038,38)
      for(let i=0;i<=28;i+=2) {
        const [x,y,t]=coil[i]
        dot(p,i%4?stone:granite,x,y+.053,t+.052,.065,.068,.048)
      }
      const s=Math.sign(-u)
      dot(p,stone,u,2.86,z+.177,.184,.179,.202)
      dot(p,granite,u+.064*s,2.847,z+.334,.164,.097,.12)
      for(const dir of [-1,1]) {
        dot(p,stone,u+dir*.091,2.925,z+.318,.056,.065,.053)
        line(p,stone,[u+dir*.064,2.982,z+.247],[u+dir*.137,3.118,z+.164],.036)
      }
      if(j===7)continue
      const center=u+.5*pitch
      const opening=j===1 || j===3 || j===5
      box(p,red,center,3.072,.44,pitch,.264,1.084)
      plane(p,opening?inlay:art.fascia,center,3.445,1.508,1.759,.397)
      if(opening) {
        box(p,red,center,1.788,-1.133,pitch,2.71,.134)
        box(p,dark,center,1.836,-.844,.753,2.365,.443)
        plane(p,inlay,center,2.858,-.602,.733,.235)
        draw(p,atlasCell((j-1)/2,3,1),tablets,center,1.946,-.616,.701,1.839)
        for(const s of [-1,1]) {
          draw(p,k.shops.incenseWalls[s<0?0:1],k.shops.shrineLight,center+s*.677,1.777,-1.054,.763,2.544)
          box(p,gold,center+s*.372,1.986,-.591,.041,2.092,.084)
          const stand=center+s*.432
          for(const [h,r,d] of [[1.276,.085,.044],[1.418,.024,.265],[1.52,.062,.054],[1.593,.082,.031]]) {
            carved(stand,h,.163,r,d,brass)
          }
          orb(p,glow(0xff3c10,2.29),stand,1.703,.163,.077,.132,.077)
          dot(p,warmGold,stand,1.835,.163,.035)
          carved(stand,1.27,.449,.127,.026,gold)
          for(let n=0;n<4;n++){
            const t=n*2.094
            dot(p,n%2?0xf58222:0xe46012,stand+(n===3?0:Math.cos(t)*.064),
              n===3?1.414:1.334,.449+(n===3?0:Math.sin(t)*.064),.064)
          }
          carved(center+s*.78,1.829,.195,.114,2.842,red)
          carved(center+s*.78,.647,.195,.162,.338,gold)
          lantern(p,center+s*.51,2.699,.664,.343)
          line(p,brass,[center+s*.51,2.823,.664],[center+s*.51,3.312,.664],.017)
        }
        box(p,dark,center,.866,.226,1.18,.689,.61)
        plane(p,inlay,center,.859,.545,1.118,.45)
        box(p,brass,center,1.214,.261,1.298,.077,.695)
        orb(p,brass,center,1.437,.4,.289,.161,.242)
        carved(center,1.546,.398,.282,.063,gold)
        for(let i=-5;i<=5;i++) {
          const x=center+i*.023
          line(p,brass,[x,1.588,.417],[x+i*.017,1.963,.402],.006)
          dot(p,glow(0xff6c21,2.6),x+i*.017,1.963,.402,.012)
        }
        ctx.light(15.7+center,1.927,-.51,0xffb629,4.57,3.95)
      } else {
        for(const s of [-1,1]){
          const x=center+s*.443
          box(p,red,x,1.824,.529,.872,2.719,.191)
          plane(p,door,x,1.824,.632,.814,2.487)
          dot(p,brass,center+s*.121,1.539,.678,.067,.067,.085)
        }
      }
      if(j!==3) {
        lantern(p,center,3.893,1.829,.577)
        line(p,dark,[center,3.89,1.829],[center,4.914,1.548],.02)
      }
      for(const s of [-1,1]){
        const x=center+s*.639
        box(p,gold,x,4.082,1.569,.209,.806,.207)
        dot(p,warmGold,x,4.048,1.711,.094,.116,.073)
      }
      box(p,warmGold,center,3.197,1.504,1.814,.033,.055)
      for(const s of [-1,1]){
        // Lacquered frame stiles carry gilt corner bosses and a flowered lintel.
        const x=center+s*.863
        box(p,brass,x,1.815,.695,.079,2.609,.094)
        for(let h=.71;h<3.01;h+=.278)dot(p,gold,x,h,.757,.043,.044,.029)
        line(p,brass,[x,2.765,.738],[x-s*.301,3.033,.738],.058,true)
        if(!opening){
          const u=center+s*.379
          box(p,dark,u,1.804,.674,.046,2.525,.044)
          for(const v of [.674,1.231,2.425,2.977])box(p,gold,u,v,.668,.702,.029,.054)
        }
      }
      for(let i=-3;i<=3;i++){
        const u=center+i*.212
        box(p,jade,u,4.391,1.532,.138,.172,.105)
        dot(p,gold,u,4.375,1.608,.061,.056,.032)
      }
      ctx.light(center+15.7,3.533,.605,0xffab2f,3.478,4.194)
    }
    guardians(k,p)
  }

  function forecourt() {
    // Heavy cast-bronze incense burner with a rolled lip and three claw feet.
    const x=11.488,z=1.915,r=variation(753)
    const urn=group(ctx.world,x,0,z,-.156)
    const bronze=patina(0x846239,.37,.69),oxide=patina(0x4b4935,.57,.51)
    const ash=patina(0xaea28e,.87,.03)
    const shell=new T.LatheGeometry([
      [.12,.282],[.329,.284],[.417,.332],[.519,.435],[.554,.551],[.544,.758],
      [.486,.862],[.452,.909],[.471,.976],[.533,.995],[.533,1.046],[.461,1.041],
      [.455,.922],[.38,.878],[.001,.878]
    ].map(([a,b])=>new T.Vector2(a,b)),32)
    draw(urn,shell,bronze,0,0,0)
    for(const [height,radius,rim] of [[.324,.4,.031],[.436,.519,.019],[.779,.542,.019],[.882,.478,.023],[1.022,.535,.029]]){
      draw(urn,new T.TorusGeometry(radius,rim,6,32),gold,0,height,0).rotation.x=Math.PI/2
    }
    for(let i=0;i<3;i++){
      const leg=group(urn,0,0,0,i*2*Math.PI/3)
      curve(leg,bronze,[[0,.413,.338],[0,.343,.454],[0,.072,.408],[0,.073,.49]],.071,11)
      orb(leg,oxide,0,.062,.433,.113,.062,.124)
    }
    for(const s of [-1,1]){
      const handle=[[.458,.554],[.693,.882],[.723,1.204],[.592,1.271],[.536,1.13],[.607,1.11]]
      curve(urn,bronze,handle.map(([a,b])=>[a*s,b,0]),.062,17)
      curve(urn,gold,handle.map(([a,b])=>[a*s,b,.054]),.014,17)
      dot(urn,oxide,.679*s,.953,0,.137,.128,.148)
      line(urn,gold,[.711*s,1.001,0],[.821*s,1.216,0],.029)
    }
    for(let j=0;j<21;j++){
      const motif=group(urn,0,.611,0,j*2*Math.PI/21)
      box(motif,oxide,0,0,.544,.108,.108,.026).rotation.z=Math.PI/4
      dot(motif,brass,0,0,.561,.054,.054,.024)
    }
    draw(urn,new T.CylinderGeometry(.457,.454,.048,32),ash,0,.967,0)
    const stick=finish(0xbc7344,.68)
    for(let j=0;j<57;j++){
      const theta=j*2.39996,rad=.396*Math.sqrt(r())
      const u=Math.cos(theta)*rad,v=Math.sin(theta)*rad,h=r(1.074,1.583)
      const end=[u+r(-.055,.055),h,v+r(-.065,.065)]
      line(urn,stick,[u,.972,v],end,.005)
      dot(urn,j%4?glow(0xff3511,2.44):ash,...end,.007)
    }
    ctx.heat(x,1.42,z,.124,.235,'smoke')
    ctx.shadow(x,z,1.392,1.412,.92)
    ctx.block(x,z,1.421,1.061)
    ctx.light(x,1.661,z+.406,0xff9c52,.82,1.932)
  }

  function temple() {
    // Offset to the right of the gateway on the same cross street.
    const p=group(ctx.world,15.7,0,-1.5)
    const title=canvas(832,208,(c,w,h)=>{
      c.fillStyle='#340f0c'; c.fillRect(0,0,w,h)
      c.strokeStyle='#e59644'; c.lineWidth=10;c.strokeRect(10,10,w-20,h-20)
      c.font='bold 141px Brush, serif'; c.fillStyle='#ffce68'
      c.textAlign='center'; c.fillText('宮祐慈山松',w/2,154)
    },1.68)
    box(p,dark,0,3,-3.62,17,6,4.798)
    incenseHall(p)
    forecourt()
    ctx.block(15.7,-4.3,17,7.8)
    ctx.shelter(15.7,-3.25,17.5,8.1,6.1)
    const tiers=[
      [0,5.266,0,17.1,1.68,1.28,.62],
      [0,7.868,-.44,12.75,1.64,1.248,1.0],
      [0,10.346,-1.1,8.9,1.487,1.31,1.1],
      [0,12.779,-1.857,6.03,1.36,1.029,1.21],
      [-6.81,7.62,-.323,4.26,1.249,.99,.691],
      [-6.81,9.649,-.642,4.36,1.267,1.13,.787],
      [6.81,7.62,-.323,4.26,1.249,.99,.691],
      [6.81,9.649,-.642,4.36,1.267,1.13,.787]
    ]
    for(const [i,[x,y,z,w,d,h,f]] of tiers.entries()) {
      const side=i>3
      const g=group(p,x,y,z)
      box(g,dark,0,-1.08,-1.686,.812*w,2.473,3.68)
      box(g,red,0,-1.2,.185,.761*w,1.7,.326)
      box(g,0x361718,0,-1.21,.369,.71*w,1.259,.037)
      const pillars=Math.round(w/1.498)
      if(i!==0)for(let j=0;j<=pillars;j++) {
        const u=w*.749*(j/pillars-.5)
        const ht=1.97
        const base=-2.331
        const cy=base+.5*ht
        k.cylinder(g,red,u,cy,d*.613,.116,ht)
        // Flared carved capital and keyed support block at the junction.
        box(g,brass,u,-.724,d*.656,.412,.142,.488)
        for(const t of [-1,1]){
          line(g,brass,[u,-1.056,d*.691],[u+t*.456,-.531,d*.726],.071,true)
          dot(g,gold,u+t*.353,-.611,d*.742,.086)
        }
        for(const t of [-.4,.405,.371]) k.cylinder(g,brass,u,cy+t*ht,d*.613,.137,.079)
        for(let step=0;step<3;step++) {
          box(g,step%2?jade:brass,u,-.746+step*.142,d*.625,.411+step*.168,.121,.536+step*.154)
          dot(g,gold,u,-.695+step*.142,d*.625+.28+step*.081,.105,.097,.07)
        }
        if(j<pillars) {
          const center=u+w*.375/pillars
          box(g,glow(0xf77024,.712),center,cy,d*.343,.912,ht*.73,.133)
          for(let r=-3;r<=3;r++) box(g,r%2?dark:brass,center+r*.13,cy,d*.413,.049,ht*.76,.043)
          for(let r=-1;r<=1;r++) box(g,red,center,cy+r*.219*ht,d*.457,.906,.049,.069)
          if(j%2===0) {
            const lsize=.34
            lantern(g,center,-1.206,d*.87,lsize)
            line(g,dark,[center,-1.206,d*.87],[center,-.325,d*.87],.016)
          }
        }
      }
      roof(g,0,0,0,w,d,h,f,false,false)
      for(const s of [-1,1]){
        const u=s*(w*.5-.119)
        // Bronze roof bells hung from the swept corners.
        line(g,brass,[u,f-.116,d-.066],[u,f-.58,d-.066],.014)
        k.cylinder(g,gold,u,f-.661,d-.066,.094,.188)
        k.cylinder(g,brass,u,f-.76,d-.066,.121,.041)
        dot(g,dark,u,f-.824,d-.066,.046)
      }
      const strips=Math.max(1,Math.round(w/5.35))
      const band=w*.83/strips
      for(let b=0;b<strips;b++)plane(g,art.fascia,band*(b+.5-strips*.5),-.515,d*.926,band,.342)
      if(i===0) {
        for(let j=-5;j<=5;j++) {
          const u=j*1.365
          box(g,brass,u,-.736,1.308,1.343,.337,.546)
          plane(g,inlay,u,-.736,1.589,1.31,.325)
          dot(g,glow(0xffba44,1.6),u,-.909,1.487,.059,.067,.065)
        }
      }
      const relief=new T.PlaneGeometry(1,1,18,1)
      const pos=relief.attributes.position
      for(let j=0;j<pos.count;j++){
        const t=pos.getX(j)*2
        const upper=pos.getY(j)>0
        const r=upper?.405:.344
        const v=upper?.248+f*1.55*t**4:.036+f*.65*Math.abs(t)**5
        pos.setXYZ(j,t*w*r,h+v,.103)
      }
      relief.computeVertexNormals()
      draw(g,relief,inlay,0,0,0)
      plane(g,art.filigree,0,-.252,d*.884,w*.887,.142)
      ctx.light(x+15.7,y-.782,z+d-.18,0xff8625,4.1,6.8)
      for(const s of [-1,1]) {
        // Upturned crest built in coloured ceramic bands.
        const cap=Array.from({length:10},(_,j)=>{
          const u=j/9
          return [s*u*w*.405,h+.25+f*1.55*u**4,.046]
        })
        for(const [a,m,th] of [[0,gold,.086],[.122,jade,.08],[.234,brass,.067],[.297,cream,.038]]) {
          path(g,m,cap.map(([r,b,t])=>[r,b+a,t]),th)
        }
        for(let j=1;j<9;j++){
          const [r,a,t]=cap[j]
          dot(g,j%2?warm:gold,r,a+.124,t+.085,.084,.084,.048)
          dot(g,cream,r,a+.132,t+.122,.035)
        }
        const [r,a,t]=cap[8]
        dragon(g,r,a+.111,t+.075,s,side?.659:i===0?.82:1.064)
        if(w>6)dragon(g,s*w*.456,f*.78+.139,d*.901,s,.61)
        ctx.light(15.7+x+s*w*.315,y+.661,z+d-.84,0xffa33d,2.2,5.6)
      }
      const size=side?.27:i===3?.68:.39
      // The central pearl sits on a lotus of separately glazed petals.
      const lotus=group(g,0,h+.552,.097)
      lotus.scale.setScalar(size)
      orb(lotus,gold,0,.735,0,.497,.497,.497)
      for(let j=0;j<10;j++) {
        const petal=group(lotus,0,0,0,j*Math.PI*.2)
        dot(petal,j%2?red:brass,0,.227,.61,.226,.486,.233).rotation.x=.957
        dot(petal,gold,0,.434,.874,.151,.181,.139)
      }
      for(const s of [-1,1]) {
        const scroll=[[.151,.102],[.858,.129],[1.417,.661],[1.242,.904],[.977,.783],[1.055,.602]]
        curve(lotus,brass,scroll.map(([a,b])=>[a*s,b,0]),.103,14)
        curve(lotus,jade,scroll.map(([a,b])=>[a*s,b+.087,.045]),.042,14)
      }
    }
    box(p,brass,0,4.07,1.588,3.956,1.016,.269)
    plane(p,title,0,4.07,1.731,3.79,.914)
    for(let i=-3;i<=3;i++){
      ctx.light(15.7+i*2.21,2.63,.33,0xffad48,3.55,6.9)
      ctx.shadow(15.7+i*2.21,-.33,1.9,1.3,.67)
    }
    for(let j=0;j<3;j++) box(p,patina(0x968e82,.77,.06),0,.099+j*.149,1.609-j*.263,16.75,.172,1.693-j*.282)
    ctx.block(15.7,.25,16.8,1.487)
  }
  gate()
  temple()
  return lantern
}
