import * as T from 'three'
import {architectureTools} from './archTools.js'

// A second layer of sheeting tied between shutters and island stalls. The
// reinforced edges dip less than the middle, where a pocket of rain collects.
export function rainSheets(ctx) {
  const {random,group,draw,line,finish,orb,canvas}=architectureTools(ctx)
  const cord=finish(0x292326,.84),clip=finish(0x88867b,.31,.72)
  const fabric=canvas(512,512,(g,w,h)=>{
    g.fillStyle='#e4e2df';g.fillRect(0,0,w,h)
    for(let i=0;i<8500;i++){
      g.fillStyle=i%2?'#55493812':'#b3aea829'
      g.fillRect(random()*w,random()*h,random()*27,random()*2.5)
    }
    for(let i=0;i<=4;i++){
      g.fillStyle='#a5a0997a';g.fillRect(i*128,0,3,h)
      g.fillStyle='#ffffff78';g.fillRect(i*128+3,0,2,h)
    }
    g.lineWidth=12;g.strokeStyle='#c2b9b5';g.strokeRect(0,0,w,h)
    for(let i=0;i<1600;i++){
      const x=random()*w,y=random()*h,r=.7+2.3*random()**5
      g.fillStyle='#fefcf2ad';g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()
      g.fillStyle='#5a667044';g.beginPath();g.arc(x,y+1,r*.8,0,Math.PI*2);g.fill()
    }
  },0).map
  for(const [side,z,w,length,top,col,clear] of [
    [-1,-6.56,2.96,2.31,3.78,0x375e95,false],[1,-8.35,3.76,2.38,3.52,0xbcdad6,true],
    [-1,-15.45,3.41,3.21,3.68,0x992c32,false],[1,-18.36,3.59,2.69,3.78,0x195785,false],
    [-1,-26.4,3.62,3.31,3.7,0x154d8f,false],[-1,-28.94,3.69,2.12,3.83,0x9ebdb1,true],
    [1,-31.76,3.24,2.05,3.66,0xc83420,false],[-1,-35.52,3.76,3.32,3.8,0xa1bfcd,true],
    [1,-40.5,3.53,3.46,3.57,0x1d4176,false],[-1,-49.56,3.64,3.9,3.86,0x942820,false],
    [1,-56.41,3.91,3.05,3.67,0x215e94,false],[-1,-59.04,3.69,2.74,3.91,0x96b6cb,true],
  ]) {
    const x=side*(4.54-w*.5),p=group(ctx.world,x,0,z)
    const mat=new T.MeshStandardMaterial({color:col,map:fabric,roughness:clear?.16:.33,
      side:T.DoubleSide,transparent:clear,depthWrite:!clear,opacity:clear?.44:1,
      bumpMap:fabric,bumpScale:.005})
    mat.userData.refract=clear
    const grid=new T.PlaneGeometry(w,length,32,28)
    const {position,uv}=grid.attributes
    const phase=random(0,5)
    const sag=.37+random()*.25
    function sample(u,v) {
      const h=Math.sin(Math.PI*v)*Math.sin(Math.PI*u)
      const pinch=Math.cos(v*2*Math.PI+phase)*.022
      const pleats=.018*Math.sin((u*17+v*4+pinch)*Math.PI)+.015*Math.cos(46*v+u*7)
      const y=top+(.5-u)*.25+v*.13-1.02*sag*h-.09*Math.sin(v*Math.PI)+pleats*(1-h*.8)
      return [(u-.5)*w*side,y,(v-.5)*length+.115*(u-.5)+pinch]
    }
    for(let i=0;i<position.count;i++){
      const u=uv.getX(i),v=uv.getY(i)
      position.setXYZ(i,...sample(u,v))
    }
    grid.computeVertexNormals()
    draw(p,grid,mat,0,0,0)
    const low=sample(.5,.5)
    const poolMat=new T.MeshStandardMaterial({roughness:.055,color:0xb0d2e1,metalness:.51,transparent:true,
      depthWrite:false,opacity:.37,envMapIntensity:1.8})
    const water=orb(p,poolMat,0,low[1]+.039,0,w*.16,.038,length*.18)
    // A slow fill, then a quicker spill. The height mask still follows the
    // underside, so the player stays dry beneath the sagging sheet.
    ctx.tick(t=>{
      const cycle=(t*.075+.17*z)%1
      const fill=((cycle+1)%1)
      const amount=fill<.83?fill/.83:(1-fill)/.17
      water.scale.set(w*(.085+.096*amount),.031+amount*.019,length*(.115+.076*amount))
      water.position.y=low[1]+.022+amount*.039
    })
    ctx.scene.add(water);water.position.x=x;water.position.z=z
    for(const u of [0,1])for(const v of [0,1]){
      const anchor=sample(u,v)
      const tie=[u===1?side*(5.71-Math.abs(x)):-x, u?top+.25:3.05,(v-.5)*length]
      line(p,cord,anchor,tie,.011)
      orb(p,clip,...anchor,.026,.016,.026)
      if(!u)line(p,cord,tie,[tie[0],2.71,tie[2]],.008)
    }
    ctx.shelter(x,z,w,length,top-.08)
    for(let j=0;j<24;j++){
      const a=sample(0,random())
      orb(p,poolMat,a[0],a[1]-.012,a[2],.006,random(.012,.025),.006)
    }
  }
}
