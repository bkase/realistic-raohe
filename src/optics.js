import * as T from 'three'
import { noiseGLSL, gridGLSL } from './light.js'

const quad=`
varying vec2 v;
void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}
`
const ignGLSL=`float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}`
const contactGLSL=`
    float zAt(vec2 p){return .045/(1.00037514-texture2D(depthMap,p).x);}
    float occlusion(vec2 p){
      // Sample symmetrical pixel centres. Subpixel rounding on a slanted
      // plane otherwise creates concentric bands after lens distortion.
      p=(floor(p/pixel)+.5)*pixel;
      float z=zAt(p);
      if(z>25.)return 1.;
      float sum=0.;
      vec2 stepUV=vec2(pixel.x/pixel.y,1.)*clamp(.094/z,.003,.06);
      float start=hash(gl_FragCoord.xy+floor(time*79.))*6.283;
      vec2 dir=vec2(cos(start),sin(start));
      mat2 rot=mat2(-.7374,.6755,-.6755,-.7374);
      for(int i=0;i<12;i++){
        vec2 offset=round(dir*stepUV*(.095+.079*float(i))/pixel)*pixel;
        float delta=z-zAt(p+offset);
        float opposite=z-zAt(p-offset);
        float b=.003+z*.0012;
        float dd=max(delta,opposite);
        sum+=smoothstep(b,b+.012,delta+opposite)*(1.-smoothstep(.036,.31,dd));
        sum+=.34*smoothstep(b,b+.012,delta+opposite)*(1.-smoothstep(.028,.11,dd));
        dir=rot*dir;
      }
      return clamp(1.-.068*sum,.31,1.);
    }
`

