import * as T from 'three'
import { luminaireGrid, lampsGLSL } from './practicals.js'
import { reflectionGLSL } from './probe.js'

// Irradiance volume. We splat the lights and their first directional moment
// into a 37.6 x 17.6 x 97.6 m grid. Opaque market surfaces act as diffuse
// secondary emitters. This is built once, then sampled per fragment, so the
// number of practical lamps doesn't affect the cost of drawing a surface.
const X0=-18.8,Y0=-.4,Z0=-75.2
const limit=(x,m)=>Math.min(Math.max(x,0),m-1)
function volume(W,H,D,rgb,alpha) {
  const count=W*H*D
  const data=new Uint16Array(count*4), half=T.DataUtils.toHalfFloat
  for(let i=0;i<count;i++){
    data[4*i]=half(rgb[i*3])
    data[4*i+1]=half(rgb[i*3+1])
    data[4*i+2]=half(rgb[i*3+2])
    data[4*i+3]=half(alpha?alpha[i]:1)
  }
  const tex=new T.Data3DTexture(data,W,H,D)
  tex.type=T.HalfFloatType
  tex.format=T.RGBAFormat
  tex.minFilter=tex.magFilter=T.LinearFilter
  tex.needsUpdate=true
  return {value:tex}
}
export const gridGLSL=`
uniform highp sampler3D uDirect;
uniform highp sampler3D uBounce;
uniform highp sampler3D uMoment;
vec3 gridUVW(vec3 pos) { return (pos-vec3(-18.8,-.4,-75.2))/vec3(37.6,17.6,97.6); }
vec3 lightAt(vec3 pos) {
  vec3 coord=gridUVW(pos);
  return texture(uDirect,coord).rgb + texture(uBounce,coord).rgb;
}
`
export function lightField(ctx) {
  // Keep the physical extents and shader coordinates fixed on phones.
  // A smaller solve also reduces peak transient memory during the two sweeps.
  const lean=ctx.mobile||ctx.compact
  const [W,H,D]=lean?[70,33,183]:[94,44,244]
  const layer=W*H,count=layer*D,step=lean?17.6/H:.4,stepX=lean?37.6/W:.4
  const cluster=ctx.compact?null:luminaireGrid(ctx,W,H,D)
  const direct=new Float32Array(3*count), moment=new Float32Array(3*count), bounce=new Float32Array(3*count)
  const opacity=new Uint8Array(count), diffuse=new Uint8Array(3*count)
  // Conservative voxels for walls, canopies, carts and the road. Thin wires
  // and transparent sheets have negligible blocking area at this resolution.
  const box = new T.Box3(), size=new T.Vector3()
  ctx.world.updateMatrixWorld(true)
  function voxelize(min,max,r,g,b,strength) {
    const x0=limit(Math.floor((min.x-X0)/stepX),W),x1=limit(Math.floor((max.x-X0)/stepX),W)
    const y0=limit(Math.floor((min.y-Y0)/step),H),y1=limit(Math.floor((max.y-Y0)/step),H)
    const z0=limit(Math.floor((min.z-Z0)/step),D),z1=limit(Math.floor((max.z-Z0)/step),D)
    for(let z=z0;z<=z1;z++)for(let y=y0;y<=y1;y++)for(let i=z*layer+y*W+x0,end=i+x1-x0;i<=end;i++){
      if (opacity[i]>strength) continue
      opacity[i]=strength
      diffuse[i*3]=r; diffuse[i*3+1]=g; diffuse[i*3+2]=b
    }
  }
  voxelize({x:-24,y:-.2,z:-77},{x:24,y:-.01,z:30},40,42,47,255)
  ctx.world.traverseVisible(o=>{
    if(!o.isMesh || !o.material.color || o.material.transparent || o.isInstancedMesh) return
    if(!o.geometry.boundingBox) o.geometry.computeBoundingBox()
    box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)
    box.getSize(size)
    const {x,y,z}=size, area=x*y+y*z+z*x
    if(area<.22|| (Math.min(x,y,z)<.02 && area>50 && o.geometry.isBufferGeometry && o.geometry.type==='TubeGeometry'))return
    const col=o.material.color, factor=o.material.map?.isTexture?110:164
    voxelize(box.min,box.max,Math.min(col.r,1)*factor+18,Math.min(col.g,1)*factor+18,Math.min(col.b,1)*factor+18,area<.7?70:area<1.8?135:210)
  })
  const skyVisibility=new Float32Array(count)
  for(let k=0;k<D;k++)for(let i=0;i<W;i++){
    let sky=1
    for(let j=H-1;j>=0;j--){
      const at=k*layer+j*W+i
      skyVisibility[at]=sky
      sky=Math.min(1,sky*(1-.0039*opacity[at])+.023)
    }
  }
  for(const [lampIndex,{x,y,z,color,power,radius,fixture}] of ctx.lamps.entries()){
    const r=Math.min(radius,11), rr=r*r, c=new T.Color(color)
    const u=(x-X0)/stepX-.5,v=(y-Y0)/step-.5,w=(z-Z0)/step-.5
    const xa=limit(Math.floor(u-r/stepX),W),xb=limit(Math.ceil(u+r/stepX),W)
    const ya=limit(Math.floor(v-r/step),H),yb=limit(Math.ceil(v+r/step),H)
    const za=limit(Math.floor(w-r/step),D),zb=limit(Math.ceil(w+r/step),D)
    for(let k=za;k<=zb;k++)for(let j=ya;j<=yb;j++)for(let i=xa;i<=xb;i++){
      const dx=(u-i)*stepX,dy=(v-j)*step,dz=(w-k)*step,d2=dx*dx+dy*dy+dz*dz
      if(d2>rr) continue
      const index=3*(i+j*W+k*layer)
      let att=power*(1-d2/rr)**2/(d2+.26)
      if(cluster && att>.009)cluster.insert(i+j*W+k*layer,lampIndex,att*(fixture?1.57:1))
      if(d2>1.05) {
        const n=Math.floor(Math.sqrt(d2)/step)
        for(let q=1;q<n;q++){
          const l=q/n, a=Math.round(i+(u-i)*l),b=Math.round(j+(v-j)*l),d=Math.round(k+(w-k)*l)
          if(a>=0&&a<W&&b>=0&&b<H&&d>=0&&d<D)att*=1-opacity[a+b*W+d*layer]*.00265
        }
      }
      const lum=att*(c.r*.3+c.g*.5+c.b*.2)/Math.sqrt(.05+d2)
      direct[index]+=att*c.r; direct[index+1]+=att*c.g; direct[index+2]+=att*c.b
      moment[index]+=dx*lum; moment[index+1]+=dy*lum; moment[index+2]+=dz*lum
    }
  }
  // Solve for two diffuse bounces with separable two-way transport sweeps,
  // losing energy at each hop and attenuating through solid cells.
  const scratch=new Float32Array(3*count)
  for(let pass=0;pass<2;pass++) {
    for(let i=0;i<count*3;i++){
      const incident=pass===0?direct[i]:bounce[i]
      scratch[i]=Math.min(6,incident)*diffuse[i]/255*opacity[Math.floor(i/3)]/255
    }
    for(const [stride,dim] of [[1,W],[W,H],[layer,D]]){
      for(let start=0;start<count;start+=stride*dim)for(let offset=start;offset<start+stride;offset++){
        for(const sign of [-1,1]){
          let r=0,g=0,b=0
          for(let j=0,i=sign>0?offset:offset+(dim-1)*stride;j<dim;j++,i+=sign*stride){
            const t=3*i,f=.8-opacity[i]*.002
            r=r*f+scratch[t]*.22; g=g*f+scratch[t+1]*.22; b=b*f+scratch[t+2]*.22
            scratch[t]=scratch[t]*.65+r*.48
            scratch[t+1]=scratch[t+1]*.65+g*.48
            scratch[t+2]=scratch[t+2]*.65+b*.48
          }
        }
      }
    }
    for(let i=0;i<count*3;i++) bounce[i]+=scratch[i]*.66
  }
  for(let i=0;i<count*3;i+=3){
    const inv=1/(direct[i]*.3+direct[i+1]*.5+direct[i+2]*.2+.001)
    moment[i]*=inv;moment[i+1]*=inv;moment[i+2]*=inv
  }
  return {
    uDirect:volume(W,H,D,direct),uBounce:volume(W,H,D,bounce,skyVisibility),
    uMoment:volume(W,H,D,moment,cluster?.threshold()),...cluster?.uniforms
  }
}

