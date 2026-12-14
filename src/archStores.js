import * as T from 'three'
import {asset,surfaceImage} from './assets.js'
import {atlasCell,variation,weather} from './archFinishes.js'

// The six shop photographs are back-wall dressings. The display case, door,
// front shelving, lamps, stock, countertops and jambs have independent depth.
export function shopRooms(k) {
  const {ctx,box,draw,cylinder,orb,line,plane,glow,finish,group}=k
  const r=variation(13423)
  const map=new T.Texture()
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=ctx.mobile?2:6
  ctx.models.push(new T.ImageLoader().loadAsync(asset('architecture/shops.webp')).then(image=>{
    map.image=surfaceImage(ctx,image,1024)
    map.needsUpdate=true
  }))
  const interiors=Array.from({length:6},(_,i)=>atlasCell(i,2,3,.011))
  // Sample only the two shelves of incense, lanterns and offering vessels.
  // The temple's central bay has its own gilded inscriptions and altar.
  const incenseWalls=[.006,.375].map(left=>{
    const section=interiors[4].clone(), uv=section.attributes.uv
    for(let i=0;i<uv.count;i++)uv.setX(i,left+.239*uv.getX(i))
    return section
  })
  interiors[4]=incenseWalls[0]
  const lit=[.68,.95,1.34].map(t=>new T.MeshBasicMaterial({map,color:new T.Color().setScalar(t)}))
  const glass=new T.MeshStandardMaterial({transparent:true,opacity:.145,depthWrite:false,
    color:0x9ab6c1,metalness:.73,roughness:.096,envMapIntensity:1.32})
  const metal=finish(0xa7aaab,.33,.61),steel=finish(0x54555a,.41,.66),dark=finish(0x201b19,.63,.29)
  const paper=finish(0xe4d5bb), wood=finish(0x693824,.48,.17),oak=finish(0x8d5e3c,.48,.17)
  const warm=glow(0xffc16c,3.72),cool=glow(0xe7faff,2.25)
  const shade=new T.CylinderGeometry(.041,.168,.126,14)
  const ids=[
    2,1,0,0,5,3,2,2,3,2,3,5,0,0,0,2,
    2,5,5,2,0,1,2,5,0,3,1,0,3,2,3,4
  ]
  const notices=k.canvas(960,512,(c,w,h)=>{
    const rows=[
      ['營業中','OPEN','#b7170d'],['冷氣開放','歡迎光臨','#174f89'],
      ['今日特價','現金優惠','#ae1c08'],['禁止吸菸','NO SMOKING','#8c1e1a'],
      ['內用外帶','請先點餐','#632719'],['請 推','PUSH','#285847'],
      ['請 拉','PULL','#2b617c'],['營業時間','17:00 – 24:00','#2b3331']
    ]
    rows.forEach(([title,sub,ink],i)=>{
      const x=i%4*240,y=Math.floor(i/4)*256
      c.fillStyle=ink;c.fillRect(x,y,240,256)
      c.fillStyle=i<2?'#fff2c5':'#feecc7';c.fillRect(x+9,y+9,222,238)
      c.fillStyle=ink;c.fillRect(x+13,y+13,214,124)
      c.fillStyle='#fcf7e4';c.font='bold 74px Market';c.textAlign='center'
      c.fillText(title,x+120,y+99,198)
      c.fillStyle=ink;c.font='bold 46px Market'
      c.fillText(sub,x+120,y+207,198)
      c.fillRect(x+37,y+221,166,3)
    })
    weather(c,w,h,r,.38)
  },.72)
  const printed=Array.from({length:8},(_,i)=>atlasCell(i,4,2,.01))
  function sticker(p,n,x,y,z,w,h,tilt=0) {
    draw(p,printed[n],notices,x,y,z,w,h).rotation.z=tilt
  }
  function pendants(p,x,y,z,n,step) {
    for(let j=0;j<n;j++) {
      const u=x+(j-(n-1)*.5)*step,dy=r(-.039,.03)
      line(p,dark,[u,2.827,z],[u,y+dy,z],.009)
      draw(p,shade,j%2?dark:oak,u,y+dy,z)
      cylinder(p,warm,u,y+dy-.061,z,.164,.012)
      orb(p,warm,u,y+dy-.074,z,.04,.055,.04)
    }
  }
  function shelves(p,x,z,w,type) {
    const food=type===3||type===0
    const pack=food?[0xb94421,0xe2c172,0x3a7755,0x94573b,0xcb9412,0x6c2238]:
      [0xf4ebcf,0x6987b4,0xf8f1db,0x557a60,0xecdfba,0xc9856e]
    for(const s of [-1,1]) box(p,metal,x+s*w*.5,1.276,z,.026,2.308,.037)
    for(let j=0;j<4;j++){
      const y=.907+j*.326
      box(p,steel,x,y,z,w,.03,.314)
      box(p,paper,x,y,z+.162,w,.039,.011)
      const n=Math.ceil(w/.178)
      const ht=r(.134,.244)
      for(let i=0;i<n;i++) {
        const u=x-w*.5+w*(i+.5)/n
        const h=ht*r(.783,1.136)
        const wrapper=pack[Math.floor((i+j*2)/2)%pack.length]
        if(food&&j%2===1) {
          cylinder(p,wrapper,u,y+h*.5+.019,z,.068,h)
          cylinder(p,metal,u,y+h+.021,z,.069,.015)
        } else box(p,wrapper,u,y+h*.5+.019,z,w/n*.87,h,.141)
        box(p,i%3?paper:dark,u,y+.074,z+.073,w/n*.69,.039,.009)
      }
    }
    box(p,cool,x,2.209,z,w,.028,.062)
  }
  const backsplash=k.canvas(384,512,(c,w,h)=>{
    c.fillStyle='#776e64';c.fillRect(0,0,w,h)
    for(let i=0;i<6;i++)for(let j=0;j<8;j++){
      const tone=178+((i*31+j*17)%34)
      c.fillStyle='rgb('+tone+','+(tone-5)+','+(tone-24)+')'
      c.fillRect(i*64+1,j*64+1,62,62)
      c.fillStyle='#fff6de79';c.fillRect(i*64+1,j*64+1,62,2)
    }
    weather(c,w,h,variation(1922),.61)
  },0)
  backsplash.bumpMap=backsplash.map;backsplash.bumpScale=.013;backsplash.roughness=.334
  const floorTile=k.canvas(512,192,(c,w,h)=>{
    c.fillStyle='#4a4845';c.fillRect(0,0,w,h)
    for(let i=0;i<16;i++)for(let j=0;j<6;j++){
      const tone=136+((i*13+j*39)%37)
      c.fillStyle='rgb('+tone+','+(tone-4)+','+(tone-9)+')'
      c.fillRect(i*32+.4,j*32+.4,31,31)
    }
    weather(c,w,h,variation(753),.45)
  },0)
  floorTile.roughness=.321
  const bowl=new T.CylinderGeometry(.141,.076,.097,14)
  function tableSetting(p,x,z,len) {
    // A formica table waiting for the next party.
    const table=group(p,x,.855,z)
    const tray=finish(0x962416,.38,.15), sauce=finish(0x3c1c13,.19,.24)
    box(table,tray,-len*.17,.024,-.091,.41,.038,.22)
    for(let j=-1;j<=1;j++) {
      const u=-len*.17+j*.116
      cylinder(table,j===1?paper:sauce,u,.124,-.101,.046,.164)
      cylinder(table,j===0?dark:tray,u,.219,-.101,.049,.042)
      cylinder(table,tray,u,.248,-.101,.017,.033)
    }
    const u=len*.271
    box(table,wood,u,.067,-.126,.244,.137,.172)
    box(table,paper,u,.139,-.126,.222,.009,.152)
    box(table,paper,u,.177,-.126,.129,.079,.008).rotation.x=.217
    cylinder(table,metal,.085,.083,-.105,.073,.169)
    for(let j=0;j<12;j++){
      const dx=.042*Math.cos(j*2.36),dz=.049*Math.sin(j*2.36)
      line(table,oak,[.085+dx,.089,-.105+dz],[.085+dx*1.45,.263+.018*(j%3),-.105+dz*1.41],.005)
    }
    for(const side of [-1,1]){
      const dx=len*.29*side
      const seat=group(p,x+dx,0,z+.391)
      box(seat,wood,0,.529,0,.371,.064,.342)
      for(const t of [-1,1]){
        line(seat,metal,[t*.162,.132,-.151],[t*.162,.513,-.123],.017)
        line(seat,metal,[t*.162,.132,.166],[t*.162,1.03,.144],.017)
      }
      box(seat,wood,0,.923,.148,.34,.108,.039)
      line(seat,metal,[-.162,1.03,.144],[.162,1.03,.144],.017)
      draw(table,bowl,paper,dx,.052,.116)
      cylinder(table,dark,dx,.104,.116,.127,.008)
      for(const d of [-1,1])line(table,wood,[dx-.149,.112,.069+d*.009],[dx+.096,.112,.167+d*.009],.005)
    }
  }
  function room(p,x,w,index,detailed,depth) {
    const type=ids[index], hot=type===0||type===2||type===4
    const color=hot?0xffc080:0xd9edff
    const interior=group(p,x)
    const width=w-.393,half=width*.5,z=-depth
    const side=hot?wood:steel
    const base=hot?oak:finish(0xbcb6a9)
    const door=width*.168
    // Recessed ceiling and returns meet the rear artwork. Cabinetry in the
    // returns remains visible at grazing angles from the walkable lanes.
    box(interior,base,0,.062,-depth*.5,width,.117,depth)
    box(interior,dark,0,2.817,-depth*.5,width,.124,depth)
    if(detailed) {
      plane(interior,floorTile,0,.126,-depth*.5,width,depth).rotation.x=-Math.PI*.5
      box(interior,dark,0,.133,-.36,door*1.768,.017,.62)
    }
    draw(interior,interiors[type],lit[index%3],0,1.428,z+.016,width,2.686)
    for(const s of [-1,1]) {
      box(interior,base,s*half,1.475,-depth*.5,.049,2.829,depth)
      box(interior,side,0,s>0?.172:2.661,z+.05,width,.058,.049)
      box(interior,metal,s*(half-.044),1.44,.044,.046,2.74,.084)
      box(interior,steel,s*door,1.44,.024,.048,2.718,.063)
      box(interior,side,s*(half-.125),.262,-depth*.5,.185,.223,depth)
      if(depth>1){
        const aisle=group(interior,s*(half-.038),1.454,-depth*.5,-s*Math.PI/2)
        const section=interiors[type].clone(),uv=section.attributes.uv
        const edge=type%2*.5+.004+(s>0?.314:0)
        if(type!==4)for(let j=0;j<uv.count;j++)uv.setX(j,edge+(j%2)*.181)
        if(type===2){
          plane(aisle,backsplash,0,0,.004,depth-.025,2.598)
          for(const y of [.17,.613])box(aisle,steel,0,y,.046,depth-.055,.026,.032)
        }else draw(aisle,section,lit[0],0,0,0,depth-.025,2.598)
      }
    }
    box(interior,steel,0,2.303,.039,width,.069,.067)
    box(interior,metal,0,.187,.048,width,.093,.082)
    box(interior,dark,0,2.746,.15,width,.118,.48)
    box(interior,hot?warm:cool,0,2.678,.271,width-.318,.036,.068)
    if(hot)pendants(interior,0,2.231,-depth*.45,width>4.1?3:2,width*.288)
    else for(let i=0;i<2;i++)box(interior,cool,0,2.681,-.512-i*depth*.36,width*.64,.046,.061)
    // Narrow hinged door and heavy polished steel pull.
    const opening=group(interior,-door,0,.057,index%3===1?.413:.081)
    box(opening,metal,door*2,1.23,0,.047,2.068,.038)
    box(opening,metal,door,2.255,0,door*2,.027,.044)
    box(opening,metal,door,.219,0,door*2,.049,.045)
    line(opening,metal,[door*2-.097,.875,.071],[door*2-.097,1.347,.071],.017)
    for(const y of [.887,1.335])line(opening,metal,[door*2-.097,y,.071],[door*2-.097,y,0],.017)
    sticker(opening,index%2?5:6,door*2-.142,1.467,.011,.117,.109)
    if(detailed||Math.abs(p.position.z)<1.5) {
      plane(opening,glass,door,1.231,0,door*2-.041,1.984)
      for(const s of [-1,1])plane(interior,glass,s*(door+half)*.5,1.232,.047,half-door-.042,1.984)
      const offset=(half+door)*.5
      const len=half-door-.086
      const counter=-.37
      box(interior,base,-offset,.551,counter,len,.857,.56)
      box(interior,metal,-offset,.991,counter,len+.056,.057,.59)
      box(interior,side,-offset,.872,counter+.297,len,.063,.031)
      for(const s of [-1,1])box(interior,side,-offset+s*(len*.5-.029),.562,counter+.292,.041,.787,.067)
      if(type===2||type===0){
        for(let j=0;j<4;j++){
          cylinder(interior,paper,-offset-.258,1.049+j*.046,counter,.135,.054)
          cylinder(interior,steel,-offset-.258,1.079+j*.046,counter,.137,.009)
        }
        cylinder(interior,metal,-offset+.09,1.131,counter,.102,.206)
        for(let i=0;i<11;i++)line(interior,oak,[-offset+.063+r(-.03,.03),1.167,counter],
          [-offset+.062+r(-.091,.085),1.328+r(0,.053),counter+r(-.073,.082)],.006)
        cylinder(interior,wood,-offset+.318,1.117,counter,.063,.189)
        cylinder(interior,0x931e15,-offset+.318,1.223,counter,.035,.049)
      } else {
        box(interior,dark,-offset,1.06,counter,.366,.084,.205)
        box(interior,steel,-offset,1.179,counter,.054,.153,.048)
        box(interior,dark,-offset,1.294,counter,.421,.273,.062).rotation.x=.137
      }
      if(type!==2&&type!==5) shelves(interior,offset,-depth*.46,len*.874,type)
      else {
        const table=type===2?finish(0xd6aa6f,.35,.13):wood
        box(interior,table,offset,.823,-depth*.432,len,.064,.567)
        for(const s of [-1,1])box(interior,steel,offset+s*(len*.5-.044),.47,-depth*.432,.059,.694,.48)
        if(type===2&&depth>1)tableSetting(interior,offset,-depth*.432,len)
        else for(let i=0;i<3;i++) {
          const u=offset+(i-1)*len*.27
          if(type===2) cylinder(interior,paper,u,.943,-depth*.435,.098,.184)
          else box(interior,oak,u,.955,-depth*.43,len*.23,.163,.291)
        }
      }
      sticker(interior,type===2?4:type===5?2:index%2,offset,1.668,.053,.476,.399,r(-.044,.044))
      sticker(interior,index%2?7:3,-door-.246,1.541,.056,.254,.243)
    }
    const phi=p.rotation.y
    const cx=p.position.x+x*Math.cos(phi)-Math.sin(phi)*depth*.39
    const cz=p.position.z-x*Math.sin(phi)-Math.cos(phi)*depth*.39
    ctx.light(cx,2.134,cz,color,2.65,3.2)
  }
  return {room,incenseWalls,shrineLight:lit[2]}
}