const target=(width=1,height=1,options={})=>new T.WebGLRenderTarget(width,height,{type:T.HalfFloatType,depthBuffer:false,...options})
const mip={generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}
function pass(fragment,uniforms) {
  return new T.ShaderMaterial({
    uniforms,vertexShader:quad,depthTest:false,depthWrite:false,
    fragmentShader:'varying vec2 v;\n'+fragment
  })
}
export function optics(ctx,renderer,camera) {
  const frame=target(1,1,{depthBuffer:true,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)})
  if(!ctx.compact)frame.samples=ctx.perf?.samples??2
  const mirror=target(1,1,{...mip,depthBuffer:true})
  ctx.reflectedPV={value:new T.Matrix4()}
  const camera2=camera.clone(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const screen=new T.Mesh(new T.PlaneGeometry(2,2))
  screen.frustumCulled=false
  const draw=(material,buffer)=>{
    screen.material=material
    renderer.setRenderTarget(buffer)
    renderer.render(screen,ortho)
  }
  const luma=target(64,64,mip)
  const image={value:frame.texture}
  // Resolve sub-pixel detail across frames in linear light. The depth in
  // alpha also feeds short reflections on the following frame.
  let radiance=target(1,1,mip),resolved=target(1,1,mip)
  const nearGI=target(1,1)
  const texel={value:new T.Vector2()},reproject={value:new T.Matrix4()}
  // Reconstruct the visible surface in camera space at half resolution.
  // Integrate a small hemisphere there for contact shadows and short-range
  // colour bleeding below the resolution of the world lighting grid.
  const nearGIPass=pass(`
    uniform sampler2D image,depthMap;
    uniform vec2 pixel,frustum;
    uniform float time,sampleCount;
    ${ignGLSL}
    vec3 atPixel(vec2 p){
      float z=.045/(1.00037514-textureLod(depthMap,p,0.).x);
      return vec3((p-.5)*frustum,-1.)*z;
    }
    void main(){
      vec3 center=atPixel(v);
      float z=-center.z;
      if(z>21.){gl_FragColor=vec4(0.,0.,0.,1.);return;}
      vec3 e=atPixel(v+vec2(pixel.x,0.))-center,w=center-atPixel(v-vec2(pixel.x,0.));
      vec3 no=atPixel(v+vec2(0.,pixel.y))-center,so=center-atPixel(v-vec2(0.,pixel.y));
      // A foreground edge only contributes to the normal on its own side.
      vec3 normal=normalize(cross(abs(e.z)<abs(w.z)?e:w,abs(no.z)<abs(so.z)?no:so));
      vec2 projected=vec2(.31)/max(vec2(.001),frustum*z);
      float turn=fract(ign(gl_FragCoord.xy)+fract(time*13.7))*6.2831853;
      vec2 direction=vec2(cos(turn),sin(turn));
      mat2 golden=mat2(-.73737,.67549,-.67549,-.73737);
      float occ=0.;
      vec3 bounce=vec3(0.);
      int n=max(4,int(sampleCount+.5));
      for(int i=0;i<12;i++){
        if(i>=n)break;
        float t=(float(i)+.5)/float(n);
        vec2 delta=direction*(t*t*projected+pixel*1.35);
        vec2 q=v+round(delta/pixel)*pixel;
        vec3 sampleVector=atPixel(q)-center;
        float dist2=dot(sampleVector,sampleVector)+.000001;
        float cosine=dot(normal,sampleVector)*inversesqrt(dist2);
        float horizon=max(0.,cosine-.079)*(1.-smoothstep(.00012,.107,dist2));
        occ+=horizon;
        if(i%2==1 && horizon>.005)
          bounce+=min(textureLod(image,q,0.).rgb,vec3(1.8))*horizon;
        direction=golden*direction;
      }
      gl_FragColor=vec4(bounce*(.32/float(n)),clamp(1.-occ*(2.28/float(n)),.27,1.));
    }`,{image:{value:frame.texture},depthMap:{value:frame.depthTexture},pixel:texel,
       frustum:{value:new T.Vector2()},time:ctx.time,
       sampleCount:ctx.perf?.uNearGISamples??{value:12}})
  const storeHistory=pass(`
    uniform sampler2D image,depthMap,previous,nearGI;
    uniform vec2 pixel,nearPixel;
    uniform mat4 history;
    uniform float valid;
    void main(){
      float d=texture2D(depthMap,v).r;
      float z=.045/(1.00037514-d);
      vec3 light=texture2D(image,v).rgb;
      vec4 response=vec4(0.,0.,0.,1.);
      if(z<21.){
        ${ctx.mobile?`
        // Let temporal accumulation denoise the half-size response. Reject
        // it at depth edges to avoid shadow halos across fine silhouettes.
        vec2 nearest=(floor(v/nearPixel)+.5)*nearPixel;
        float other=.045/(1.00037514-textureLod(depthMap,nearest,0.).r);
        float edge=smoothstep(.024+.022*z,.09+.084*z,abs(z-other));
        response=mix(textureLod(nearGI,v,0.),response,edge);
        `:`
        vec2 fc=v/nearPixel-.5;
        vec2 base=floor(fc);
        vec2 f=clamp(fc-base,0.,1.);
        vec2 halfMin=nearPixel*.5,halfMax=1.-halfMin;
        vec2 uv00=clamp((base+.5)*nearPixel,halfMin,halfMax);
        vec2 uv10=clamp((base+vec2(1.5,.5))*nearPixel,halfMin,halfMax);
        vec2 uv01=clamp((base+vec2(.5,1.5))*nearPixel,halfMin,halfMax);
        vec2 uv11=clamp((base+vec2(1.5,1.5))*nearPixel,halfMin,halfMax);
        float invSigma=1./(.035+.035*z);
        float z00=.045/(1.00037514-textureLod(depthMap,uv00,0.).r);
        float z10=.045/(1.00037514-textureLod(depthMap,uv10,0.).r);
        float z01=.045/(1.00037514-textureLod(depthMap,uv01,0.).r);
        float z11=.045/(1.00037514-textureLod(depthMap,uv11,0.).r);
        float w00=(1.-f.x)*(1.-f.y)*exp(-abs(z-z00)*invSigma);
        float w10=f.x*(1.-f.y)*exp(-abs(z-z10)*invSigma);
        float w01=(1.-f.x)*f.y*exp(-abs(z-z01)*invSigma);
        float w11=f.x*f.y*exp(-abs(z-z11)*invSigma);
        float wSum=w00+w10+w01+w11;
        if(wSum>.0001){
          response=(textureLod(nearGI,uv00,0.)*w00+textureLod(nearGI,uv10,0.)*w10+
                    textureLod(nearGI,uv01,0.)*w01+textureLod(nearGI,uv11,0.)*w11)/wSum;
        } else {
          response=textureLod(nearGI,v,0.);
        }
        `}
      }
      float ao=response.a;
      light+=response.rgb*sqrt(max(vec3(.006),light));
      vec4 h=history*vec4(2.*v-1.,2.*d-1.,1.);
      vec2 uv=.5+.5*h.xy/max(h.w,.001);
      vec3 outColor=light*ao;
      if(valid>.5 && h.w>.0 && all(lessThan(abs(uv-.5),vec2(.5)))){
        vec4 last=textureLod(previous,uv,0.);
        float depthError=abs(last.a-h.w*z);
        float confidence=1.-smoothstep(.006+.004*z,.03+.03*z,depthError);
        vec3 a=texture2D(image,v+vec2(pixel.x,0.)).rgb;
        vec3 b=texture2D(image,v-vec2(pixel.x,0.)).rgb;
        vec3 c=texture2D(image,v+vec2(0.,pixel.y)).rgb;
        vec3 e=texture2D(image,v-vec2(0.,pixel.y)).rgb;
        vec3 lo=min(light,min(min(a,b),min(c,e)));
        vec3 hi=max(light,max(max(a,b),max(c,e)));
        // Discard stale silhouettes and limit trails from splashes and lights.
        vec3 stable=clamp(last.rgb,lo*max(ao-.21,.27),hi*min(ao+.24,1.));
        float diff=length(last.rgb-outColor)/(.056+length(outColor)+length(last.rgb));
        float weight=confidence*(.71-.53*smoothstep(.12,.66,diff));
        outColor=mix(outColor,stable,weight);
      }
      gl_FragColor=vec4(outColor,z);
    }`,{image:{value:frame.texture},depthMap:{value:frame.depthTexture},
       previous:{value:null},nearGI:{value:nearGI.texture},
       pixel:texel,nearPixel:{value:new T.Vector2(1,1)},
       history:reproject,valid:{value:0}})
  if(ctx.history)ctx.history.uSceneHistory.value=radiance.texture
  // Reduce log luminance and focus distance together. Averaging in diopters
  // keeps a gap between signs from racking focus to infinity.
  const meter=pass(`uniform sampler2D image,depthMap;
    void main(){
      vec3 rgb=texture2D(image,v).rgb;
      float w=1.3-dot(v-.5,v-.5)*1.77;
      vec2 offset=(v-vec2(.5,.478))*vec2(1.4,1.);
      float weight=exp(-dot(offset,offset)*54.);
      float distanceInv=clamp((1.00037514-texture2D(depthMap,v).x)/.045,.065,1.95);
      gl_FragColor=vec4(log(.009+dot(rgb,vec3(.222,.708,.07)))*w,w,distanceInv*weight,weight);
    }`,{image,depthMap:{value:frame.depthTexture}})
  let old=target(),current=target()
  const adapt=pass(`
    uniform sampler2D average,previous;
    uniform float dt;
    void main(){
      vec4 a=textureLod(average,vec2(.5),6.);
      float luminance=exp(a.r/a.g);
      float goal=clamp(.88*pow(.119/luminance,.47),.57,1.71);
      vec2 before=texture2D(previous,vec2(.5)).rg;
      float k=1.-exp(-dt*(before.r>goal?3.7:1.68));
      float focus=mix(before.g,a.z/max(a.w,.0001),1.-exp(-dt*5.2));
      gl_FragColor=vec4(mix(before.r,goal,k),focus,0.,1.);
    }`,{average:{value:luma.texture},previous:{value:null},dt:{value:0}})
  const blur=[target(),target(),target(),target()]
  const downsample=pass(`
    uniform sampler2D source;
    uniform bool first;
    uniform vec2 pixel;
    vec3 read(vec2 p){
      vec3 c=texture2D(source,v+pixel*p).rgb;
      if(!first)return c;
      float l=max(c.r,max(c.g,c.b));
      return c*clamp((l-.61)/(l+.01),0.,1.);
    }
    void main(){
      vec3 c=read(vec2(0.))*.2;
      c+=(read(vec2(-1.,-1.))+read(vec2(-1.,1.))+read(vec2(1.,-1.))+read(vec2(1.,1.)))*.14;
      c+=(read(vec2(2.,0.))+read(vec2(-2.,0.))+read(vec2(0.,-2.))+read(vec2(0.,2.)))*.06;
      gl_FragColor=vec4(c,1.);
    }`,{source:{value:null},first:{value:true},pixel:{value:new T.Vector2()}})
  // Integrate single scattering through humid air up to the visible surface.
  // Work at quarter resolution and use stratified samples along each ray.
  const haze=target(), inverse=new T.Matrix4()
  const scatter=pass(`
    ${gridGLSL}
    ${ignGLSL}
    uniform sampler2D depthMap;
    uniform highp sampler3D turbulence;
    uniform float time,steps;
    uniform mat4 inversePV;
    uniform vec3 eye;
    void main(){
      float depth=texture2D(depthMap,v).r;
      vec4 world=inversePV*vec4(2.*v-1.,depth*2.-1.,1.);
      vec3 ray=world.xyz/world.w-eye;
      float farClip=min(length(ray),27.);
      ray=normalize(ray);
      vec3 sum=vec3(0.);
      float jitter=ign(gl_FragCoord.xy);
      int n=max(4,int(steps+.5));
      for(int i=0;i<12;i++){
        if(i>=n)break;
        float t=(float(i)+jitter)/float(n);
        vec3 p=eye+ray*(t*farClip);
        vec3 uvw=gridUVW(p);
        vec3 lamps=texture(uDirect,uvw).rgb;
        float cosine=dot(ray,texture(uMoment,uvw).xyz);
        float vapor=texture(turbulence,.02*p+vec3(.001*time,-.002*time,.0)).x;
        float phase=.48+pow(max(0.,cosine),4.);
        sum+=min(vec3(4.),lamps)*phase*(.42+vapor)*exp(-t*farClip*.062);
      }
      gl_FragColor=vec4(sum*(farClip*.003276/float(n)),1.);
    }`,{...ctx.grid,depthMap:{value:frame.depthTexture},turbulence:ctx.turbulence,
      time:ctx.time,eye:{value:camera.position},inversePV:{value:inverse},
      steps:ctx.perf?.uHazeSteps??{value:10}})
  const heat=Array.from({length:6},()=>new T.Vector4())
  // Only the frontmost clear sheet bends the view. Resolve its displacement
  // against the opaque frame so nearer objects can obscure the glass.
  const filmOffset=target(1,1,{depthBuffer:true,format:T.RGFormat})
  const refractMeshes=[]
  const projScreen=new T.Matrix4(),frustum=new T.Frustum()
  if(!ctx.compact)ctx.scene.traverse(o=>{
    if(o.material?.userData?.refract){o.layers.enable(2);refractMeshes.push(o)}
  })
  const wetFilm=new T.ShaderMaterial({
    side:T.DoubleSide,
    uniforms:{depthMap:{value:frame.depthTexture},droplets:{value:ctx.sheetDrops},
      texel:{value:new T.Vector2()},time:ctx.time},
    vertexShader:`
      varying vec3 viewNormal;
      varying vec2 coords;
      void main(){
        vec4 p=vec4(position,1.);
        vec3 n=normal;
        #ifdef USE_INSTANCING
          p=instanceMatrix*p;
          n=mat3(instanceMatrix)*n;
        #endif
        viewNormal=normalMatrix*n;
        coords=uv;
        gl_Position=projectionMatrix*modelViewMatrix*p;
      }`,
    fragmentShader:`
      uniform sampler2D depthMap,droplets;
      uniform vec2 texel;
      uniform float time;
      varying vec3 viewNormal;
      varying vec2 coords;
      void main(){
        if(gl_FragCoord.z>texture2D(depthMap,gl_FragCoord.xy*texel).x+.00004)discard;
        float weight=min(1.,gl_FragCoord.w*1.1);
        vec3 n=normalize(viewNormal)*(gl_FrontFacing?1.:-1.);
        float film=texture2D(droplets,coords).a;
        float trickle=texture2D(droplets,fract(coords+vec2(.13,.081*time))).a;
        vec2 slope=vec2(dFdx(film+.46*trickle),dFdy(film+.46*trickle));
        vec2 off=(n.xy*.0029+slope*.018)*weight;
        gl_FragColor=vec4(off,0.,1.);
      }`
  })
  const combine=pass(`
    uniform sampler2D image,depthMap,exposure,b0,b1,b2,b3,haze,refraction;
    uniform float time,rain;
    uniform vec2 pixel;
    uniform mat4 history;
    uniform float shutter,hasRefract,lensTaps;
    uniform vec4 heat[6];
    ${noiseGLSL}
    ${ignGLSL}
    vec2 bead(vec2 uv,float scale,float rate) {
      vec2 p=uv*scale; vec2 id=floor(p);
      float seed=hash(id+scale);
      float t=fract(time*rate+seed*7.);
      vec2 r=fract(p)-vec2(.26+.44*hash(id+2.),.74-.39*t*t);
      r.x+=.016*sin(t*12.+seed*21.);
      r.y*=.83;
      float drop=(1.-smoothstep(.006,.011+.045*seed,length(r)))*smoothstep(.0,.032,t)*(1.-smoothstep(.67,1.,t));
      return r*drop*step(.88,seed);
    }
    ${contactGLSL}
    vec3 lens(vec2 p,vec2 ratio,float focus,vec2 chroma){
      float depth=texture2D(depthMap,p).x;
      float invZ=(1.00037514-depth)/.045;
      float radius=min(.0075,.00315*max(0.,abs(focus-invZ)-.17));
      vec4 clip=history*vec4(2.*p-1.,2.*depth-1.,1.);
      vec2 motion=shutter*(.5+.5*clip.xy/max(.01,clip.w)-p);
      motion*=min(1.,.007/max(.000001,length(motion)));
      vec3 sharp=texture2D(image,p).rgb;
      vec3 shifted=vec3(texture2D(image,p+chroma).r,sharp.g,texture2D(image,p-chroma).b);
      // Restore small details lost in the antialiasing history. Limit the
      // correction in deep shadows and beside bright type on dark signs.
      ${ctx.compact?'':`
      vec3 average=textureLod(image,p,1.32).rgb;
      vec3 budget=.003+sharp*.092;
      shifted+=clamp(.32*(sharp-average),-budget,budget);
      `}
      float blur=(radius+length(motion)*.6)/pixel.y;
      if(blur<.47)return shifted;
      vec3 color=sharp;
      float weight=1.;
      // A rotating disk aperture. Keep the in-focus foreground in front of
      // distant highlights, even at silhouettes around a lamp.
      int maxTaps=max(4,int(lensTaps+.5));
      int taps=blur<1.35?min(maxTaps,4):blur<2.6?min(maxTaps,6):maxTaps;
      float angle=ign(gl_FragCoord.xy)*6.2831853;
      vec2 dir=vec2(cos(angle),sin(angle));
      mat2 turn=mat2(-.73737,.67549,-.67549,-.73737);
      for(int i=0;i<8;i++){
        if(i>=taps)break;
        float t=(float(i)+.5)/float(taps);
        vec2 uv=p+dir*sqrt(t)*radius/ratio+motion*(t-.5);
        float zSample=(1.00037514-texture2D(depthMap,uv).x)/.045;
        float layer=1.-smoothstep(.13,.55,zSample-invZ);
        vec3 incoming=texture2D(image,uv).rgb;
        color+=incoming*layer;
        weight+=layer;
        dir=turn*dir;
      }
      return mix(shifted,color/weight,smoothstep(.47,1.47,blur));
    }
    vec3 film(vec3 c){
      // Soft shoulder in linear light. Preserve saturated colours in the signs.
      float energy=dot(c,vec3(.2126,.7152,.0722));
      // Cool ambient fill, warm through the middle of the tungsten range.
      c*=mix(vec3(.936,.993,1.102),vec3(1.,1.,1.),smoothstep(.012,.196,energy));
      c=max(c-.0033,vec3(0.));
      vec3 curve=(c*(2.21*c+.21))/(c*(2.19*c+.73)+.155);
      float l=dot(curve,vec3(.2126,.7152,.0722));
      curve=mix(vec3(l),curve,1.061-.16*smoothstep(.69,1.,l));
      return pow(max(vec3(0.),curve),vec3(.458));
    }
    void main(){
      vec2 center=v-.5;
      float r=dot(center,center);
      vec2 p=.5+center*(.977+.045*r);
      vec2 ratio=vec2(pixel.y/pixel.x,1.);
      vec2 water=(bead(p*ratio,3.7,.188)+bead(p*ratio,6.7,.136)) * rain;
      p+=water*1.05;
      if(hasRefract>.5)p+=texture2D(refraction,p).rg/ratio;
      float hot=0.;
      for(int i=0;i<6;i++){
        vec2 d=(p-heat[i].xy)*ratio;
        hot+=max(0.,1.-length(d)/max(.0001,heat[i].z))*heat[i].w;
      }
      if(hot>.0)p.x+=.003*hot*(noise(p*vec2(74.,20.)-time*3.4)-.5);
      vec2 metered=texture2D(exposure,vec2(.5)).rg;
      vec2 chroma=(.00142*r+.00032)*center;
      vec3 c=lens(p,ratio,metered.g,chroma);
      ${ctx.compact?'c*=occlusion(p);':''}
      c+=texture2D(haze,p).rgb;
      vec3 glow=texture2D(b0,p).rgb*.24+texture2D(b1,p).rgb*.31+texture2D(b2,p).rgb*.57+texture2D(b3,p).rgb*.96;
      c+=glow*vec3(.089,.078,.073);
      c+=.0019*min(vec3(2.),texture2D(b3,.5-center*.7).rgb);
      c+=max(0.,water.y)*(.41+min(vec3(2.5),glow)*1.7);
      c*=metered.r*vec3(1.002,1.007,1.046);
      c*=1.-.67*r;
      vec3 color=film(c);
      float grain=hash(gl_FragCoord.xy+floor(time*52.))-.5;
      color+=grain*.017;
      gl_FragColor=vec4(color,1.);
    }`,{
      image,haze:{value:ctx.compact?null:haze.texture},refraction:{value:ctx.compact?null:filmOffset.texture},
      time:ctx.time,pixel:texel,depthMap:{value:frame.depthTexture},
      b0:{value:blur[0].texture},b1:{value:blur[1].texture},b2:{value:blur[2].texture},b3:{value:blur[3].texture},
      exposure:{value:null},rain:{value:1},heat:{value:heat},
      history:reproject,shutter:{value:0},hasRefract:{value:0},
      lensTaps:ctx.perf?.uLensTaps??{value:8}
    })
  const previousPV=new T.Matrix4(),previousPosition=new T.Vector3()
  let first=true,mirrorAge=0,phase=0
  const samples=[[-.13,.39],[.39,.13],[.13,-.39],[-.39,-.13]]
  const lastEye=new T.Vector3(),lastRotation=new T.Quaternion()
  const point=new T.Vector3()
  function render(dt,ground,weather) {
    const {scene}=ctx
    renderer.info.reset()
    camera.updateMatrixWorld()
    const continuous=!first && camera.position.distanceToSquared(previousPosition)<.08
    if(ctx.history){
      ctx.history.uHistoryValid.value=continuous?1:0
      const [x,y]=samples[phase++%samples.length]
      camera.projectionMatrix.elements[8]=x/frame.width
      camera.projectionMatrix.elements[9]=y/frame.height
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    }
    const shadowBusy=ctx.updateShadows?.(camera)??false
    ctx.updateProbe?.(camera,dt,shadowBusy)
    // Reuse a reflected frame while the viewpoint is close. The pavement
    // projects each hit into the saved mirror camera so it stays registered
    // as the main camera pans. Refresh on a turn or a change of focal length.
    const shift=camera.position.distanceToSquared(lastEye)
    const turn=camera.quaternion.angleTo(lastRotation)
    const moving=shift>.00025 || turn>.0012
    const skipLimit=ctx.compact?4:(moving?1+(ctx.perf?.mirrorSkip??0):4)
    if(camera.rotation.x<camera.fov*Math.PI/360+.07 &&
      (first || mirrorAge++>=skipLimit || shift>.0036 || turn>.029 || camera.fov!==camera2.fov)){
      camera2.copy(camera)
      camera2.layers.disable(1)
      if(ctx.perf && !ctx.perf.mirrorMedium)camera2.layers.disable(5)
      camera2.position.y*=-1
      camera2.projectionMatrix.elements[9]*=-1
      camera2.rotation.set(-camera.rotation.x,camera.rotation.y,-camera.rotation.z,'YXZ')
      // Below the reflected horizon no pavement can sample the image.
      // Leave a generous border for ripples, rough reflection and roll.
      const horizon=.5+.5*Math.tan(camera.rotation.x)*camera.projectionMatrix.elements[5]
      const bottom=Math.max(0,Math.min(mirror.height-1,Math.floor(mirror.height*(horizon-.2))))
      mirror.scissorTest=bottom>0
      mirror.scissor.set(0,bottom,mirror.width,mirror.height-bottom)
      ground.visible=false;weather.visible=false
      if(ctx.perf?.uPassMode)ctx.perf.uPassMode.value=1
      camera2.updateMatrixWorld()
      ctx.cullBlocks(camera2)
      renderer.setRenderTarget(mirror);renderer.render(scene,camera2)
      ctx.reflectedPV.value.multiplyMatrices(camera2.projectionMatrix,camera2.matrixWorldInverse)
      if(ctx.perf?.uPassMode)ctx.perf.uPassMode.value=0
      ground.visible=true;weather.visible=true
      mirrorAge=0
      lastEye.copy(camera.position);lastRotation.copy(camera.quaternion)
    }
    ctx.cullBlocks(camera)
    renderer.setRenderTarget(frame);renderer.render(scene,camera)
    if(!ctx.compact){
      projScreen.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
      frustum.setFromProjectionMatrix(projScreen)
      if(refractMeshes.some(m=>m.visible && frustum.intersectsObject(m))){
        const layers=camera.layers.mask,background=scene.background
        camera.layers.set(2)
        scene.background=null
        scene.overrideMaterial=wetFilm
        renderer.setRenderTarget(filmOffset);renderer.render(scene,camera)
        scene.overrideMaterial=null
        scene.background=background
        camera.layers.mask=layers
        combine.uniforms.hasRefract.value=1
      } else combine.uniforms.hasRefract.value=0
      inverse.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse)
      reproject.value.multiplyMatrices(previousPV,inverse)
      draw(scatter,haze)
      nearGIPass.uniforms.frustum.value.set(2/camera.projectionMatrix.elements[0],2/camera.projectionMatrix.elements[5])
      draw(nearGIPass,nearGI)
      storeHistory.uniforms.previous.value=radiance.texture
      storeHistory.uniforms.valid.value=continuous?1:0
      draw(storeHistory,resolved)
      ;[resolved,radiance]=[radiance,resolved]
      if(ctx.history)ctx.history.uSceneHistory.value=radiance.texture
      image.value=radiance.texture
    }
    draw(meter,luma)
    if(!ctx.compact && continuous){
      combine.uniforms.shutter.value=Math.min(.82,.009/Math.max(.001,dt))
    } else combine.uniforms.shutter.value=0
    previousPV.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    if(ctx.history)ctx.history.uPreviousPV.value.copy(previousPV)
    previousPosition.copy(camera.position)
    adapt.uniforms.previous.value=old.texture
    adapt.uniforms.dt.value=first?10:dt
    first=false
    draw(adapt,current)
    combine.uniforms.exposure.value=current.texture
    ;[current,old]=[old,current]
    for(let i=0;i<blur.length;i++){
      const source=i===0?frame:blur[i-1]
      downsample.uniforms.source.value=source.texture
      downsample.uniforms.pixel.value.set(1/source.width,1/source.height)
      downsample.uniforms.first.value=i===0
      draw(downsample,blur[i])
    }
    let n=0
    for(const s of ctx.heatSources) {
      point.set(s.x,s.y+.23,s.z)
      const d2=point.distanceToSquared(camera.position)
      if(d2>17.64)continue
      point.project(camera)
      if(point.z>1.||point.z<0 ||Math.abs(point.x)>1.36)continue
      const distance=Math.sqrt(d2)
      heat[n++].set(.5*point.x+.5,.5*point.y+.5,(s.radius+.07)/distance*.92,Math.min(1,s.strength))
      if(n===heat.length) break
    }
    for(;n<heat.length;n++)heat[n].w=0
    combine.uniforms.rain.value=T.MathUtils.damp(combine.uniforms.rain.value,ctx.sheltered?.08:1,1.28,dt)
    draw(combine,null)
  }
  let curW=0,curH=0
  function resize(w,h,pixelRatio=1) {
    const nw=Math.floor(w*pixelRatio),nh=Math.floor(h*pixelRatio)
    if(nw===curW && nh===curH)return
    curW=nw;curH=nh
    renderer.setSize(nw,nh,false)
    frame.setSize(nw,nh)
    if(!ctx.compact){
      radiance.setSize(nw,nh)
      resolved.setSize(nw,nh)
      nearGI.setSize(Math.ceil(nw*.5),Math.ceil(nh*.5))
      storeHistory.uniforms.nearPixel.value.set(1/nearGI.width,1/nearGI.height)
    }
    previousPosition.set(0,-50,0)
    haze.setSize(Math.ceil(nw*.25),Math.ceil(nh*.25))
    filmOffset.setSize(Math.ceil(nw*.5),Math.ceil(nh*.5))
    wetFilm.uniforms.texel.value.set(1/filmOffset.width,1/filmOffset.height)
    const fraction=ctx.compact?.39:(ctx.perf?.mirrorScale??.54)
    mirror.setSize(Math.ceil(nw*fraction),Math.ceil(nh*fraction))
    mirrorAge=10
    combine.uniforms.pixel.value.set(1/nw,1/nh)
    blur.forEach((t,i)=>t.setSize(Math.ceil(nw/2**(i+1)),Math.ceil(nh/2**(i+1))))
  }
  function setSamples(n) {
    const next=ctx.compact?0:n
    if(frame.samples===next)return
    frame.samples=next
    frame.dispose()
  }
  // Touch every static batch while the loading screen is still up. This
  // allocates the buffers and compiles the exact HDR material variants used
  // in the walk. Draw a single triangle per batch into a tiny target.
  function warmup(ground,rain){
    const tiny=target(4,4,{depthBuffer:true})
    const ranges=new Map(),culled=[]
    const extras=(ctx.preloadMeshes??[]).map(([geometry,source])=>new T.Mesh(geometry,source.material))
    for(const mesh of extras)ctx.scene.add(mesh)
    const hide=[ground,rain]
    for(const mesh of hide)mesh.visible=false
    ctx.scene.traverseVisible(o=>{
      if(!o.isMesh)return
      if(o.frustumCulled){o.frustumCulled=false;culled.push(o)}
      const g=o.geometry
      if(!ranges.has(g)){
        ranges.set(g,g.drawRange.count)
        g.setDrawRange(g.drawRange.start,Math.min(3,g.drawRange.count))
      }
    })
    try{
      renderer.setRenderTarget(tiny)
      renderer.render(ctx.scene,camera)
      if(ctx.updateProbe){
        const face=camera.clone()
        face.layers.set(4)
        renderer.render(ctx.scene,face)
      }
    }finally{
      renderer.setRenderTarget(null)
      tiny.dispose()
      for(const [g,count] of ranges)g.setDrawRange(g.drawRange.start,count)
      for(const o of culled)o.frustumCulled=true
      for(const mesh of hide)mesh.visible=true
      for(const mesh of extras)ctx.scene.remove(mesh)
      delete ctx.preloadMeshes
    }
  }
  return {mirror,render,resize,setSamples,warmup}
}
