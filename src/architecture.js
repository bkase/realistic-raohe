import * as T from 'three'
import { shopRooms } from './archStores.js'
import { surfaceMaps, serviceFronts, apartmentWindows } from './archFinishes.js'
import { architectureTools } from './archTools.js'
import { monuments } from './temple.js'
import { streetMaterials, lightBoxes, shops } from './archSurfaces.js'

export function buildArchitecture(ctx) {
  const k=architectureTools(ctx)
  const {random,choose,group,box,line,curve,draw,plane,dot,orb,glow,finish,cylinder}=k
  k.patina=surfaceMaps(k)
  k.shops=shopRooms(k)
  const {room}=k.shops, {shutter,entry}=serviceFronts(k)
  const windowInterior=apartmentWindows(k)
  const lantern=monuments(k)
  const city=group(ctx.world)
  const {tiles,condenser}=streetMaterials(k)
  const signs=lightBoxes(k)
  const black=finish(0x211d1c,.64,.22), cable=finish(0x13161b,.76,.15),
    stainless=finish(0xa8a69f,.41,.68), rusty=k.patina(0x985e44,.75,.28),
    cast=finish(0x474e51,.54,.43), brass=finish(0x97714c,.52,.43),
    faded=finish(0xa19b8f), lacquer=finish(0x89251e,.46,.18),
    concrete=k.patina(0x968978,.94,.04), sheetMetal=k.patina(0x7e817f,.61,.48),
    dirtyWhite=k.patina(0xdbd7c4,.79,.17),
    tube=glow(0xdfffff,2.8), tungsten=glow(0xffc570,2.42)
  const colors=[0x8f8579,0x645751,0xa8a899,0x6b766e,0x82625c,0xbab2a5,0x8f8d83,0x684c41,0xaca598]
  const weathered=colors.map((color,i)=>{
    const m=tiles[i%3].clone()
    m.color.set(color)
    return m
  })

  // Outdoor condensers, a flex line, and slotted steel mounting brackets.
  function compressor(p,x,y,z) {
    box(p,dirtyWhite,x,y,z+.185,.875,.589,.376)
    plane(p,condenser,x,y,z+.379,.851,.57)
    for(const s of [-1,1]) {
      const u=x+s*.324
      box(p,rusty,u,y-.32,z+.2,.054,.049,.469)
      line(p,cast,[u,y-.341,z+.362],[u,y-.613,z],.036,true)
    }
    curve(p,faded,[[x+.43,y-.13,z+.12],[x+.54,y-.13,z+.08],[x+.564,y-.67,z+.075],[x+.152,y-.72,z+.07],[x+.142,y-.569,z]],.026,11)
  }

  function windowBay(p,x,y,w,balcony,bars,ac,detail) {
    const dim=random()<.69
    const frame=choose([stainless,cast,cast,rusty,black])
    const h=balcony?1.93:1.43
    const z=balcony?.389:.018
    box(p,black,x,y,z*.47,w+.164,h+.173,z+.078)
    windowInterior(p,x,y,z+.066,w,h,dim)
    for(const s of [-1,1]) {
      box(p,frame,x+s*w*.5,y,z+.089,.052,h+.12,.081)
      box(p,frame,x,y+s*h*.5,z+.09,w+.073,.054,.076)
    }
    box(p,frame,x,y,z+.088,.06,h,.053)
    box(p,frame,x,y+h*.246,z+.085,w,.045,.039)
    if(balcony || bars){
      const zz=z+.338
      const base=y-h*.51-.095
      box(p,balcony?concrete:frame,x,base,zz*.5,w+.28,.126,zz+.115)
      box(p,sheetMetal,x,y+h*.54+.094,zz*.5,w+.24,.068,zz+.133).rotation.x=.067
      if(detail) {
        const n=Math.round(w/.178)
        for(let i=0;i<=n;i++) {
          const u=x+(i/n-.5)*(w+.129)
          box(p,frame,u,y,zz,.018,h+.217,.019)
        }
        for(let i=0;i<=4;i++){
          const v=base+.1+(h+.176)*i*.246
          box(p,frame,x,v,zz,w+.164,.024,.026)
          if(i%2===0) for(const s of [-1,1])box(p,frame,x+s*(w*.5+.075),v,zz*.5,.028,.027,zz)
        }
        if(balcony && random()<.32) {
          line(p,cable,[x-w*.5,y+.412,zz-.12],[x+w*.5,y+.412,zz-.12],.01)
          for(let i=0;i<3;i++) {
            const item=box(p,choose([faded,cast,lacquer,0x46607b]),x+(i-1)*.413,y+.088,zz-.115,.365,.65,.028)
            item.rotation.z=random(-.075,.093)
          }
        }
      }
    }
    if(ac)compressor(p,x+w*.22,y-h*.5-.427,z*.544)
  }

  function shopOpening(p,x,w,index,shut,details=true) {
    const shade=choose([concrete,dirtyWhite,cast,0x6f5248])
    const center=1.46
    const depth=Math.abs(p.position.x)<6.6 && p.position.z> -5?.738:1.937
    box(p,shade,x,center,-depth-.084,w,center*2,.156)
    for(const s of [-1,1]){
      box(p,shade,x+s*(w*.5-.115),center,-.15,.24,center*2,.424)
      box(p,cast,x+s*(w*.5-.206),center,.087,.059,center*2,.093)
    }
    if(shut){
      shutter(p,x,1.39,.01,w-.432,2.78,index===13?2:null)
    }else room(p,x,w,index,details,depth)
    const h=random(.757,1.016)
    box(p,black,x,3.301,.188,w-.099,h+.078,.463)
    signs.horizontal(p,index,x,3.301,.424,w-.152,h,shut?0:choose([1,2,2,3]))
    for(const s of [-1,1]) {
      box(p,stainless,x,3.301+s*h*.511,.433,w-.103,.024,.079)
      box(p,cast,x+s*(w*.5-.051),3.301,.449,.044,h+.083,.124)
    }
  }

  // Fronts are modelled in local +Z; first-floor bars project over the canopies.
  function building(x,z,rot,w,storeys,shopId,depth,details=true,shut=false) {
    const p=group(city,x,0,z,rot)
    const mat=choose(weathered)
    const floor=random(2.73,3.04), h=3.866+storeys*floor
    const dx=Math.sin(rot), dz=Math.cos(rot)
    const perpendicular=Math.abs(dx)>.5
    const widthX=perpendicular?depth:w, widthZ=perpendicular?w:depth
    const bx=x-dx*depth*.5,bz=z-dz*depth*.5
    ctx.block(bx,bz,widthX,widthZ)
    ctx.shelter(bx,bz,widthX,widthZ,h)
    box(p,mat,0,1.962,-1.44-depth*.5,w,3.92,depth-1.254)
    box(p,mat,0,h*.5+1.891,-depth*.5,w,h-3.782,depth)
    const gates=w>7.32?2:1
    for(let i=0;i<gates;i++) {
      const u=w/gates*(i+.5)-w*.5
      const id=(shopId+i*13)%shops.length
      shopOpening(p,u,w/gates,id,shut || (Math.abs(z)>2 && random()<.113),details)
      const px=x+u*dz, pz=z-u*dx
      if(!shut) {
        ctx.light(px+.823*dx,3.165,pz+.823*dz,signs.tint(id),1.98,4.6)
        ctx.light(px+.672*dx,2.211,pz+.672*dz,choose([0xc5deff,0xffc77d,0xffd9bc]),1.39,4.1)
      }
      ctx.shadow(px,pz,perpendicular?1.58:w/gates,perpendicular?w/gates:1.58,.65)
    }
    const bays=Math.max(2,Math.round(w/2.76))
    const full=details && random()<.48
    const fascia=choose([concrete,sheetMetal,faded,rusty])
    for(let j=0;j<storeys;j++){
      const v=3.82+j*floor
      const balcony=j===0?random()<.56:full&&random()<.76
      const bars=details&&random()<.65
      box(p,fascia,0,v+.049,.052,w+.032,.121,.204)
      for(let i=0;i<bays;i++) {
        const u=w*((i+.5)/bays-.5)
        windowBay(p,u,v+floor*.55,w/bays-.476,balcony,bars,details&&random()<.384,details)
      }
      if(details&&random()<.3){
        // Irregular corrugated metal sunshades.
        const reach=random(.62,1.213)
        const cover=choose([sheetMetal,0x5a7879,0x6d4944,0x3f5552,0x545861])
        const u=random(-.105,.105)
        box(p,cover,u,v+floor-.133,reach*.5,w-.212,.065,reach).rotation.x=.188
        const n=Math.round(w/.19)
        for(let i=0;i<=n;i++){
          const a=u+(w-.256)*(i/n-.5)
          line(p,cover,[a,v+floor+.04,0],[a,v+floor-.195,reach],.033,true)
        }
        for(const s of [-1,1]){
          const a=u+s*(w*.5-.26)
          line(p,rusty,[a,v+floor-.192,reach-.042],[a,v+floor-.876,0],.035,true)
        }
      }
    }
    // Stained edge pilasters and external drainage.
    for(const s of [-1,1]) {
      const u=s*(w*.5-.098)
      box(p,mat,u,h*.5+1.922,.052,.2,h-3.844,.112)
      if(details && (s===1 || random()<.47)) {
        const pipe=choose([rusty,faded,sheetMetal])
        cylinder(p,pipe,u,h*.5+1.775,.227,.058,h-3.52)
        for(let j=0;j<storeys;j++) cylinder(p,cast,u,4.156+j*floor,.227,.078,.112)
        curve(p,pipe,[[u,3.786,.227],[u,3.542,.223],[u-s*.235,3.325,.064],[u-s*.247,2.673,-.008]],.041,8)
      }
    }
    box(p,concrete,0,h+.134,-.043,w+.146,.277,.498)
    box(p,sheetMetal,0,h+.288,-.025,w+.166,.037,.608)
    if(random()<.66){
      const u=random(-w*.27,w*.27)
      const tank=finish(0x868980,.36,.69)
      const rooftop=group(p,u,h+.497,-1.217)
      cylinder(rooftop,tank,0,.934,0,.805,1.779)
      for(let j=0;j<=4;j++)cylinder(rooftop,cast,0,.067+.42*j,0,.833,.05)
      orb(rooftop,tank,0,1.833,0,.81,.155,.822)
      line(rooftop,sheetMetal,[.741,.128,.071],[.746,-.493,.543],.054)
    }
    if(random()<.61){
      const u=random(-w*.351,w*.351)
      cylinder(p,cast,u,h+1.269,-.53,.028,2.63)
      for(let j=0;j<5;j++)box(p,cast,u,h+2.52-j*.152,-.53,.858+.104*j,.021,.022)
    }
    return p
  }

  function blade(x,z,id,base,height,width,br,side,reach=1.7,angle=0) {
    const p=group(city,x,base+height*.5,z,angle)
    const border=choose([cast,black,rusty,stainless])
    const d=random(.168,.361)
    box(p,border,0,0,0,width+.109,height+.102,d)
    for(const s of [-1,1]) {
      signs.vertical(p,id,0,0,s*(d*.5+.004),width,height,br,s===1?0:Math.PI)
      for(const d0 of [-1,1]) {
        box(p,stainless,s*(width*.5+.018),0,d0*d*.5,.035,height+.047,.031)
        box(p,border,0,s*(height*.5+.013),d0*d*.5,width+.051,.035,.034)
      }
      const y=s*(height*.5-.368)
      box(p,cast,side*reach*.5,y,0,reach,.065,.081)
      line(p,rusty,[side*.5*width,y,0],[side*reach,y-.487,-.164],.044,true)
      if(z>0) {
        line(p,cast,[side*reach,y,0],[side*reach,y,-z-.21],.061,true)
        line(p,rusty,[side*reach,y,0],[side*reach,y-.539,-z-.21],.043,true)
      }
      ctx.light(x,base+height*.5+s*height*.233,z+.4*s,signs.tint(id),[.54,.81,1.82,2.71,3.25][br],5.77)
    }
    const neon={1:0x14e990,4:0xff5f99,7:0xff6238,8:0x61ceff,10:0x42bfef,17:0xee5eae,26:0x65cbff}
    if(neon[id]){
      const tint=neon[id],wire=glow(tint,2.78)
      for(const sign of [-1,1]) {
        const t=sign*(d*.5+.026)
        for(const i of [-1,1]){
          const u=i*(width*.5+.019)
          line(p,wire,[u,-height*.5,t],[u,height*.5,t],.014)
          line(p,wire,[-width*.5,i*height*.5,t],[width*.5,i*height*.5,t],.014)
        }
      }
      ctx.light(x,base,z,tint,2.9,4.6)
    }
    if(id%3===1 || id===5){
      box(p,black,0,-height*.5-.147,0,width+.144,.247,d+.022)
      for(const dir of [-1,1])box(p,tube,0,-height*.5-.143,(d*.5+.018)*dir,width-.033,.034,.024)
    }
  }

  function market() {
    // Lots are divided independently on each side, preserving two cross alleys.
    const streetBlocks=[[.25,-19.48],[-23.54,-42.86],[-46.94,-68.223]]
    for(const side of [-1,1]) {
      let j=0
      for(const [start,end] of streetBlocks) {
        const slices=side<0?[.29,.402,.308]:[.281,.336,.383]
        let z=start
        for(const f of slices){
          const w=(start-end)*f
          const gap=j===0?0:random(-.034,.586)
          const x=side*(5.718+gap)
          const id=(side===1?[5,1,2,7,12,4,11,9,16]:[22,3,25,13,15,21,23,6,18])[j]
          const special=side===1&&j===0
          const floors=special?1:j===0?5:choose([2,3,3,4,5])
          // The restaurant turns the corner onto Bade Road. Its rear wall
          // must clear the first longitudinal shop and its display case.
          const setback=side===-1&&j===0?2.152:0
          building(x,z-(w+setback)*.5,-side*Math.PI*.5,w-setback,floors,id,special?1.61:random(9.8,12.69))
          z-=w
          j++
        }
      }
      // Closest projecting shop signs mimic the mobile shop and jeweller on Bade Rd.
      if(side===1) {
        blade(6.251,.638,5,5.085,3.37,1.011,3,1,1.145)
        blade(4.566,-5.417,1,4.037,4.45,1.087,2,1,1.69)
        blade(3.751,-8.686,2,5.628,5.559,.933,1,1,2.523)
      } else {
        blade(-6.48,1.29,0,4.83,4.383,1.203,2,-1,2.345)
        blade(-4.497,-3.646,4,6.633,4.559,1.065,2,-1,1.72)
        blade(-3.704,-7.335,3,4.248,5.96,.963,3,-1,2.448)
      }
      let z=-10.825+(side===1?-1.156:.312)
      for(let i=0;i<13;i++) {
        const id=6+((i*7+(side===1?12:0))%26)
        const x=side*random(3.18,4.576)
        const w=random(.73,1.196)
        const h=w*shops[id][0].length*random(.802,1.052)
        blade(x,z,id,random(3.719,5.211),h,w,choose([1,2,2,2,3,3,4]),side,6.24-Math.abs(x),random(-.08,.085))
        z-=random(3.55,4.594)
        if(Math.abs(z+21.5)<2.1)z=-23.986
        if(Math.abs(z+44.9)<2.1)z=-47.334
      }
    }
    const corner=group(city,6.528,0,.34)
    box(corner,cast,0,3.886,.188,1.661,1.022,.373)
    signs.horizontal(corner,5,0,3.886,.384,1.612,.926,3)
    box(corner,sheetMetal,0,1.679,.117,1.591,3.357,.372)
    shutter(corner,0,1.688,.351,1.492,3.29,0)
    for(const dir of [-1,1]){
      box(corner,cast,dir*.799,2.211,.32,.067,4.401,.11)
      box(corner,cast,dir*.732,6.258,.034,.079,4.34,.087)
      for(let j=0;j<4;j++)box(corner,cast,dir*.742,4.745+j*.994,-.253,.083,.077,.654)
    }
    ctx.block(6.528,.286,1.63,.752)
    ctx.light(6.412,3.86,1.087,0xffb33d,1.61,4.2)
    const street=building(-9.634,.329,0,6.753,5,22,7.595,true)
    box(city,weathered[3],-5.993,7.686,-.791,.593,15.371,2.227)
    box(city,cast,-5.995,3.779,.347,.619,.18,.094)
    ctx.block(-5.993,-.791,.593,2.227)
    // Additional shallow canopies facing out across the intersection.
    box(street,0x315043,0,2.762,.923,6.691,.122,2.113).rotation.x=.132
    box(street,0x395847,0,2.543,1.969,6.724,.255,.082)
    for(let i=-8;i<=8;i++){
      const u=i*.388
      line(street,cast,[u,2.929,0],[u,2.651,1.985],.024)
    }
    ctx.shelter(-9.634,1.366,6.721,2.093,2.752)
    blade(-10.423,1.307,25,4.125,3.825,1.198,2,-1,1.308,-.054)
    for(const side of [-1,1]) {
      if(side===-1)building(-16.71,.251,0,7.375,3,11,7.298,false)
      // Short service roads have a line of doors and unlit shuttered shops.
      for(const [n,z] of [-21.5,-44.9].entries()) {
        const u=side*11.949
        for(const dir of [-1,1]) {
          const edge=z-dir*2.053
          const frontage=group(city,u,0,edge,dir===1?0:Math.PI)
          box(frontage,choose(weathered),0,6,-.285,12.28,12,.414)
          for(let j=-1;j<=1;j++){
            const x=j*3.811
            if(j===0) {
              box(frontage,black,x,1.152,0,1.389,2.296,.135)
              box(frontage,0x394643,x,1.077,.077,1.107,2.056,.044)
              for(let i=-3;i<=3;i++)box(frontage,cast,x+i*.135,1.488,.134,.023,.922,.031)
              box(frontage,tube,x,2.496,.233,.657,.059,.106)
              entry(frontage,n*2+(side===dir?1:0),dir)
              ctx.light(u,2.384,edge+dir*.551,n===0?0x81ceb9:0xffaa65,1.77,5.44)
            } else {
              box(frontage,rusty,x,1.313,-.006,3.3,2.634,.152)
              shutter(frontage,x,1.323,.104,3.16,2.546)
              compressor(frontage,x+.84,3.226,.024)
            }
            cylinder(frontage,cast,x-1.688,4.3,.202,.076,8.59)
            for(let i=0;i<2;i++)windowBay(frontage,x,4.95+2.765*i,2.018,false,true,false,true)
          }
          curve(frontage,cable,[[-5.843,3.846,.344],[-3.147,3.548,.216],[.98,3.296,.485],[5.94,4.366,.139]],.031,18)
          ctx.block(u,edge-dir*.186,12.266,.34)
        }
        building(18.23*side,z,-side*Math.PI/2,4.106,3,13+n,4.273,false,true)
      }
    }
    // End of the street, and shops across Bade Road behind the player.
    for(let j=-3;j<=3;j++) {
      building(j*6.91,18.985+random(0,.33),Math.PI,6.912,choose([2,3,4,4]),(j+3)*4+2,8.064,false)
      if(Math.abs(j)<=2)building(j*6.91,-71.548,0,6.912,choose([2,3,4]),(j+3)*4,7.461,false)
    }
    // A pedestrian direction sign and its steel pole.
    const pedestrian= k.canvas(192,512,(c,w,h)=>{
      c.fillStyle='#a61118';c.fillRect(0,0,w,h)
      c.textAlign='center'; c.fillStyle='#fff6d7';c.font='bold 78px Market'
      for(let i=0;i<4;i++) {
        c.fillText('徒步區內'[i],141,92+104*i);c.fillText('禁止停車'[i],52,92+104*i)
      }
      c.fillRect(0,446,w,66);c.fillStyle='#16181b';c.font='bold 37px sans-serif'
      c.fillText('16:00–24:00',w/2,495,184)
    },.53)
    const u=-4.91,z=.878
    cylinder(city,stainless,u,1.816,z,.051,3.633)
    box(city,stainless,u,2.537,z,.563,1.386,.066)
    plane(city,pedestrian,u,2.537,z+.038,.529,1.351)
    const badge=new T.CylinderGeometry(.441,.441,.076,32)
    const sign=draw(city,badge,finish(0xb41316,.4,.29),u,3.721,z)
    sign.rotation.x=Math.PI/2
    box(city,dirtyWhite,u,3.721,z+.043,.639,.162,.019)
    ctx.block(u,z,.161,.153)
  }

  function towers() {
    // Receding office towers and their mostly dark windows.
    for(const [x,z,w,h] of [[11.45,-7.32,9.74,26.82],[-15.17,-29.55,8.941,24.778],[-3.717,-79.591,14.68,32.48],[-26.155,-5.719,9.82,18.28],[28.11,-6.537,8.71,21.8],[3.941,29.5,12.25,28.87]]) {
      const tower=group(city,x,0,z)
      box(tower,weathered[7],0,h*.5,-5.823,w,h,11.646)
      for(let dx of [-.38,-.19,0,.19,.38]) {
        const u=w*dx
        box(tower,0x716960,u-w*.086,h*.5,.015,.213,h,.529)
        for(let y=4.377;y<h-1.82;y+=2.644) {
          box(tower,black,u,y,.041,w*.15,1.85,.176)
          windowInterior(tower,u,y,.136,w*.14,1.78,random()>.243)
          box(tower,cast,u,y,.151,.053,1.809,.059)
          box(tower,cast,u,y+.488,.151,w*.14,.038,.064)
          box(tower,0x535458,u,y-.984,.125,w*.173,.221,.638)
        }
      }
      for(const side of [-1,1]){
        box(tower,0x656261,side*(w*.5-.203),h*.5,.203,.438,h,.565)
        box(tower,tungsten,side*(w*.5-.203),h-.24,.504,.189,.482,.074)
        box(tower,0x57585b,side*w*.362,h+.423,-2.453,w*.278,.865,5.794)
        box(tower,tungsten,side*w*.362,h+.821,.478,w*.292,.092,.131)
        box(tower,0x645f58,side*w*.507,h-.278,-5.654,.27,.492,11.73)
      }
      box(tower,tungsten,0,h,.305,w,.122,.133)
      box(tower,0x797670,0,h+1.008,-2.72,w*.429,2.019,6.03)
      box(tower,tungsten,0,h+1.778,.359,w*.456,.089,.252)
      dot(tower,glow(0xff1308,2.1),0,h+2.284,.199,.106)
    }
  }

  function overhead() {
    // Independent slack in each conductor and later service drops.
    for(const s of [-1,1]) {
      for(let j=0;j<5;j++) {
        const x=s*random(3.984,5.241),y=random(4.35,8.621)
        for(let i=0;i<5;i++) {
          const z=-i*13.411
          curve(city,cable,[[x,y,z],[x+s*.061,y-random(.31,.921),z-6.476],[x,y,z-13.411]],random(.011,.029),11)
          if(j<2)line(city,cast,[x,y,z],[s*6.258,y+.138,z],.036,true)
        }
      }
    }
    for(let i=0;i<21;i++) {
      const z=random(-65.55,-1.868),y=random(5.6,12.46)
      const sag=random(.76,1.791), drift=random(-3.246,3.246)
      for(let j=0;j<random(1.6,4.51);j++){
        const slack=sag+random(-.246,.288)
        curve(city,cable,[[-5.802,y+j*.084,z],[0,y-slack+j*.071,z+drift*.548],[5.819,y-.521+j*.095,z+drift]],random(.009,.023),12)
      }
    }
    // Sporadic strings rather than a uniform decorative canopy.
    for(const [n,z] of [-3.66,-13.48,-26.82,-38.48,-51.85,-63.72].entries()) {
      const height=random(4.26,4.884),sag=random(.45,.814)
      const pts=[]
      for(let i=0;i<=14;i++) {
        const x=(i-7)*.814, y=height-sag*(1-(i/7-1)**2)
        const dz=z+.098*i
        pts.push([x,y,dz])
        if(i>0&&i<14&&i%2===0&&n%3!==1) {
          const s=random(.267,.43)
          lantern(city,x,y-s*.779,dz,s)
          line(city,cable,[x,y,dz],[x,y-s*.387,dz],.013)
          if(i%4===0)ctx.light(x,y-.41,dz,0xff3d11,.93,3.12)
        } else {
          line(city,black,[x,y,dz],[x,y-.103,dz],.02)
          dot(city,n%2?tube:tungsten,x,y-.139,dz,.044,.064,.044)
        }
      }
      k.path(city,cable,pts,.019)
    }
    for(const s of [-1,1]) {
      const pole=s<0?-13.6:19.8
      const p=group(city,pole,0,4.223)
      cylinder(p,cast,0,4.27,0,.095,8.54)
      ctx.block(pole,4.223,.272,.272)
      curve(p,cast,[[0,7.641,0],[0,8.198,.41],[0,8.421,1.668],[0,8.423,2.242]],.075)
      box(p,cast,0,8.438,2.243,.498,.149,1.376)
      box(p,tube,0,8.35,2.244,.446,.031,1.328)
      ctx.light(pole,8.11,6.473,0xffebbf,5.46,10.4)
      for(let i=0;i<4;i++)curve(city,cable,[[pole,7.94-i*.103,4.223],[s*10.8,7.487-i*.119,11.296],[s*8.48,8.477-i*.119,19]],.021,13)
    }
    // Two generations of street lamps at the crossing. The older left lamp
    // gives the awning an amber edge, the replacement LED casts colder light.
    for(const s of [-1,1]){
      const x=s<0?-6.69:6.92,z=9.12+s*.29,y=s<0?5.72:6.05
      const base=group(city,x,0,z)
      cylinder(base,cast,0,y/2,0,.077,y)
      cylinder(base,black,0,.272,0,.116,.544)
      for(let j=0;j<6;j++)cylinder(base,j%2?0xca8d25:0x242221,0,.612+.156*j,0,.079,.154)
      curve(base,cast,[[0,y-.64,0],[-s*.3,y-.06,0],[-s*.97,y+.14,0],[-s*2.67,y+.14,0]],.054,16)
      line(base,cast,[0,y-.793,0],[-1.68*s,y+.139,0],.018)
      box(base,0x4a4f50,-s*2.74,y+.08,0,1.063,.169,.446)
      const color=s<0?0xffd0a0:0xc4e3ff
      box(base,glow(color,10.),-s*2.74,y-.012,0,.889,.037,.369)
      ctx.light(x-s*2.74,y-.19,z,color,s<0?16.5:19.2,11,true)
      ctx.block(x,z,.25,.25)
    }
  }
  market()
  overhead()
  towers()
  // Close the horizon along the crossing road, beyond the walkable plaza.
  for(const side of [-1,1]) {
    for(let j=0;j<2;j++){
      building(side*(27.95+j*7.73),-.272+j*.529,0,7.748,3+j,side===1?11+j:24+j,7.381,false)
      building(side*39.32,4.712+j*9.445,-side*Math.PI/2,9.46,2+j,j*6+3,4.75,false)
    }
    const pole=side>0?19.8:-13.6
    for(let j=0;j<3;j++) {
      curve(city,cable,[[pole,7.914-.144*j,4.223],[side*27.372,6.037-.276*j,3.918],[side*39.841,7.678-j*.114,4.093]],.024,18)
    }
  }
}