// Reproject short glossy rays into the last complete HDR image. Its alpha
// contains linear eye depth in metres. Deep discontinuities, open edges and
// rays behind the viewer leave the convolved environment probe in place.
const glossyGLSL=`
uniform sampler2D uSceneHistory;
uniform mat4 uPreviousPV;
uniform float uHistoryValid;
uniform float uPassMode, uQuality, uLocalDist, uShadowDist, uSSRMaxRough, uSSRMaxDist, uSSRSteps;
vec4 glossyRay(vec3 origin,vec3 dir,float spread){
  vec4 start=uPreviousPV*vec4(origin,1.);
  vec4 ray=uPreviousPV*vec4(dir,0.);
  float t=.024,prev=.0;
  int maxSteps=int(uSSRSteps+.5);
  for(int i=0;i<14;i++){
    if(i>=maxSteps)break;
    vec4 clip=start+ray*t;
    vec2 uv=.5+.5*clip.xy/max(.045,clip.w);
    vec2 border=min(uv,1.-uv);
    if(clip.w<.065||min(border.x,border.y)<.0)break;
    float depth=textureLod(uSceneHistory,uv,0.).a;
    float diff=clip.w-depth;
    if(diff>.0025){
      if(diff>.075+.39*t || i==0)break;
      float end=t;
      for(int j=0;j<3;j++){
        float mid=(prev+end)*.5;
        vec4 test=start+ray*mid;
        vec2 hit=.5+.5*test.xy/test.w;
        if(test.w>textureLod(uSceneHistory,hit,0.).a)end=mid;
        else prev=mid;
      }
      clip=start+ray*end;
      uv=.5+.5*clip.xy/clip.w;
      float dz=clip.w-textureLod(uSceneHistory,uv,0.).a;
      float strength=smoothstep(.005,.105,min(border.x,border.y))
         *smoothstep(.028,.089,end)*(1.-smoothstep(.024,.145+.21*end,dz))*(1.-smoothstep(1.8,3.6,end));
      float lod=log2(1.+float(textureSize(uSceneHistory,0).y)*spread*spread*.29*end/clip.w);
      return vec4(textureLod(uSceneHistory,uv,min(lod,6.)).rgb,strength);
    }
    prev=t;
    t=t*1.31+.018;
  }
  return vec4(0.);
}
`

