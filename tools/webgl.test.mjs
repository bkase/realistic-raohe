import assert from 'node:assert/strict'
import {test} from 'node:test'
import {device} from '../src/webgl.js'

// Replay the host's command packets in Node. The test double tracks actual
// GL bindings independently of the requested bindings in the host.
function host(maxAniso,photos=[]) {
  const slots=Array.from({length:32},()=>new Map())
  const samplers=[], filters=[], uploads=[]
  const noop=()=>{}
  let unit,draw,texture=0
  const gl={
    TEXTURE0:100, TEXTURE_2D:1, TEXTURE_2D_ARRAY:2, TEXTURE_3D:3, TEXTURE_CUBE_MAP:4,
    RGBA32F:0x8814, FLOAT:0x1406,
    FRAMEBUFFER:5, DRAW_FRAMEBUFFER:6, READ_FRAMEBUFFER:7, COLOR_ATTACHMENT0:8, DEPTH_ATTACHMENT:11,
    getExtension(name) {
      if (name==='EXT_color_buffer_float') return {}
      if (name==='EXT_texture_filter_anisotropic' && maxAniso) return {TEXTURE_MAX_ANISOTROPY_EXT:12}
    },
    getParameter:()=>maxAniso,
    createBuffer:noop, bindBuffer:noop, bufferData:noop, bindBufferBase:noop,
    createSampler:()=>({}), samplerParameteri:noop, bindSampler:(i,s)=>{samplers[i]=s},
    createTexture:()=>++texture, activeTexture:i=>{unit=i-gl.TEXTURE0},
    bindTexture(target,t) {
      slots[unit].set(target,t)
      if (t && unit!==31) check()
    },
    deleteTexture(t) {
      for (const slot of slots) for (const [target,bound] of slot) if (bound===t) slot.set(target,null)
    },
    texStorage2D:noop, texStorage3D:noop, texParameteri:noop, generateMipmap:noop,
    texParameterf:(target,_,value)=>filters.push([slots[unit].get(target),value]),
    texSubImage2D:(target,level,x,y,w,h,format,type,data,offset)=>uploads.push([x,y,w,h,type,offset]),
    texSubImage3D:(target,level,x,y,layer,w,h,d,format,type,page)=>uploads.push([layer,page.image]),
    createFramebuffer:()=>new Map(),
    bindFramebuffer(target,fbo) {
      if (target!==gl.READ_FRAMEBUFFER) draw=fbo
      check()
    },
    framebufferTexture2D(_,attachment,__,t) { draw.set(attachment,t);check() },
    drawBuffers:noop, readBuffer:noop, viewport:noop, disable:noop, useProgram:noop,
    bindVertexArray:noop, depthMask:noop, frontFace:noop,
    drawArrays:check, blitFramebuffer:check
  }
  function check() {
    if (!draw) return
    for (const t of draw.values()) if (t) {
      for (const slot of slots) for (const bound of slot.values()) assert.notEqual(bound,t)
    }
  }
  const memory={buffer:new ArrayBuffer(4096)}
  const host=device(gl,memory,photos,false)
  function run(...commands) {
    const packet=new Uint32Array(memory.buffer)
    packet.fill(0)
    packet[7]=commands.length
    commands.forEach((cmd,i)=>packet.set(cmd,16+8*i))
    host.run(0,memory.buffer.byteLength)
  }
  return {run,at:(i,target=1)=>slots[i].get(target),samplers,filters,uploads}
}

const tex=(id,type=0,flags=0)=>[4,id,type,0x8058,64,64,1,flags]
const bind=(unit,id,sampler=0)=>[13,unit,id,sampler]
const pass=id=>[9,id,64,64]
const draw=[16,0,1,0,3]

test('passes suspend all aliases and restore only current sampler requests',()=>{
  const {run,at,samplers}=host(16)
  run(tex(1),tex(2),tex(3),tex(4),tex(5,1),tex(6,2),tex(7,3),
    [6,1,1,2],[6,2,1],[6,3,3],[6,4,0,4],[6,5,7,0,0,0,3],
    bind(16,1),bind(17,2),bind(22,5),bind(22,3),bind(15,6),bind(15,1),
    bind(12,4,1),bind(13,4,2),bind(30,7),pass(1),draw)
  assert.equal(at(16),null)
  assert.equal(at(17),null)
  assert.equal(at(15,3),6)
  run(bind(15,3),pass(2),draw)
  assert.equal(at(17),2)
  assert.equal(at(16),null)
  run([17,2,3,64,64],pass(3),draw)
  assert.equal(at(16),1)
  assert.equal(at(22),null)
  assert.equal(at(22,2),5)
  run(bind(23,3),draw,pass(4),draw)
  assert.equal(at(15),3)
  assert.equal(at(22),3)
  assert.equal(at(23),3)
  assert.equal(at(12),null)
  assert.equal(at(13),null)
  run(pass(5),draw)
  assert.equal(at(12),4)
  assert.equal(at(13),4)
  assert.notEqual(samplers[12],samplers[13])
  assert.equal(at(30,4),null)
  run([18,7],pass(0),draw)
  assert.equal(at(30,4),7)
  assert.equal(at(31,4),null)
  run(tex(1),[6,1,1,2],bind(16,1),pass(1),draw,pass(0))
  assert.equal(at(16),8)
  assert.equal(at(17),2)
})

test('only flagged textures use anisotropy, limited by the driver and capped at eight',()=>{
  for (const max of [undefined,4,16]) {
    const {run,filters}=host(max)
    run(tex(1,1,15),tex(2,0,11),tex(3,0,3))
    const level=Math.min(8,max)
    assert.deepEqual(filters,max?[[1,level],[2,level]]:[])
  }
})

test('changing all three cube attachments suspends both cubes until the last face changes',()=>{
  const {run,at}=host()
  run(tex(1,3),tex(2,3),bind(14,1),bind(30,2),[6,1,1,0,0,0,3],pass(1),draw)
  run([6,1,2,0,0,0,3],pass(1),draw)
  assert.equal(at(14,4),1)
  assert.equal(at(30,4),null)
  run(pass(0),[6,1,1,0,3,1,3],pass(1),draw)
  assert.equal(at(14,4),null)
  assert.equal(at(30,4),2)
})

test('photo pages keep their source IDs when the food page is used only by signs',()=>{
  const photos=['food','cooking','produce','dining','shops']
  const {run,uploads}=host(undefined,photos)
  const page={getContext:()=>({canvas:page,translate(){},scale(){},drawImage(img){page.image=img}})}
  globalThis.document={createElement:()=>page}
  try {
    run([4,1,1,0x8c43,512,512,4,11],...[0,1,2,3].map(i=>[21,1,i,i+1]))
    assert.deepEqual(uploads,[[0,'cooking'],[1,'produce'],[2,'dining'],[3,'shops']])
    assert.equal(page.width,0)
  } finally { delete globalThis.document }
})

test('ticker updates only the UV texel and preserves the material table binding',()=>{
  const {run,at,uploads}=host()
  run([4,1,0,0x8814,6,12,1,0],[5,1,256],bind(0,1),[5,1,2048,9,3,1])
  assert.deepEqual(uploads,[[0,0,6,12,0x1406,64],[3,9,1,1,0x1406,512]])
  assert.equal(at(0),1)
  assert.equal(at(31),null)
})
