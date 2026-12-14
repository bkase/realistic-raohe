import * as T from 'three'
import {variation,weather} from './archFinishes.js'

// Portable entry rails and the plants maintained outside the smaller shops.
// Keep these off the two walking lines through the gateway.
export function streetDetails(k,street){
  const {ctx,group,draw,box,cylinder,plane,line,curve,canvas,finish}=k
  const r=variation(45852)
  const alloy=finish(0xb4b2a3,.27,.77),rubber=finish(0x1b1815,.58,.14)
  const panel=canvas(688,164,(g,w,h)=>{
    g.fillStyle='#c8c5b3';g.fillRect(0,0,w,h)
    g.font='bold 122px Market';g.textAlign='center';g.fillStyle='#971619'
    g.fillText('徒 步 區',w*.5,126)
    weather(g,w,h,r,.85)
    for(let j=0;j<1100;j++){
      g.fillStyle=j%3===0?'#f3e9d922':'#58473a11'
      g.fillRect(r(0,w),r(0,h),r(2,47),r(.31,1.02))
    }
    g.strokeStyle='#525046';g.lineWidth=2;g.strokeRect(3,4,w-6,h-8)
  },0)
  panel.metalness=.32;panel.roughness=.339
  panel.emissiveMap=panel.map
  panel.emissive.setScalar(.095)
  for(const [x,z,angle] of [[-3.209,1.392,-.177],[3.343,.941,.131]]) {
    const q=group(street,x,0,z,angle)
    line(q,alloy,[-.583,1.02,0],[.583,1.02,0],.029)
    box(q,alloy,0,.559,0,1.36,.324,.024)
    for(const s of [-1,1]) {
      plane(q,panel,0,.559,.013*s,1.341,.309,s<0?Math.PI:0)
      curve(q,alloy,[[s*.582,1.02,0],[s*.666,.977,0],[s*.688,.888,0]],.029,8)
      line(q,alloy,[s*.688,.088,0],[s*.688,.89,0],.029)
      cylinder(q,alloy,s*.688,.178,0,.046,.099)
      curve(q,alloy,[[s*.688,.034,-.29],[s*.688,.112,-.234],[s*.688,.15,0],
        [s*.688,.112,.234],[s*.688,.034,.29]],.028,12)
      for(const b of [-1,1]) {
        box(q,rubber,s*.688,.021,.291*b,.078,.04,.104)
        for(const t of [-1,1])k.dot(q,alloy,s*.633,.559+.109*b,t*.014,.013)
      }
      const u=x+.688*s*Math.cos(angle),v=z-.688*s*Math.sin(angle)
      ctx.shadow(u,v,.196,.858,.86)
    }
    ctx.block(x,z,1.414,.527)
    ctx.shadow(x,z,1.716,.713,.53)
  }

  // Dracaena and broad-leaf evergreens. Fold each leaf across the midrib,
  // pulling its tip down with age. The crown is open so the soil is visible.
  const leaf=canvas(128,256,(c,w,h)=>{
    const grad=c.createLinearGradient(0,0,w,0)
    for(const [p,col] of [[0,'#c4b143'],[.063,'#608825'],[.24,'#257238'],
      [.494,'#3a8138'],[.501,'#a7bd47'],[.525,'#92b342'],[.54,'#4a8235'],
      [.946,'#749731'],[1,'#d4ae47']])grad.addColorStop(p,col)
    c.fillStyle=grad;c.fillRect(0,0,w,h)
    c.lineWidth=1
    for(let y=20;y<h+30;y+=r(5,11)) {
      c.strokeStyle='#d7dc753d';c.beginPath();c.moveTo(1,y-61)
      c.quadraticCurveTo(29,y-15,64,y);c.quadraticCurveTo(99,y-14,128,y-62);c.stroke()
    }
    weather(c,w,h,r,.443)
  },0)
  leaf.side=T.DoubleSide;leaf.roughness=.307
  const blades=[.18,.48,.776,1.195].map(sag=>{
    const pos=[],uv=[],idx=[]
    for(let i=0;i<=7;i++){
      const t=i/7,rad=.091*Math.sin(Math.PI*t)**.708+.002
      for(let b=-1;b<=1;b++){
        pos.push(b*rad+.107*t*t,.989*t-sag*t**2+Math.abs(b)*rad*.411,t*(.334+sag*.431))
        uv.push((b+1)/2,t)
        const a=3*i+b+1
        if(i>0&&b>=0)idx.push(a-4,a-3,a,a-4,a,a-1)
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(idx);g.computeVertexNormals()
    return g
  })
  const terracotta=canvas(512,256,(c,w,h)=>{
    const grad=c.createLinearGradient(0,0,0,h)
    for(const [p,col] of [[0,'#a26948'],[.115,'#7f5036'],[.24,'#4b2b21'],[.31,'#ab6942'],
      [.67,'#985a34'],[.9,'#673d29'],[1,'#442d21']])grad.addColorStop(p,col)
    c.fillStyle=grad;c.fillRect(0,0,w,h)
    weather(c,w,h,r,.877)
  },0)
  terracotta.roughness=.576;terracotta.bumpMap=terracotta.map;terracotta.bumpScale=.003
  const pot=new T.LatheGeometry([[.001,.008],[.147,.008],[.194,.272],[.217,.279],
    [.218,.333],[.192,.334],[.182,.288],[.001,.288]].map(([x,y])=>new T.Vector2(x,y)),16)
  const soil=new T.CylinderGeometry(.181,.179,.012,16)
  function planter(x,z,size,tall=false){
    const q=group(street,x,0,z,r(-3.14,3.14))
    q.scale.setScalar(size)
    draw(q,pot,terracotta,0,0,0)
    draw(q,soil,0x221d16,0,.295,0)
    for(let j=0;j<15;j++){
      const a=j*2.39996,s=j%4,d=.049+.023*s
      const h=r(.51,.764)*(tall?1.41:1)
      const blade=draw(q,blades[s],leaf,Math.sin(a)*d,.298,Math.cos(a)*d,r(.46,.91),h,r(.364,.536))
      blade.rotation.y=a
    }
    ctx.block(x,z,.421*size,.421*size)
    ctx.shadow(x,z,.723*size,.719*size,.932)
  }
  for(const [x,z,size,tall] of [[-3.778,.473,1.016,true],[3.747,.23,.855],
    [7.739,1.535,1.19,true],[8.314,1.298,.873],[12.684,1.314,1.158,true],
    [18.762,1.365,1.184,true],[-11.687,.854,1.147,true],[-12.132,1.037,.826]]) {
    planter(x,z,size,tall)
  }
  for(const side of [-1,1])for(const z of [-21.5,-44.9]){
    const dir=z<-30?-1:1
    planter(side*11.054,z+dir*1.536,1.257,true)
    planter(side*10.596,z+dir*1.621,.748)
    planter(side*14.864,z-dir*1.574,1.11,true)
    planter(side*11.107,z-dir*1.643,.753)
  }
}