export function illuminate(ctx) {
  const done=new Set()
  const perfU={
    uPassMode:ctx.perf?.uPassMode??{value:0},
    uQuality:ctx.perf?.uQuality??{value:0},
    uLocalDist:ctx.perf?.uLocalDist??{value:19},
    uShadowDist:ctx.perf?.uShadowDist??{value:13.5},
    uSSRMaxRough:ctx.perf?.uSSRMaxRough??{value:.54},
    uSSRMaxDist:ctx.perf?.uSSRMaxDist??{value:6.5},
    uSSRSteps:ctx.perf?.uSSRSteps??{value:14}
  }
  ctx.history={
    uSceneHistory:{value:null},uPreviousPV:{value:new T.Matrix4()},uHistoryValid:{value:0},
    uPreviousShop:{value:null},uCurrentShop:{value:null},uShopFade:{value:new T.Vector2()},
    uCenter:{value:new T.Vector3()},uLastCenter:{value:new T.Vector3()}
  }
  ctx.scene.traverse(o=>{
    for(const m of Array.isArray(o.material)?o.material:[o.material]){
      if(!m?.isMeshStandardMaterial||done.has(m))continue
      done.add(m)
      const old=m.onBeforeCompile, encoded=m.userData.encoded, glow=m.userData.vertexGlow
      const key=m.customProgramCacheKey()
      m.customProgramCacheKey=()=>key+'-irradiance-'+!!encoded+'-'+!!glow
      m.onBeforeCompile=(s,renderer)=>{
        old.call(m,s,renderer)
        Object.assign(s.uniforms,ctx.grid,ctx.history,perfU)
        if(encoded){
          const varying='varying vec2 vFactors;\n'+(glow?'varying vec3 vGlow;\n':'')
          s.vertexShader=varying+'attribute vec2 factors;\n'+(glow?'attribute vec3 glow;\n':'')+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFactors=factors;'+(glow?'vGlow=glow;':''))
          s.fragmentShader=varying+s.fragmentShader
            .replace('#include <roughnessmap_fragment>',T.ShaderChunk.roughnessmap_fragment.replace('= roughness;', '= vFactors.x;'))
            .replace('#include <metalnessmap_fragment>',T.ShaderChunk.metalnessmap_fragment.replace('= metalness;', '= vFactors.y;'))
          if(glow)s.fragmentShader=s.fragmentShader.replace('totalEmissiveRadiance = emissive;', 'totalEmissiveRadiance = vGlow;')
        }
        s.fragmentShader=gridGLSL+lampsGLSL+glossyGLSL+(ctx.mobile?'':reflectionGLSL)+s.fragmentShader.replace('#include <lights_fragment_end>',`
        #include <lights_fragment_end>
        vec3 Nw = inverseTransformDirection(normal, viewMatrix);
        vec3 Vw = inverseTransformDirection(normalize(vViewPosition),viewMatrix);
        vec3 wp = cameraPosition - (vec4(vViewPosition,0.) * viewMatrix).xyz;
        vec3 p = gridUVW(wp+.11*Nw);
        vec3 E = texture(uDirect,p).rgb;
        vec4 field=texture(uMoment,p);
        vec3 L = field.xyz;
        vec4 bounced = texture(uBounce,p);
        float sky=bounced.a;
        float d = min(1.,length(L));
        vec3 ambient = mix(vec3(.011,.012,.017),vec3(.038,.066,.119),sky*(.66+.34*Nw.y));
        vec3 indirect = E*(.118*(1.-d)+max(.009,dot(L,Nw)*.21))+bounced.rgb*.78;
        vec3 localDiffuse=vec3(0.),localSpec=vec3(0.);
        vec3 R=reflect(-Vw,Nw);
        float nv=max(.02,dot(Nw,Vw));
        float viewDist=length(vViewPosition);
        float nearWeight=uPassMode>.5?0.:1.-smoothstep(uLocalDist*.55,uLocalDist,viewDist);
        if(nearWeight>0.){
          vec4 ids=texture(uCluster,p);
          float softShadow=(viewDist<uShadowDist*.62 && uQuality<1.5)?1.:0.;
          for(int j=0;j<${ctx.mobile?3:4};j++){
            int id=int(ids[j]+.5);
            if(id==0)break;
            vec4 lamp=texelFetch(uLuminaires,ivec2(0,id),0);
            vec3 delta=lamp.xyz-wp;
            float d2=dot(delta,delta);
            float rr=lamp.w*lamp.w;
            if(d2>=rr)continue;
            vec3 Li=delta*inversesqrt(d2+.00001);
            float nl=dot(Li,Nw);
            if(nl<.001)continue;
            vec4 tint=texelFetch(uLuminaires,ivec2(1,id),0);
            float atten=pow2(max(0.,1.-d2/rr))/(d2+.26);
            float score=max(tint.r,max(tint.g,tint.b))*atten;
            float confidence=smoothstep(field.w*.75,field.w*1.77+.016,score);
            if(confidence<=.001)continue;
            float visibility=viewDist<uShadowDist?castShadow(delta,tint.a,nl,softShadow):1.;
            vec3 energy=tint.rgb*atten*nl*visibility*confidence;
            localDiffuse+=energy;
            vec3 H=normalize(Li+Vw);
            float nh=max(.0,dot(Nw,H));
            float vh=saturate(dot(Vw,H));
            float a=min(1.,pow2(material.roughness)+.021+.02/(d2+.1));
            vec3 fres=F_Schlick(material.specularColor,1.,vh);
            localSpec+=energy*fres*min(23.,D_GGX(a,nh)*V_GGX_SmithCorrelated(a,nl,nv));
          }
          // Coarse occlusion in the irradiance grid still applies to the
          // explicitly evaluated lights. This stops light leaking through walls.
          float rel=dot(E,vec3(.33))/(.01+dot(localDiffuse,vec3(.33)));
          float transmission=clamp(rel*2.,.08,1.);
          localDiffuse*=transmission;
          localSpec*=transmission;
        }
        reflectedLight.indirectDiffuse*=.092+.067*sky;
        reflectedLight.indirectSpecular*=.84;
        ${ctx.mobile?'':`
        if(uPassMode<.5 && uShopFade.x>.5 && material.roughness<.76){
          vec3 sep=wp-uCenter;
          float weight=(1.-smoothstep(1.53,6.3,length(sep)))*(1.-smoothstep(.4,.76,material.roughness));
          if(weight>.01){
            vec3 fresh=shopLight(wp,R,material.roughness);
            vec3 fres=F_Schlick(material.specularColor,1.,nv);
            reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,fresh*fres*.813,weight*.8);
          }
        }
        `}
        if(uPassMode<.5 && uHistoryValid>.5 && cameraPosition.y>.0 && material.roughness<uSSRMaxRough && viewDist<uSSRMaxDist && dot(R,Vw)<.72){
          vec4 hit=glossyRay(wp+Nw*.009,R,material.roughness);
          vec3 fres=F_Schlick(material.specularColor,1.,nv);
          float blend=hit.a*(1.-smoothstep(.24,uSSRMaxRough,material.roughness))*(1.-smoothstep(uSSRMaxDist*.63,uSSRMaxDist,viewDist));
          reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,
            min(hit.rgb,vec3(7.))*fres*.92,blend*(.79-.51*material.roughness));
        }
        vec3 broad=E*(.126*(1.-d)+max(.015,dot(L,Nw)));
        vec3 fill=mix(broad*.43+bounced.rgb*.38,indirect*.215+broad*.136+localDiffuse*.318,nearWeight);
        reflectedLight.indirectDiffuse += material.diffuseColor*(ambient+fill);
        reflectedLight.indirectSpecular += nearWeight*localSpec*.75;
        `)
      }
    }
  })
  ctx.scene.add(new T.HemisphereLight(0xa1c5ff,0x9f806c,.12))
  const sky=new T.DirectionalLight(0xb7d6ff,.072)
  sky.position.set(-4,10,3)
  ctx.scene.add(sky)
}

