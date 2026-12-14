// The standalone build embeds the same local assets as data URLs.
export function asset(path) {
  return globalThis.RAOHE_ASSETS?.[path] ?? import.meta.env.BASE_URL + path
}

// Downsample large photographic or painted surfaces once, before the first
// GPU upload. Material maps sharing a canvas keep the same UV coordinates.
export function surfaceImage(ctx,image,limit=896){
  if(!ctx.mobile && !ctx.compact)return image
  const ratio=Math.min(1,limit/Math.max(image.width,image.height))
  if(ratio===1)return image
  const small=document.createElement('canvas')
  small.width=Math.max(1,Math.round(image.width*ratio))
  small.height=Math.max(1,Math.round(image.height*ratio))
  const c=small.getContext('2d')
  c.imageSmoothingQuality='high'
  c.drawImage(image,0,0,small.width,small.height)
  if(image instanceof HTMLCanvasElement)image.width=image.height=1
  return small
}
