import * as T from 'three'
import { asset } from './assets.js'
import {gridGLSL,noiseGLSL} from './light.js'

// Orthographic top-down height and contact fields. Only the patch containing
// moving umbrellas and feet needs to be refreshed while walking.
function field(w,h) {
  const canvas=document.createElement('canvas')
  canvas.width=w; canvas.height=h
  const c=canvas.getContext('2d',{alpha:false})
  const map=new T.CanvasTexture(canvas)
  map.flipY=false;map.generateMipmaps=false;map.minFilter=T.LinearFilter
  return {c,map}
}
function shade(c,x,z,w,d,a){
  c.save();c.translate(x,z);c.scale(w*.67,d*.67)
  const grad=c.createRadialGradient(0,0,0,0,0,1)
  grad.addColorStop(0,'rgba(0,255,0,'+a+')')
  grad.addColorStop(.45,'rgba(0,255,0,'+a*.74+')')
  grad.addColorStop(1,'rgba(0,255,0,0)')
  c.fillStyle=grad;c.fillRect(-1,-1,2,2);c.restore()
}
export const rainFieldGLSL=`
  uniform sampler2D cityMask, nearMask;
  uniform vec2 nearOrigin;
  vec2 shelterAt(vec2 xz){
    vec2 uv=(xz-nearOrigin)/32.+.5;
    vec2 near=texture2D(nearMask,clamp(uv,.0,1.)).rg;
    vec2 far=texture2D(cityMask,(xz+vec2(24.,76.))/vec2(48.,96.)).rg;
    return vec2(max(far.r*20.,near.r*4.),max(far.g,near.g));
  }
`
export function protections(ctx) {
  const {c,map}=field(1024,2048),dynamic=field(384,384)
  // Each footfall leaves an expanding ring at the planted ankle. Keep a
  // bounded history in world coordinates so rings stay put while walking.
  const tracks=Array.from({length:12},()=>new T.Vector3(0,0,-1))
  let track=0
  ctx.footfall=(x,z)=>tracks[track++%tracks.length].set(x,z,ctx.time.value)
  ctx.tracks=tracks
  c.scale(1024/48,1024/48); c.translate(24,76)
  c.globalCompositeOperation='lighten'
  for(const {x,z,w,d,y} of ctx.roofs){
    c.fillStyle='rgb('+Math.round(y/20*255)+',0,0)'
    c.fillRect(x-w/2,z-d/2,w,d)
  }
  for(const s of ctx.shadows) shade(c,...s)
  const origin=new T.Vector2()
  ctx.tick((time,dt,cam)=>{
    const g=dynamic.c
    origin.set(cam.position.x,cam.position.z)
    g.resetTransform(); g.globalCompositeOperation='source-over'
    g.fillStyle='#000'; g.fillRect(0,0,384,384)
    g.translate(192,192);g.scale(12,12);g.translate(-origin.x,-origin.y)
    g.globalCompositeOperation='lighten'
    for(const u of ctx.umbrellas){
      if(!u.r || Math.abs(u.z-origin.y)>16 || Math.abs(u.x-origin.x)>16) continue
      g.fillStyle='rgb('+Math.round(u.y/4*255)+',0,0)'
      g.beginPath();g.arc(u.x,u.z,u.r,0,Math.PI*2);g.fill()
    }
    for(const p of ctx.people){
      if(Math.abs(p.z-origin.y)>16||Math.abs(p.x-origin.x)>16)continue
      shade(g,p.x,p.z,.66,.61,.65)
      if(!p.route)continue
      const step=Math.floor(2*p.phase)
      if(step!==p.planted&&p.walk>.39&&Math.hypot(p.x-origin.x,p.z-origin.y)<6.8){
        const m=p.joints[step===0?1:0].ankle.matrixWorld.elements
        ctx.footfall(m[12],m[14])
      }
      p.planted=step
    }
    dynamic.map.needsUpdate=true
  })
  ctx.mask={cityMask:{value:map},nearMask:{value:dynamic.map},nearOrigin:{value:origin}}
}
export function loadPavement(ctx) {
  const loader=new T.TextureLoader()
  ctx.asphalt={}
  for(const [name,file] of [['groundMap','diff'],['stoneNormal','nor_gl'],['stoneRough','rough']]) {
    ctx.models.push(loader.loadAsync(asset('ground/'+file+'.jpg')).then(tex=>{
      tex.wrapS=tex.wrapT=T.RepeatWrapping
      tex.anisotropy=4
      if(name==='groundMap')tex.colorSpace=T.SRGBColorSpace
      ctx.asphalt[name]={value:tex}
    }))
  }
}

