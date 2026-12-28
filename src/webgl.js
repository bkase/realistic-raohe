import {canvas,release} from './assets.js'
import {paint} from './glyphs.js'

// The wire format is defined by abi.blood. All payload offsets are bytes
// relative to the packet base. Keep full-memory views for offset uploads.
export function device(gl,memory,photos,debug,gather) {
  gl.getExtension('EXT_color_buffer_half_float')
  gl.getExtension('OES_texture_float_linear')
  gl.getExtension('OES_texture_half_float_linear')
  if (!gl.getExtension('EXT_color_buffer_float')) throw Error('HDR render targets are required')
  const parallel=gl.getExtension('KHR_parallel_shader_compile')
  const multi=gl.getExtension('WEBGL_multi_draw')
  const aniso=gl.getExtension('EXT_texture_filter_anisotropic')
  const anisotropy=aniso && Math.min(8,gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT))
  const counts=new Int32Array(2048), offsets=new Int32Array(2048)
  const programs=[], pending=[], buffers=[], vaos=[null], textures=[], fbos=[null]
  const targets=[gl.TEXTURE_2D,gl.TEXTURE_2D_ARRAY,gl.TEXTURE_3D,gl.TEXTURE_CUBE_MAP]
  const colors=[], depths=[], bindings=targets.map(()=>Array(31).fill(null))
  let drawColor,drawDepth,editTarget
  const stats={draws:0,triangles:0,geometry:0,texture:0,programs:0,signs:0}
  const decoder=new TextDecoder()
  let u,f,bytes,shorts,base,atlas,page,names
  const text=(p,n)=>decoder.decode(bytes.subarray(p,p+n))
  const views=()=>{
    if (bytes?.buffer===memory.buffer) return
    bytes=new Uint8Array(memory.buffer)
    shorts=new Uint16Array(memory.buffer)
    u=new Uint32Array(memory.buffer)
    f=new Float32Array(memory.buffer)
  }
  const ubos=[592,256].map((size,index)=>{
    const buffer=gl.createBuffer()
    gl.bindBuffer(gl.UNIFORM_BUFFER,buffer)
    gl.bufferData(gl.UNIFORM_BUFFER,size,gl.DYNAMIC_DRAW)
    gl.bindBufferBase(gl.UNIFORM_BUFFER,index,buffer)
    return buffer
  })
  const samplers=[null,...[gl.LINEAR,gl.NEAREST].map((mode,i)=>{
    const s=gl.createSampler()
    gl.samplerParameteri(s,gl.TEXTURE_MIN_FILTER,mode)
    gl.samplerParameteri(s,gl.TEXTURE_MAG_FILTER,mode)
    gl.samplerParameteri(s,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
    gl.samplerParameteri(s,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
    if (!i) gl.samplerParameteri(s,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE)
    return s
  })]

  function compile(type,p,n) {
    const shader=gl.createShader(type)
    gl.shaderSource(shader,text(base+p,n))
    gl.compileShader(shader)
    return shader
  }
  function program(id,v,vl,h,hl,p,n) {
    names??=text(base+p,n).trim().split(' ').map(pair=>pair.split('='))
    const vs=compile(gl.VERTEX_SHADER,v,vl), fs=compile(gl.FRAGMENT_SHADER,h,hl)
    const obj=gl.createProgram()
    gl.attachShader(obj,vs)
    gl.attachShader(obj,fs)
    gl.linkProgram(obj)
    programs[id]=obj
    pending.push({obj,vs,fs,id})
  }
  async function ready() {
    for (const {obj,vs,fs,id} of pending) {
      while (parallel && !gl.getProgramParameter(obj,parallel.COMPLETION_STATUS_KHR)) {
        await new Promise(requestAnimationFrame)
      }
      if (!gl.getProgramParameter(obj,gl.LINK_STATUS)) {
        window.badShader={vertex:gl.getShaderSource(vs),fragment:gl.getShaderSource(fs)}
        throw Error('Program '+id+' '+gl.getProgramInfoLog(obj)+gl.getShaderInfoLog(vs)+gl.getShaderInfoLog(fs))
      }
      gl.useProgram(obj)
      names.forEach(([name,unit])=>{
        const loc=gl.getUniformLocation(obj,name)
        if (loc!==null) gl.uniform1i(loc,Number(unit))
      })
      for (const [binding,name] of ['FrameUBO','PassUBO'].entries()) {
        const block=gl.getUniformBlockIndex(obj,name)
        if (block!==gl.INVALID_INDEX) gl.uniformBlockBinding(obj,block,binding)
      }
      gl.detachShader(obj,vs)
      gl.detachShader(obj,fs)
      gl.deleteShader(vs)
      gl.deleteShader(fs)
      stats.programs++
    }
    pending.length=0
  }

  function vao(id,vbo,ebo,stream,stride,offset) {
    gl.bindVertexArray(vaos[id]=gl.createVertexArray())
    gl.bindBuffer(gl.ARRAY_BUFFER,buffers[vbo])
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buffers[ebo])
    for (let i=0;i<5;i++) gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0)
    gl.vertexAttribPointer(1,2,gl.SHORT,true,24,12)
    gl.vertexAttribPointer(2,2,gl.HALF_FLOAT,false,24,16)
    gl.vertexAttribIPointer(3,1,gl.UNSIGNED_SHORT,24,20)
    gl.vertexAttribPointer(4,2,gl.UNSIGNED_BYTE,true,24,22)
    if (stream) {
      gl.bindBuffer(gl.ARRAY_BUFFER,buffers[stream])
      for (let i=0;i<stride/16;i++) {
        gl.enableVertexAttribArray(5+i)
        gl.vertexAttribPointer(5+i,4,gl.FLOAT,false,stride,offset+16*i)
        gl.vertexAttribDivisor(5+i,1)
      }
    }
    gl.bindVertexArray(null)
  }
  function edit(t) {
    // No program samples the edit unit.
    gl.activeTexture(gl.TEXTURE0+31)
    gl.bindTexture(editTarget=t.target,t.obj)
  }
  function texture(id,type,format,x,y,layers,flags) {
    const old=textures[id]
    if (old) {
      // Deletion also clears GL bindings. The resize packet reissues
      // persistent bindings after it finishes replacing the targets.
      const slots=bindings[old.type]
      for (let i=0;i<slots.length;i++) if (slots[i]===old) slots[i]=null
      gl.deleteTexture(old.obj)
      stats.texture-=old.size
    }
    const target=targets[type], obj=gl.createTexture()
    const levels=flags&2 ? 1+Math.floor(Math.log2(Math.max(x,y))) : 1
    const bpp=format===gl.R8?1:format===gl.RGBA32F?16:format===gl.RG8||format===gl.DEPTH_COMPONENT16?2:
      format===gl.RGBA16F||format===gl.RGBA16UI?8:4
    let size=0
    for(let i=0;i<levels;i++) size+=Math.max(1,x>>i)*Math.max(1,y>>i)*layers*bpp*(type===3?6:1)
    stats.texture+=size
    edit(textures[id]={obj,target,type,format,x,y,layers,size})
    if (type===1||type===2) gl.texStorage3D(target,levels,format,x,y,layers)
    else gl.texStorage2D(target,levels,format,x,y)
    const filter=flags&1 ? gl.LINEAR:gl.NEAREST
    gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,filter)
    gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,levels>1?gl.LINEAR_MIPMAP_LINEAR:filter)
    if (aniso && (flags&8)) gl.texParameterf(target,aniso.TEXTURE_MAX_ANISOTROPY_EXT,anisotropy)
    for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R])
      gl.texParameteri(target,axis,flags&4?gl.REPEAT:gl.CLAMP_TO_EDGE)
  }
  function upload(id,p,layer,column,width) {
    const t=textures[id], {target,x,y,layers,format}=t
    edit(t)
    if (!p) {
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true)
      try {
        gl.texSubImage2D(target,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,atlas.canvas)
      } finally {
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false)
        release(atlas)
        atlas=photos=null
      }
      return
    }
    p+=base
    const uint=format===gl.RGBA16UI, half=format===gl.RGBA16F, float=format===gl.RGBA32F
    const data=uint||half?shorts:float?f:bytes
    const type=uint?gl.UNSIGNED_SHORT:half?gl.HALF_FLOAT:float?gl.FLOAT:gl.UNSIGNED_BYTE
    const offset=p/data.BYTES_PER_ELEMENT
    if (t.type) gl.texSubImage3D(target,0,0,0,layer,x,y,t.type===1?1:layers,
      uint?gl.RGBA_INTEGER:format===gl.R8?gl.RED:gl.RGBA,type,data,offset)
    // A nonzero width updates a span of one table row.
    else if (width) gl.texSubImage2D(target,0,column,layer,width,1,gl.RGBA,type,data,offset)
    else gl.texSubImage2D(target,0,0,0,x,y,gl.RGBA,type,data,offset)
  }
  // Keep the requested bindings even when a render pass temporarily
  // suspends one. A unit can hold multiple targets (e.g. pavement arrays
  // and 2D bloom inputs), and a texture can occupy several units.
  function bind(unit,t,enabled) {
    gl.activeTexture(gl.TEXTURE0+unit)
    gl.bindTexture(t.target,enabled?t.obj:null)
  }
  function setSampling(t,enabled) {
    if (!t) return
    const slots=bindings[t.type]
    for (let i=0;i<slots.length;i++) if (slots[i]===t) bind(i,t,enabled)
  }
  function suspend(color,depth) {
    if (color!==drawColor) setSampling(color,false)
    if (depth!==drawDepth) setSampling(depth,false)
  }
  function restore(color,depth) {
    if (color!==drawColor) setSampling(drawColor,true)
    if (depth!==drawDepth) setSampling(drawDepth,true)
    drawColor=color
    drawDepth=depth
  }
  function drawTo(id,target=gl.FRAMEBUFFER) {
    suspend(colors[id],depths[id])
    gl.bindFramebuffer(target,fbos[id])
    restore(colors[id],depths[id])
  }
  const triple=[gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1,gl.COLOR_ATTACHMENT2]
  function fbo(id,color,depth,face,level,attachments) {
    fbos[id]??=gl.createFramebuffer()
    // A reused filter FBO still holds the last cube until all three
    // attachments have been replaced. Keep both cubes off sampler units.
    drawTo(id)
    colors[id]=textures[color]
    depths[id]=textures[depth]
    suspend(colors[id],depths[id])
    if (color) {
      const t=textures[color]
      // A separate FBO for cube filtering keeps the capture FBO single-target.
      if (attachments===3) gl.drawBuffers(triple)
      for (let i=0;i<(attachments||1);i++) gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,
        t.type===3?gl.TEXTURE_CUBE_MAP_POSITIVE_X+face+i:gl.TEXTURE_2D,t.obj,level)
    } else {
      gl.drawBuffers([gl.NONE])
      gl.readBuffer(gl.NONE)
    }
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth?textures[depth].obj:null,0)
    restore(colors[id],depths[id])
    if (debug && gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE) throw Error('Incomplete framebuffer '+id)
  }
  let pipeline=-1, shader=-1, array=-1
  function use(flags,program,vao) {
    if (shader!==program) gl.useProgram(programs[shader=program])
    if (array!==vao) gl.bindVertexArray(vaos[array=vao])
    if (pipeline===flags) return
    pipeline=flags
    if (flags&3) {
      gl.enable(gl.DEPTH_TEST)
      gl.depthFunc(flags&2?gl.EQUAL:gl.LEQUAL)
    } else gl.disable(gl.DEPTH_TEST)
    gl.depthMask(!!(flags&4))
    gl.frontFace(flags&32?gl.CW:gl.CCW)
    const blend=flags&24
    if (blend) {
      gl.enable(gl.BLEND)
      gl.blendFuncSeparate(gl.ONE,blend===24?gl.SRC_ALPHA:blend===16?gl.ZERO:gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE)
    } else gl.disable(gl.BLEND)
  }

  function run(ptr,capacity) {
    views()
    base=ptr
    const start=base/4
    const end=start+16+u[start+7]*8
    stats.draws=stats.triangles=0
    for(let i=start+16;i<end;i+=8) {
      const op=u[i], a=u[i+1], b=u[i+2], c=u[i+3], d=u[i+4], e=u[i+5], g=u[i+6], h=u[i+7]
      switch (op) {
        case 1: {
          const t=a%3===1?gl.ELEMENT_ARRAY_BUFFER:gl.ARRAY_BUFFER
          gl.bindBuffer(t,buffers[a]=gl.createBuffer())
          gl.bufferData(t,b,c?gl.DYNAMIC_DRAW:gl.STATIC_DRAW)
          stats.geometry+=b
          break
        }
        case 2: {
          const t=a%3===1?gl.ELEMENT_ARRAY_BUFFER:gl.ARRAY_BUFFER
          gl.bindBuffer(t,buffers[a])
          if (!e) gl.bufferSubData(t,d,bytes,base+b,c)
          else {
            // A small frame carries visible row indices. Reuse the packet
            // tail for each transfer, including the six startup cube faces.
            const used=u[start+4], available=Math.floor((capacity-used)/64)
            if (available<1) throw Error('No instance upload space')
            for (let row=0;row<c/64;row+=available) {
              const n=Math.min(available,c/64-row)
              if (!gather(e,base+b+row*4,n,base+used,n*16)) throw Error('Invalid instance rows')
              gl.bufferSubData(t,d+row*64,bytes,base+used,n*64)
            }
          }
          break
        }
        case 3: vao(a,b,c,d,e,g); break
        case 4: texture(a,b,c,d,e,g,h); break
        case 5: upload(a,b,c,d,e); break
        case 6: fbo(a,b,c,d,e,g); break
        case 7: program(a,b,c,d,e,g,h); break
        case 9:
          drawTo(a)
          gl.viewport(e,g,b,c)
          if (h) {gl.enable(gl.SCISSOR_TEST);gl.scissor(e,g,b,c)}
          else gl.disable(gl.SCISSOR_TEST)
          if (d&2) {gl.depthMask(true);pipeline=-1}
          if (d) gl.clear((d&1?gl.COLOR_BUFFER_BIT:0)|(d&2?gl.DEPTH_BUFFER_BIT:0))
          break
        case 11: gl.enable(gl.SCISSOR_TEST);gl.scissor(a,b,c,d);break
        case 12:
          gl.bindBuffer(gl.UNIFORM_BUFFER,ubos[a])
          gl.bufferSubData(gl.UNIFORM_BUFFER,0,bytes,base+b,c)
          break
        case 13: {
          const t=textures[b]
          bindings[t.type][a]=t
          // The packet can request the current output as an input
          // before beginning the next pass. Defer it until drawTo.
          bind(a,t,t!==drawColor && t!==drawDepth)
          gl.bindSampler(a,samplers[c])
          break
        }
        case 14: {
          use(a,b,c)
          let n=0
          do {
            counts[n]=u[i+4]
            offsets[n++]=u[i+5]
            stats.triangles+=u[i+4]/3
            i+=8
          } while (multi && n<counts.length && i<end && u[i]===14 && u[i+1]===a && u[i+2]===b && u[i+3]===c)
          i-=8
          if (n>1) multi.multiDrawElementsWEBGL(gl.TRIANGLES,counts,0,gl.UNSIGNED_INT,offsets,0,n)
          else gl.drawElements(gl.TRIANGLES,d,gl.UNSIGNED_INT,e)
          stats.draws++
          break
        }
        case 15:
          use(a,b,c)
          gl.drawElementsInstanced(gl.TRIANGLES,d,gl.UNSIGNED_INT,e,g)
          stats.draws++
          stats.triangles+=d/3*g
          break
        case 16:
          use(a,b,c)
          gl.drawArrays(gl.TRIANGLES,e,d)
          stats.draws++
          stats.triangles+=d/3
          break
        case 17:
          gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fbos[a])
          drawTo(b,gl.DRAW_FRAMEBUFFER)
          gl.blitFramebuffer(0,0,c,d,0,0,e||c,g||d,gl.COLOR_BUFFER_BIT,e?gl.LINEAR:gl.NEAREST)
          break
        case 18: edit(textures[a]); gl.generateMipmap(textures[a].target); break
        case 21: {
          const t=textures[a]
          if (!page) {
            page=canvas(t.x,t.y)
            page.translate(0,t.y)
            page.scale(1,-1)
          }
          page.drawImage(photos[c],0,0,t.x,t.y)
          edit(t)
          gl.texSubImage3D(t.target,0,0,0,b,t.x,t.y,1,gl.RGBA,gl.UNSIGNED_BYTE,page.canvas)
          if (b+1===t.layers) {
            release(page)
            page=null
          }
          break
        }
        case 22:
          atlas??=canvas(textures[a].x,textures[a].y)
          paint(atlas,photos,u,f,text,(base+b)/4,c,d,e,g)
          stats.signs++
          break
        default: throw Error('Unknown command '+op)
      }
      if (editTarget) {
        gl.bindTexture(editTarget,null)
        editTarget=0
      }
      if (debug) {
        const error=gl.getError()
        if (error) throw Error('GL '+error+' at command '+op+' '+[a,b,c,d,e,g,h])
      }
    }
  }
  // Dev-only synchronous readback of the floating-point screen passes,
  // including both history buffers, the exposure chain and every bloom mip.
  function inspect() {
    let invalid=0, peak=0
    for (const id of [16,17,20,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40]) {
      const {x,y}=textures[id]
      const pixels=new Float32Array(x*y*4)
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fbos[id])
      gl.readPixels(0,0,x,y,gl.RGBA,gl.FLOAT,pixels)
      for(let i=0;i<pixels.length;i++) {
        if (!Number.isFinite(pixels[i])) invalid++
        if (id===17 && i%4!==3) peak=Math.max(peak,pixels[i])
      }
    }
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null)
    return {invalid,peak,historyWidth:textures[25].x}
  }
  return {run,ready,stats,inspect:import.meta.env?.DEV && inspect}
}
