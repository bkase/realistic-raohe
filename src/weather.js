import * as T from 'three'
import {gridGLSL,noiseGLSL} from './light.js'
import {rainFieldGLSL} from './pavement.js'

// All precipitation shares the same height field as the road and audio.
export function weather(ctx) {
  const group=new T.Group()
  group.name='Downpour'
  ctx.scene.add(group)
  let seed=177
  function random(){ seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296 }
  function particles(values,vertex,fragment,material={},extra={}){
    const quad=new T.PlaneGeometry()
    const g=new T.InstancedBufferGeometry()
    g.index=quad.index; g.attributes={...quad.attributes}
    g.setAttribute('param',new T.InstancedBufferAttribute(new Float32Array(values),4))
    g.instanceCount=values.length/4
    const mesh=new T.Mesh(g,new T.ShaderMaterial({
      uniforms:{time:ctx.time,...ctx.mask,...ctx.grid,...extra},
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      ...material,
      vertexShader:`attribute vec4 param;
        uniform float time;
        varying vec2 v; varying vec4 color;
        ${gridGLSL}
        ${rainFieldGLSL}
        ${noiseGLSL}
        void main(){
          v=position.xy*2.;
          ${vertex}
        }`,
      fragmentShader:`varying vec2 v; varying vec4 color; uniform float time; ${fragment}`
    }))
    mesh.frustumCulled=false
    mesh.renderOrder=4
    group.add(mesh)
    return mesh
  }
  const rain=[],impact=[],fall=[]
  for(let i=0;i<(ctx.compact?6800:19400);i++)rain.push(random(),random(),random(),random())
  for(let i=0;i<(ctx.compact?850:2650);i++)impact.push(random(),random(),random(),random())
  const rainMax=rain.length/4,impactMax=impact.length/4
  const rainMesh=particles(rain,`
    float speed=6.8+param.w*3.7, t=time*speed;
    float span=param.w>.68 ? 15. : 34.;
    float y=mod(param.y*15.-t,15.);
    float sway=sin(time*.83+param.z*27.);
    vec2 pos=param.xz*span+vec2(-.052*y+.075*sway,.011*y);
    pos=mod(pos-cameraPosition.xz+span*.5,span)-span*.5+cameraPosition.xz;
    vec3 p=vec3(pos.x,y,pos.y);
    vec4 mvC=viewMatrix*vec4(p,1.);
    vec4 clipC=projectionMatrix*mvC;
    if(-mvC.z<.39 || abs(clipC.x)>clipC.w*1.2+.25 || abs(clipC.y)>clipC.w*1.2+.45){gl_Position=vec4(2.,2.,2.,1.);return;}
    float dist=length(p-cameraPosition);
    if(dist<.46){gl_Position=vec4(2.,2.,2.,1.);return;}
    float h=shelterAt(pos).x;
    if(y<h){gl_Position=vec4(2.,2.,2.,1.);return;}
    float len=min(y-h,.048+param.w*param.w*.122);
    vec3 lamp=lightAt(p);
    vec4 mv=viewMatrix*vec4(p+vec3(-.052-.024*sway,1.,.011)*position.y*len,1.);
    mv.x+=position.x*(.00135+.0013*param.w+.00106*dist);
    gl_Position=projectionMatrix*mv;
    vec3 tint=vec3(.41,.55,.77)+min(vec3(4.),lamp)*.96;
    float intensity=(.096+.185*param.w)*min(1.,4.9/dist)*smoothstep(.48,1.28,-mv.z);
    color=vec4(tint,intensity);
  `,`void main(){
    float density=(1.-abs(v.x))*(1.-v.y*v.y);
    gl_FragColor=vec4(color.rgb,color.a*max(0.,density));
  }`)
  const impactMesh=particles(impact,`
    float age=fract(time*2.42+param.z*84.);
    if(age>.45){gl_Position=vec4(2.,2.,2.,1.);return;}
    vec2 pos=mod(param.xy*15.-cameraPosition.xz+7.5,15.)+cameraPosition.xz-7.5;
    vec4 mv0=viewMatrix*vec4(pos.x,0.,pos.y,1.);
    vec4 mv1=mv0+viewMatrix[1]*(cameraPosition.y+.1);
    if(max(-mv0.z,-mv1.z)<.05 || min(-mv0.z,-mv1.z)>8.5){gl_Position=vec4(2.,2.,2.,1.);return;}
    if(-mv0.z>=.05 && -mv1.z>=.05){
      vec4 c0=projectionMatrix*mv0, c1=projectionMatrix*mv1;
      float b0=c0.w*1.15+.15, b1=c1.w*1.15+.15;
      if((c0.x<-b0 && c1.x<-b1) || (c0.x>b0 && c1.x>b1) || (c0.y<-b0 && c1.y<-b1) || (c0.y>b0 && c1.y>b1)){gl_Position=vec4(2.,2.,2.,1.);return;}
    }
    float height=shelterAt(pos).x;
    vec3 p=vec3(pos.x,height+.006,pos.y);
    if(height>cameraPosition.y+.025 || distance(cameraPosition,p)>8.){gl_Position=vec4(2.,2.,2.,1.);return;}
    age/=.45;
    p.y+=.045*(1.-pow(2.*age-1.,2.))*(.3+param.w);
    vec4 mv=viewMatrix*vec4(p,1.);
    vec4 clipC=projectionMatrix*mv;
    if(-mv.z<.05 || -mv.z>8.5 || abs(clipC.x)>clipC.w*1.15+.15 || abs(clipC.y)>clipC.w*1.15+.15){gl_Position=vec4(2.,2.,2.,1.);return;}
    float spin=param.w*6.28;
    v=mat2(cos(spin),-sin(spin),sin(spin),cos(spin))*v;
    mv.xy+=position.xy*vec2(.013+age*.075,.018+age*.036);
    gl_Position=projectionMatrix*mv;
    color=vec4(vec3(.35,.48,.63)+.59*lightAt(p),.45*(1.-age));
  `,`void main(){
    float a=1.-smoothstep(.02,.4,length(v-vec2(.52,.35)))+.75*(1.-smoothstep(.01,.31,length(v-vec2(-.27,.09))))+.69*(1.-smoothstep(.03,.23,length(v-vec2(.07,-.39))));
    gl_FragColor=vec4(color.rgb,a*color.a);
  }`)
  for(const {x,z,w,d,y,parasol} of ctx.roofs){
    if(parasol){
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4
        for(let j=0;j<(i===5?16:4);j++){
          const dx=Math.sin(a)*(w*.5+.021),dz=Math.cos(a)*(d*.5+.021)
          fall.push(x+dx,y-.121,z+dz,random()+(i===5?0:1))
        }
      }
      continue
    }
    if(y>4 || y<1.9 || d<.8) continue
    for(let i=0;i<6;i++) {
      const dx=(Math.abs(x)<1 && random()>.46?1:-Math.sign(x||1))*(w*.5+.045)
      const dz=(random()-.5)*d
      for(let j=0;j<(i===0?30:5);j++)fall.push(x+dx+(random()-.5)*.017,y,z+dz+(random()-.5)*.023,random()+i)
    }
  }
  if(fall.length)particles(fall,`
    float seed=fract(param.w), a=fract(time*(1.36+seed*.22)+seed*28.);
    vec3 p=param.xyz;
    p.y-=param.y*a*a;
    p.x+=a*a*(.097+sin(time*1.7+p.z)*.047)+.034*(seed-.5)*a;
    p.z+=.051*a*(seed-.5)+.007*sin(22.*a+param.z);
    float distanceToCam=distance(p,cameraPosition);
    if(distanceToCam>15.){gl_Position=vec4(2.,2.,2.,1.);return;}
    vec4 mv=viewMatrix*vec4(p,1.);
    vec4 clipC=projectionMatrix*mv;
    if(-mv.z<.12 || abs(clipC.x)>clipC.w*1.15+.15 || abs(clipC.y)>clipC.w*1.15+.25){gl_Position=vec4(2.,2.,2.,1.);return;}
    if(p.y<shelterAt(p.xz).x-.01){gl_Position=vec4(2.,2.,2.,1.);return;}
    float flow=param.w<1. ? smoothstep(-.23,.78,sin(time*1.72+param.z)) : .45;
    float softness=smoothstep(.14,1.33,-mv.z);
    float tail=position.y*(.013+.111*a)*(.68+.48*seed);
    mv.x+=position.x*(.0018+.0013*seed+.00092*distanceToCam+.003*(1.-softness))-.041*tail;
    mv.y+=tail;
    gl_Position=projectionMatrix*mv;
    color=vec4(vec3(.39,.48,.65)+min(vec3(3.),lightAt(p))*.39,
      flow*(.17+.15*seed)*softness*min(1.,7./distanceToCam));
  `,`void main(){gl_FragColor=vec4(color.rgb,color.a*max(0.,1.-abs(v.x))*max(0.,1.-v.y*v.y));}`)

  // A small tiling 3D density field, integrated along the line of sight in
  // overlapping expanding volumes. Light colour is sampled as each puff rises.
  const steam=[]
  for(const source of ctx.heatSources){
    const {x,y,z,radius,strength,kind}=source,smoke=kind==='smoke'
    const amount=Math.floor(12*strength)+4
    for(let i=0;i<amount;i++) {
      const theta=random()*2*Math.PI
      steam.push(x+Math.cos(theta)*radius*.6,y+random()*.044,z+Math.sin(theta)*radius*.6,
        (smoke?-1:1)*(random()+(radius<.09?0:1+Math.floor(Math.min(9,radius*18)))))
    }
  }
  if(steam.length){
    const mesh=particles(steam,`
      float seed=fract(abs(param.w)), age=fract(time*(.41+seed*.28)+seed*10.);
      // The small bowls on the tables give off a short, thin wisp.
      bool bowl=abs(param.w)<1.;
      float size=.065+.032*floor(abs(param.w))+age*(bowl?.21:.69);
      vec3 p=param.xyz;
      p.y+=age*(.76+seed*.43)*(bowl?.42:1.);
      p.x+=age*(.29*sin(time*.93+p.z+seed*3.)-.14);
      p.z+=age*.24*cos(time*1.14+p.x+seed);
      vec4 mv=viewMatrix*vec4(p,1.);
      float a=smoothstep(.0,.12,age)*(1.-smoothstep(.38,1.,age))*smoothstep(.3,1.,-mv.z);
      vec4 clipC=projectionMatrix*mv;
      if(-mv.z>23. || -mv.z<.15 || a<.002 || abs(clipC.x)>clipC.w*1.15+size*2.2 || abs(clipC.y)>clipC.w*1.15+size*2.6){gl_Position=vec4(2.,2.,2.,1.);return;}
      vDist=-mv.z;
      vec3 lamp=lightAt(p);
      mv.xy+=position.xy*size*vec2(1.,1.35);
      gl_Position=projectionMatrix*mv;
      vec3 scattering=min(lamp,vec3(3.8));
      scattering=mix(scattering,vec3(dot(scattering,vec3(.3,.57,.13))),.38);
      color=vec4(vec3(.22,.265,.33)+scattering*.46,(bowl?.049:param.w<0.?.074:.118)*a);
      plume=vec3(v*vec2(.111,.077)+seed,age*.142+seed);
    `,`
      varying vec3 plume;varying float vDist;uniform highp sampler3D fogNoise;uniform float uSteamSlices;
      void main(){
        float dd=dot(v,v);
        if(dd>1.) discard;
        vec3 q=plume+vec3(0.,-time*.067,time*.017);
        float curl=texture(fogNoise,q*1.34).x-.5;
        q.xy+=vec2(.036,.024)*curl;
        int slices=vDist>7.5 ? 2 : max(2,int(uSteamSlices+.5));
        float sum=0.;
        for(int i=0;i<3;i++){
          if(i>=slices) break;
          vec3 p=q+vec3(0.,0.,float(i)*.018);
          float n=texture(fogNoise,p).x+.55*texture(fogNoise,p*2.9+.2).x;
          sum+=smoothstep(.56,1.08,n-.51*dd);
        }
        gl_FragColor=vec4(color.rgb,color.a*sum*(2.04/float(slices))*(1.-dd));
      }`,{blending:T.NormalBlending},{fogNoise:ctx.turbulence,uSteamSlices:ctx.perf?.uSteamSlices??{value:3}})
    mesh.material.vertexShader='varying vec3 plume;\nvarying float vDist;\n'+mesh.material.vertexShader
    mesh.renderOrder=3
  }
  let lastRainScale=-1
  ctx.tick(()=>{
    const s=ctx.perf?.rainScale??1
    if(s===lastRainScale) return
    lastRainScale=s
    rainMesh.geometry.instanceCount=Math.max(1,Math.round(rainMax*s))
    impactMesh.geometry.instanceCount=Math.max(1,Math.round(impactMax*s))
  })
  group.updateMatrix()
  group.updateMatrixWorld(true)
  group.matrixAutoUpdate=false
  group.matrixWorldAutoUpdate=false
  return group
}