export const noiseGLSL=`
float hash(vec2 p){
  vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 x){
  vec2 p=floor(x),f=fract(x);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(p),hash(p+vec2(1.,0.)),f.x),
             mix(hash(p+vec2(0.,1.)),hash(p+1.),f.x),f.y);
}
`
export function turbulence() {
  const field=new Uint8Array(40**3)
  let seed=775945
  for(let i=0;i<field.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    field[i]=seed>>>24
  }
  const tex=new T.Data3DTexture(field,40,40,40)
  tex.format=T.RedFormat;tex.minFilter=tex.magFilter=T.LinearFilter
  tex.wrapS=tex.wrapT=tex.wrapR=T.RepeatWrapping;tex.needsUpdate=true
  return {value:tex}
}
export function addSky(ctx){
  const sky=new T.Mesh(new T.SphereGeometry(95,36,20),new T.ShaderMaterial({
    depthWrite:false,side:T.BackSide,uniforms:{time:ctx.time,cloudNoise:ctx.turbulence,uPassMode:ctx.perf?.uPassMode??{value:0}},
    vertexShader:`varying vec3 eye;
      void main(){eye=position; gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);}`,
    fragmentShader:`varying vec3 eye; uniform float time, uPassMode;
    uniform highp sampler3D cloudNoise;
    ${noiseGLSL}
    void main(){
      vec3 d=normalize(eye);
      vec2 uv=d.xz/max(.04,d.y+.15);
      float cloud=0.,tr=1.;
      vec3 origin=vec3(cameraPosition.x*.00014+time*.00071,0.,cameraPosition.z*.00014);
      if(uPassMode<.5){
        for(int i=0;i<5;i++){
          float h=.05+.0056*float(i);
          vec3 at=origin+h*vec3(uv.x,1.,uv.y);
          float vapor=texture(cloudNoise,at).r+.52*texture(cloudNoise,at*2.35).r
             +.28*texture(cloudNoise,at*5.4).r;
          float density=smoothstep(.52,1.32,vapor)*.37;
          cloud+=density*tr;
          tr*=1.-density;
        }
      }else{
        for(int i=0;i<2;i++){
          float h=.055+.012*float(i);
          vec3 at=origin+h*vec3(uv.x,1.,uv.y);
          float vapor=texture(cloudNoise,at).r+.56*texture(cloudNoise,at*2.6).r;
          float density=smoothstep(.48,1.18,vapor)*.58;
          cloud+=density*tr;
          tr*=1.-density;
        }
      }
      float altitude=smoothstep(.0,.85,d.y);
      vec3 sky=mix(vec3(.018,.034,.074),vec3(.003,.008,.032),altitude);
      gl_FragColor=vec4(sky*(.21+cloud*.91)+vec3(.022,.012,.009)*cloud*cloud,1.);
    }`
  }))
  sky.frustumCulled=false
  sky.renderOrder=100
  ctx.scene.add(sky)
}

