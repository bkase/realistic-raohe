import * as T from 'three'
import { asset, surfaceImage } from './assets.js'
import {gridGLSL,noiseGLSL} from './light.js'

// Top-down roof height and ground contact data share one static texture.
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
  uniform sampler2D cityMask;
  vec2 shelterAt(vec2 xz){
    vec2 data=texture2D(cityMask,(xz+vec2(24.,76.))/vec2(48.,96.)).rg;
    return data*vec2(20.,1.);
  }
`
export function protections(ctx) {
  const width=ctx.mobile||ctx.compact?768:1024
  const {c,map}=field(width,width*2)
  // Each footfall leaves an expanding ring where the player steps. Keep a
  // bounded history in world coordinates so rings stay put while walking.
  const tracks=Array.from({length:5},()=>new T.Vector3(0,0,-1))
  let track=0
  ctx.footfall=(x,z)=>tracks[track++%tracks.length].set(x,z,ctx.time.value)
  ctx.tracks=tracks
  c.scale(width/48,width/48); c.translate(24,76)
  c.globalCompositeOperation='lighten'
  for(const {x,z,w,d,y,parasol} of ctx.roofs){
    c.fillStyle='rgb('+Math.round(y/20*255)+',0,0)'
    if(parasol){
      // The same octagon protects the table, the listener and the lens.
      const grad=c.createRadialGradient(x,z,0,x,z,w/2)
      grad.addColorStop(0,'rgb(34,0,0)');grad.addColorStop(1,c.fillStyle)
      c.fillStyle=grad;c.beginPath()
      for(let j=0;j<8;j++)c.lineTo(x+w*.5*Math.sin(j*Math.PI/4),z+d*.5*Math.cos(j*Math.PI/4))
      c.fill()
    }else c.fillRect(x-w/2,z-d/2,w,d)
  }
  for(const s of ctx.shadows) shade(c,...s)
  ctx.mask={cityMask:{value:map}}
}
export function loadPavement(ctx) {
  const loader=new T.TextureLoader()
  ctx.asphalt={}
  for(const [name,file] of [['groundMap','diff'],['stoneNormal','nor_gl'],['stoneRough','rough']]) {
    ctx.models.push(loader.loadAsync(asset('ground/'+file+'.jpg')).then(tex=>{
      tex.wrapS=tex.wrapT=T.RepeatWrapping
      tex.image=surfaceImage(ctx,tex.image,1024)
      tex.anisotropy=ctx.mobile?2:4
      if(name==='groundMap')tex.colorSpace=T.SRGBColorSpace
      ctx.asphalt[name]={value:tex}
    }))
  }
}

// Sample the mirrored market through the changing slope of the water.
export function pavement(ctx,reflection) {
  const material=new T.ShaderMaterial({
    uniforms:{...ctx.mask,...ctx.asphalt,...ctx.grid,time:ctx.time,reflected:{value:reflection},reflectedPV:ctx.reflectedPV,tracks:{value:ctx.tracks},uQuality:ctx.perf?.uQuality??{value:0}},
    vertexShader:`
    varying vec3 wp;
    uniform mat4 reflectedPV;
    varying vec4 reflectionPoint;
    void main(){
      wp=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
      reflectionPoint=reflectedPV*vec4(wp,1.);
    }`,
    fragmentShader:`
    varying vec3 wp;
    varying vec4 reflectionPoint;
    uniform float time,uQuality;
    uniform vec3 tracks[5];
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
      for(int i=0;i<5;i++){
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

      vec2 uv=p*vec2(.32,-.32);
      vec2 mask=shelterAt(p);
      vec3 stone=texture2D(groundMap,uv).rgb;
      vec2 grit=texture2D(stoneNormal,uv).xy*2.-1.;
      float rough=texture2D(stoneRough,uv).r;
      float hf=dist<18.?1.-smoothstep(14.,18.,dist):0.;
      float patchValue=noise(p*.71)+.36*noise(p*1.62)+.12*noise(p*5.7)+(dist<18.?.047*mix(.5,noise(p*23.3),hf):.0235);
      float level=patchValue-.34*(rough-.5)-.04*length(grit);
      // Water follows the lowest part of each patch. Break up the waterline
      // with the same grain that shades the exposed aggregate.
      if(dist<18.)level+=(.067*(noise(uv*51.)-.5)+.033*(noise(uv*133.)-.5))*hf;
      float pool=smoothstep(.65,.792,level);
      float shore=smoothstep(.687,.725,level)*(1.-smoothstep(.725,.757,level));
      float gutter=(1.-smoothstep(.035,.18,abs(abs(p.x)-3.06)))*(1.-smoothstep(-1.,.25,p.y));
      pool=max(pool,gutter);
      float exposed=1.-smoothstep(.03,.3,mask.x);
      float covered=0.;
      if(pool<=.99){
        if(dist>22. || uQuality>1.5){
          covered=smoothstep(.02,.13,mask.x*.05);
        }else{
          const vec2 c0=vec2(1.,0.);
          const vec2 c1=vec2(-.7373937,.6754632);
          const vec2 c2=vec2(.0874990,-.9961646);
          const vec2 c3=vec2(.6083513,.7936679);
          const vec2 c4=vec2(-.9846879,-.1743268);
          const vec2 invMask=vec2(1./48.,1./96.);
          vec2 baseCover=p+vec2(24.,76.)+.24*(patchValue-.7);
          covered=(
            smoothstep(.02,.13,texture2D(cityMask,(baseCover+.21*c0)*invMask).r)+
            smoothstep(.02,.13,texture2D(cityMask,(baseCover+.21*c1)*invMask).r)+
            smoothstep(.02,.13,texture2D(cityMask,(baseCover+.21*c2)*invMask).r)+
            smoothstep(.02,.13,texture2D(cityMask,(baseCover+.21*c3)*invMask).r)+
            smoothstep(.02,.13,texture2D(cityMask,(baseCover+.21*c4)*invMask).r)
          )*.2;
        }
      }
      float wet=1.-.48*covered*(1.-pool);
      // Staggered pavers in the forecourt, irregular repair patches in the lane.
      float brickFw=fwidth(p.x/.33+grit.x*.021);
      float forecourt=0.,seam=0.,hue=0.;
      vec2 brickNormal=vec2(0.);
      if(p.y>-.4 && p.y<10.1){
        forecourt=smoothstep(-.3,.1,p.y)*(1.-smoothstep(9.8,10.,p.y));
        vec2 brick=vec2(p.x/.33,p.y/.185)+grit*.021;
        brick.x+=.5*mod(floor(brick.y),2.);
        vec2 edge=abs(fract(brick)-.5);
        seam=forecourt*smoothstep(.466-brickFw*.45,.491+brickFw,max(edge.x,edge.y));
        vec2 cell=floor(brick);
        hue=hash(cell);
        brickNormal=forecourt*(vec2(hue,hash(cell+2.))-.5);
      }
      vec2 run=vec2(.7,2.3)*time;
      vec2 waves=texture2D(stoneNormal,p*.068+time*.006).xy-.5;
      waves+=.28*(texture2D(stoneNormal,p*.36+run*.018).xy-.5);
      float dropFade=exposed*(1.-smoothstep(1.,12.,dist));
      vec3 drops=vec3(0.);
      if(dropFade>.005)drops=(ripple(p*1.62,time*1.93)+ripple(p*2.75+1.73,time*2.75))*dropFade;
      vec2 normal=grit*(.53-.475*pool+.16*shore)+waves*(.41-.18*pool)+drops.xy*(.38+.46*pool);
      normal+=brickNormal*(.115-.094*pool);
      float gutterHi=0.;
      if(gutter>.001){
        vec2 choppy=texture2D(stoneNormal,p*.82-run*.082).xy-.5;
        vec2 wake=vec2(noise(p*vec2(36.,7.)+run*2.),noise(p*vec2(27.,11.)+run*3.3))-.5;
        normal+=.24*gutter*wake;
        normal+=gutter*(choppy*.51+vec2(.036,.192)*(noise(p*vec2(22.,7.)+run*3.)-.5));
        gutterHi=gutter*smoothstep(.31,.57,length(choppy));
      }
      if(dist<8.)normal+=footsteps(p)*(.29+.57*pool)*wet;
      vec2 rUV=reflectionPoint.xy/reflectionPoint.w*.5+.5;
      float gloss=clamp(.064+rough*.48+.47*(1.-pool)+seam*.33,.09,1.);
      vec2 offset=vec2(.032,.115)*normal*min(1.,7./dist+.45);
      offset.y+=seam*.014*(1.-.75*pool);
      offset*=1.-mask.y*.95;
      rUV+=offset;
      float lod=clamp(gloss*2.42+.6*(1.-wet)-.68,0.,3.);
      vec2 blur=vec2(.00089,.0258)*gloss*gloss*(1.-mask.y);
      vec3 mirror;
      if(dist>32. || (uQuality>2.5 && dist>12.)){
        mirror=textureLod(reflected,rUV,lod+.35).rgb;
      }else if(dist>18. || uQuality>1.5 || mask.y>.85){
        mirror=textureLod(reflected,rUV,lod).rgb*.5
          +textureLod(reflected,rUV+blur,lod+.36).rgb*.25
          +textureLod(reflected,rUV-blur,lod+.36).rgb*.25;
      }else{
        mirror=textureLod(reflected,rUV,lod).rgb*.38
          +textureLod(reflected,rUV+blur,lod+.36).rgb*.2
          +textureLod(reflected,rUV-blur,lod+.36).rgb*.2
          +textureLod(reflected,rUV+blur*2.84,lod+.94).rgb*.11
          +textureLod(reflected,rUV-blur*2.84,lod+.94).rgb*.11;
      }
      vec3 E=lightAt(wp+vec3(0.,.18,0.));
      float fresnel=pow(1.-clamp(V.y+.1*dot(normal,V.xz),0.,1.),3.6);
      vec3 base=stone*(.208+.161*hue*forecourt)*(1.-pool*.39);
      base*=.91+.21*(dist<18.?mix(.5,noise(p*8.+grit*.4),hf):.5);
      base+=vec3(.027,.02,.015)*forecourt*hue;
      float repairNoise=dist<18.?mix(.5,noise(p*9.),hf):.5;
      float repair=smoothstep(.37,.39,noise(floor(p*vec2(.57,.29)))+.13*repairNoise);
      base*=.64+.36*repair;
      vec3 lit=base*(vec3(.16,.22,.32)+E*.42);
      vec3 spec=mirror*(.128+.566*fresnel+.262*pool)*wet*wet*(1.-.29*shore);
      vec3 color=(lit+spec)*(1.-seam*(.82-pool*.68))*(1.-mask.y*.91);
      if(gutterHi>.0001)color+=vec3(.15,.18,.19)*gutterHi*(.55+E);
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
  mesh.updateMatrix()
  mesh.updateMatrixWorld(true)
  mesh.matrixAutoUpdate=false
  mesh.matrixWorldAutoUpdate=false
  return mesh
}