// View-dependent planar reflection. Real mirrored geometry, including all the
// skinned people, is sampled through a wet, spatially varying micro-normal.
export function pavement(ctx,reflection) {
  const material=new T.ShaderMaterial({
    uniforms:{...ctx.mask,...ctx.asphalt,...ctx.grid,time:ctx.time,reflected:{value:reflection},tracks:{value:ctx.tracks}},
    vertexShader:`
    varying vec3 wp;
    varying vec4 screenPos;
    void main(){
      wp=(modelMatrix*vec4(position,1.)).xyz;
      screenPos=projectionMatrix*viewMatrix*vec4(wp,1.);
      gl_Position=screenPos;
    }`,
    fragmentShader:`
    varying vec3 wp;
    varying vec4 screenPos;
    uniform float time;
    uniform vec3 tracks[12];
    uniform sampler2D reflected,groundMap,stoneNormal,stoneRough;
    ${gridGLSL}
    ${rainFieldGLSL}
    ${noiseGLSL}
    vec3 ripple(vec2 p,float timer){
      vec2 i=floor(p), uv=fract(p)-.5;
      float rnd=hash(i+37.12);
      float t=timer*(.65+rnd*.26)+rnd*13.;
      float age=fract(t);
      i+=floor(t)*7.73;
      vec2 v=uv+.39*(vec2(hash(i),hash(i-8.4))-.5);
      float len=length(v), delta=len-.29*age;
      float wave=sin(delta*129.)*exp(-abs(delta)*27.)*(1.-age)*(1.-smoothstep(.42,.5,max(abs(uv.x),abs(uv.y))));
      return vec3(v/(len+.001)*wave,pow(max(0.,1.-len*18.),2.)*(1.-smoothstep(0.,.25,age)));
    }
    vec2 footsteps(vec2 p){
      vec2 n=vec2(0.);
      for(int i=0;i<12;i++){
        float age=time-tracks[i].z;
        vec2 delta=p-tracks[i].xy;
        float r2=dot(delta,delta);
        if(age<.86&&r2<.44){
          float radius=sqrt(r2);
          float wave=radius-(.078+.61*age);
          n+=delta/(radius+.001)*sin(wave*82.)*exp(-abs(wave)*23.)*(1.-smoothstep(.0,.86,age));
        }
      }
      return n;
    }
    void main(){
      vec2 p=wp.xz;
      vec3 V=cameraPosition-wp;
      float dist=length(V);V/=dist;
      vec2 screen=screenPos.xy/screenPos.w*.5+.5;
      vec2 uv=p*vec2(.32,-.32);
      vec2 mask=shelterAt(p);
      vec3 stone=texture2D(groundMap,uv).rgb;
      vec2 grit=texture2D(stoneNormal,uv).xy*2.-1.;
      float rough=texture2D(stoneRough,uv).r;
      float patchValue=noise(p*.71)+.36*noise(p*1.62)+.12*noise(p*5.7)+.047*noise(p*23.3);
      float level=patchValue-.34*(rough-.5)-.04*length(grit);
      float pool=smoothstep(.642,.814,level);
      float shore=smoothstep(.687,.725,level)*(1.-smoothstep(.725,.757,level));
      float gutter=(1.-smoothstep(.035,.18,abs(abs(p.x)-3.06)))*(1.-smoothstep(-1.,.25,p.y));
      pool=max(pool,gutter);
      float exposed=1.-smoothstep(.03,.3,mask.x);
      float covered=0.;
      for(int i=0;i<5;i++){
        vec2 t=vec2(cos(float(i)*2.4),sin(float(i)*2.4));
        vec2 coverUV=(p+vec2(24.,76.)+.21*t+.24*(patchValue-.7))/vec2(48.,96.);
        covered+=smoothstep(.02,.13,texture2D(cityMask,coverUV).r)*.2;
      }
      float wet=1.-.45*covered*(1.-pool);
      // Staggered pavers in the forecourt, irregular repair patches in the lane.
      float forecourt=smoothstep(-.3,.1,p.y)*(1.-smoothstep(9.8,10.,p.y));
      vec2 brick=vec2(p.x/.33,p.y/.185)+grit*.021;
      brick.x+=.5*mod(floor(brick.y),2.);
      vec2 edge=abs(fract(brick)-.5);
      float seam=forecourt*smoothstep(.466-fwidth(brick.x)*.45,.491+fwidth(brick.x),max(edge.x,edge.y));
      float hue=hash(floor(brick));
      vec2 run=vec2(.7,2.3)*time;
      vec2 waves=texture2D(stoneNormal,p*.068+time*.006).xy-.5;
      waves+=.28*(texture2D(stoneNormal,p*.36+run*.018).xy-.5);
      vec3 drops=(ripple(p*1.62,time*1.93)+ripple(p*2.75+1.73,time*2.75)) * exposed*(1.-smoothstep(1.,12.,dist));
      vec2 choppy=texture2D(stoneNormal,p*.82-run*.082).xy-.5;
      vec2 normal=grit*(.53-.475*pool+.16*shore)+waves*(.41-.18*pool)+drops.xy*(.38+.46*pool);
      normal+=forecourt*(vec2(hue,hash(floor(brick)+2.))-.5)*(.115-.094*pool);
      normal+=gutter*(choppy*.51+vec2(.036,.192)*(noise(p*vec2(22.,7.)+run*3.)-.5));
      if(dist<8.)normal+=footsteps(p)*(.29+.57*pool)*wet;
      vec2 rUV=vec2(screen.x,1.-screen.y);
      float gloss=clamp(.064+rough*.48+.47*(1.-pool)+seam*.33,.09,1.);
      vec2 offset=vec2(.032,.115)*normal*min(1.,7./dist+.45);
      offset.y+=seam*.014*(1.-.75*pool);
      offset*=1.-mask.y*.95;
      rUV+=offset;
      float lod=clamp(gloss*2.42+.6*(1.-wet)-.68,0.,3.);
      vec2 blur=vec2(.00091,.0225)*gloss*gloss*(1.-mask.y);
      vec3 mirror=textureLod(reflected,rUV,lod).rgb*.38;
      mirror+=textureLod(reflected,rUV+blur,lod+.36).rgb*.2;
      mirror+=textureLod(reflected,rUV-blur,lod+.36).rgb*.2;
      mirror+=textureLod(reflected,rUV+blur*2.84,lod+.94).rgb*.11;
      mirror+=textureLod(reflected,rUV-blur*2.84,lod+.94).rgb*.11;
      vec3 E=lightAt(wp+vec3(0.,.18,0.));
      float fresnel=pow(1.-clamp(V.y+.1*dot(normal,V.xz),0.,1.),3.6);
      vec3 base=stone*(.17+.16*hue*forecourt)*(1.-pool*.37);
      base+=vec3(.027,.02,.015)*forecourt*hue;
      float repair=smoothstep(.37,.39,noise(floor(p*vec2(.57,.29)))+.13*noise(p*9.));
      base*=.64+.36*repair;
      vec3 lit=base*(vec3(.16,.22,.32)+E*.42);
      vec3 spec=mirror*(.118+.54*fresnel+.233*pool)*wet*wet*(1.-.29*shore);
      vec3 color=(lit+spec)*(1.-seam*(.82-pool*.68))*(1.-mask.y*.91);
      color+=vec3(.15,.18,.19)*gutter*smoothstep(.31,.57,length(choppy))*(.55+E);
      color+=drops.z*(.38+E*.42);
      color=mix(color,vec3(.033,.048,.082),1.-exp(-dist*dist*.00091));
      gl_FragColor=vec4(color,1.);
    }`
  })
  const mesh=new T.Mesh(new T.PlaneGeometry(170,185),material)
  mesh.rotation.x=-Math.PI/2
  mesh.position.z=-28
  mesh.name='Rainwater • Shallow street'
  ctx.scene.add(mesh)
  return mesh
}
