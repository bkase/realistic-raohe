const embedded = globalThis.RAOHE_ASSETS
const url = name => embedded?.[name] || './' + name

async function bytes(name) {
  const response = await fetch(url(name))
  if (!response.ok) throw Error(name + ' ' + response.status)
  return response.arrayBuffer()
}

async function image(name) {
  const img = new Image()
  img.src = url(name)
  await img.decode()
  return img
}

export function canvas(w,h=w,read=false) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c.getContext('2d',{willReadFrequently:read})
}

// Release the backing IOSurface without waiting for the JS wrapper to be collected.
export function release(ctx) {
  ctx.canvas.width=0
  ctx.canvas.height=0
}

// The photographs are larger than the layer. The browser's default
// two-tap reduction aliases the stones and tilts the normals by up to 6.4
// degrees, so ask for a proper filter.
async function ground(size) {
  const images = await Promise.all([image('ground/diff.webp'),image('ground/nr.webp')])
  const ctx = canvas(size,size,true)
  ctx.imageSmoothingQuality = 'high'
  ctx.translate(0,size)
  ctx.scale(1,-1)
  const data = new Uint8Array(size*size*8)
  try {
    for (const [i,img] of images.entries()) {
      ctx.drawImage(img,0,0,size,size)
      data.set(ctx.getImageData(0,0,size,size).data,i*size*size*4)
    }
    return data
  } finally { release(ctx) }
}

export async function loadAssets(small) {
  const [module,photos,road,lions] = await Promise.all([
    bytes('raohe.wasm').then(WebAssembly.compile),
    Promise.all(['food','cooking','cooking-produce','dining','architecture/shops'].map(name=>image(name+'.webp'))),
    ground(small?128:512),
    bytes('architecture/guardians.bin'),
    document.fonts.load('700 36px Market'),
    document.fonts.load('700 36px Brush')
  ])
  return {module,photos,data:[null,road,new Uint8Array(lions)]}
}
