import * as T from 'three'
import {atlasCell,weather,variation} from './archFinishes.js'

// Fairings lofted between rounded rectangular sections. Heights and fore/aft
// limits are in metres. The rear wheel arch clears the under-seat storage tub.
function loft(rings,n=16,shape=.7) {
  const positions=[],uv=[],indices=[]
  const rounded=a=>Math.sign(a)*Math.abs(a)**shape
  rings.forEach(([height,width,rear,front],j)=>{
    for(let i=0;i<n;i++) {
      const a=i*2*Math.PI/n
      const x=width*rounded(Math.sin(a)),z=(rear+front+(front-rear)*rounded(Math.cos(a)))*.5
      positions.push(x,height,z)
      uv.push(x*1.87+.5,z+.824)
      if(j>0){
        const lo=(j-1)*n+i,hi=(j-1)*n+(i+1)%n
        indices.push(lo,hi,lo+n,hi,hi+n,lo+n)
      }
    }
  })
  const end=(rings.length-1)*n
  for(let i=1;i<n-1;i++)indices.push(0,i+1,i,end,end+i,end+i+1)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

export function scooterParts(k){
  const {draw,line,finish,box,canvas,group}=k
  const rear=loft([
    [.245,.115,-.27,-.128],[.263,.16,-.309,-.018],[.37,.203,-.376,.052],
    [.476,.222,-.726,.061],[.514,.237,-.815,.048],[.594,.234,-.862,.039],
    [.636,.219,-.832,.02],[.651,.195,-.786,-.007],[.658,.01,-.453,-.421]
  ])
  const leather=loft([
    [.627,.184,-.779,-.016],[.646,.215,-.801,.018],[.713,.221,-.789,.011],
    [.752,.208,-.773,-.013],[.758,.19,-.737,-.118],[.784,.186,-.704,-.359],
    [.795,.169,-.639,-.449],[.801,.003,-.557,-.553]
  ],18,.78)
  const shield=loft([
    [.206,.133,.315,.434],[.218,.176,.282,.441],[.323,.195,.302,.468],
    [.483,.212,.334,.529],[.557,.226,.332,.614],[.677,.238,.311,.619],
    [.756,.218,.303,.543],[.82,.105,.306,.429],[.829,.022,.335,.383]
  ])
  const pocket=loft([[.293,.157,.288,.398],[.546,.197,.286,.411],[.725,.209,.262,.428],
    [.759,.174,.258,.35],[.783,.01,.281,.289]],14)
  const bars=loft([[.866,.048,.321,.395],[.906,.189,.254,.475],[.96,.245,.25,.492],
    [1.022,.216,.266,.445],[1.058,.113,.285,.388],[1.064,.001,.327,.329]],14)
  const fender=loft([[.372,.077,.374,.796],[.427,.087,.383,.807],[.458,.079,.434,.764],
    [.474,.054,.519,.697],[.478,.002,.585,.597]],12)
  const lens=loft([[.888,.04,.446,.491],[.929,.127,.438,.519],[.989,.122,.429,.503],
    [1.022,.074,.424,.476],[1.027,.004,.421,.435]],12)
  const bezel=loft([[.879,.038,.427,.483],[.924,.136,.423,.514],[.99,.131,.423,.492],
    [1.027,.081,.425,.471],[1.034,.012,.421,.431]],12)
  const black=finish(0x121518,.49,.17),silver=finish(0xd4d1b9,.21,.67)
  const orange=finish(0xb74c13,.24,.25),tail=finish(0x961411,.199,.31)
  const plate=canvas(1024,1024,(c,w,h)=>{
    const r=variation(71831)
    c.textAlign='center'
    for(let j=0;j<32;j++) {
      const x=128+j%4*256,y=64+Math.floor(j/4)*128
      c.fillStyle='#eeeade';c.fillRect(x-128,y-64,256,128)
      c.strokeStyle='#787974';c.lineWidth=3;c.strokeRect(x-123,y-59,246,118)
      c.fillStyle='#151915'
      c.font='bold 22px Market';c.fillText('台 灣',x,y-29)
      const letters='ACDEFHKLMNPQRTUWXY'
      const code=()=>letters[Math.floor(r(0,letters.length))]
      c.font='bold 65px Market'
      c.fillText(code()+code()+code()+'-'+Math.floor(r(100,999)),x,y+41,224)
      for(const a of [-1,1])c.fillRect(x+a*96-5,y-45,10,10)
    }
    weather(c,w,h,r,.491)
  },0)
  let idx=0
  return (p,body,seat)=>{
    draw(p,rear,body,0,0,0)
    draw(p,leather,seat,0,0,0)
    draw(p,shield,body,0,0,0)
    draw(p,pocket,black,0,0,0)
    draw(p,bars,body,0,0,0)
    draw(p,fender,body,0,0,0)
    draw(p,bezel,black,0,0,0)
    draw(p,lens,silver,0,0,.001)
    // Inset air intake and the dark rubber sleeve round the steering shaft.
    for(let j=0;j<4;j++){
      box(p,black,0,.571+j*.021,.615+j*.0014,.071+j*.014,.011,.012)
    }
    box(p,black,0,.711,.585,.038,.045,.025).rotation.x=-.681
    box(p,silver,0,.712,.596,.027,.034,.014).rotation.x=-.681
    k.cylinder(p,black,0,.832,.354,.073,.048)
    for(let j=0;j<2;j++)k.cylinder(p,black,0,.854+j*.022,.354,.068,.012)
    for(const s of [-1,1]) {
      // Fairing cutlines, amber indicators and reflector stripes.
      line(p,black,[.217*s,.469,.463],[.192*s,.73,.541],.007)
      line(p,black,[.192*s,.73,.541],[.074*s,.784,.514],.007)
      line(p,silver,[.151*s,.699,.575],[.121*s,.598,.606],.024)
      line(p,orange,[.156*s,.694,.581],[.125*s,.611,.619],.018)
      line(p,black,[.211*s,.466,-.193],[.231*s,.533,-.537],.006)
      for(let j=0;j<4;j++){
        box(p,black,s*(.213+j*.003),.404+j*.022,-.2-j*.029,.008,.012,.127).rotation.x=.193
      }
      line(p,silver,[.222*s,.476,-.267],[.237*s,.56,-.563],.006)
      line(p,silver,[.237*s,.57,-.563],[.231*s,.558,-.479],.007)
      line(p,black,[.204*s,.642,-.063],[.218*s,.644,-.678],.005)
      line(p,tail,[.144*s,.568,-.823],[.012*s,.593,-.865],.037)
      box(p,black,.199*s,.254,.11,.028,.073,.561)
      box(p,silver,.215*s,.267,.122,.007,.011,.532)
    }
    const mudguard=group(p,0,.434,-.846)
    mudguard.rotation.x=.25
    box(mudguard,black,0,-.011,.009,.194,.231,.038)
    box(mudguard,black,0,.017,-.008,.226,.122,.023)
    draw(mudguard,atlasCell(idx++%32,4,8,.007),plate,0,.017,-.021,.214,.107).rotation.y=Math.PI
    box(mudguard,tail,0,-.075,-.012,.094,.022,.008)
    box(p,black,0,.79,.286,.073,.037,.024)
    line(p,silver,[0,.827,.36],[0,.916,.354],.051)
  }
}