// Radiance probe for the metal carts, wet signs and glass. Convolution
// uses the actual HDR stall lighting and signs, before exposure or bloom.
export function captureMarket(ctx,renderer) {
  const gen=new T.PMREMGenerator(renderer)
  const patch=new T.Mesh(new T.PlaneGeometry(160,160),new T.MeshBasicMaterial({color:0x302727}))
  patch.rotation.x=-Math.PI/2;ctx.scene.add(patch)
  const reflection=gen.fromScene(ctx.scene,0,.18,56,{size:ctx.mobile?128:256,position:new T.Vector3(-2.14,1.42,-5.4)})
  ctx.scene.remove(patch);patch.material.dispose();patch.geometry.dispose()
  ctx.scene.environment=reflection.texture
  ctx.scene.environmentIntensity=.72
  gen.dispose()
}

// CPU rasterizers have very limited throughput for the full microfacet
// shader. Keep the same 3D incident-light field, vertex colours, joints and
// mapped albedo, using a diffuse fit with a single soft specular lobe.
export function compactMaterials(ctx){
  const cache=new Map()
  function simpler(m){
    if(!m.isMeshStandardMaterial)return m
    if(cache.has(m))return cache.get(m)
    const mat=new T.MeshBasicMaterial({
      map:m.map,color:m.color,opacity:m.opacity,transparent:m.transparent,
      fog:m.fog,depthWrite:m.depthWrite,depthTest:m.depthTest,
      vertexColors:m.vertexColors,side:m.side,alphaTest:m.alphaTest
    })
    mat.forceSinglePass=true
    const glow=m.userData.vertexGlow
    mat.customProgramCacheKey=()=>glow?'compactGlow':'compact'
    mat.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,ctx.grid,{shine:{value:(1-m.roughness)*(.15+m.metalness)}})
      const decl='varying vec3 vLitWorld, vLitNormal;\n'+(glow?'varying vec3 vGlow;\n':'')
      shader.vertexShader=decl+(glow?'attribute vec3 glow;\n':'')+shader.vertexShader
        .replace('#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )','#if 1')
        .replace('#include <project_vertex>',`#include <project_vertex>
        vLitWorld=cameraPosition+(vec4(mvPosition.xyz,0.)*viewMatrix).xyz;
        vLitNormal=(vec4(transformedNormal,0.)*viewMatrix).xyz;
        ${glow?'vGlow=glow;':''}`)
      shader.fragmentShader=gridGLSL+decl+'uniform float shine;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 N=normalize(vLitNormal)*(gl_FrontFacing?1.:-1.);
        vec3 uvw=gridUVW(vLitWorld+N*.12);
        vec3 I=texture(uDirect,uvw).rgb;
        vec3 B=texture(uBounce,uvw).rgb;
        vec3 L=texture(uMoment,uvw).rgb;
        outgoingLight*=vec3(.105,.12,.149)+.08*N.y+I*(.096+.31*max(0.,dot(N,L)))+.39*B;
        vec3 R=reflect(normalize(vLitWorld-cameraPosition),N);
        outgoingLight+=shine*I*pow(max(0.,dot(R,L)),8.);
        ${glow?'outgoingLight+=vGlow;':''}
        #include <opaque_fragment>`)
    }
    cache.set(m,mat)
    return mat
  }
  ctx.scene.traverse(o=>{
    if(o.material)o.material=Array.isArray(o.material)?o.material.map(simpler):simpler(o.material)
  })
}
