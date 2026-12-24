import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs'
import { basename, extname, join, posix, sep } from 'node:path'
import { gzipSync } from 'node:zlib'

// Fold the built Vite app into one offline file: host script, Blood engine,
// images, geometry and fonts. No file:// fetches, remote fonts or server.
const types = {
  '.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml',
  '.bin':'application/octet-stream','.wasm':'application/wasm','.woff2':'font/woff2',
  '.js':'text/javascript','.css':'text/css'
}
const slash = file => file.split(sep).join('/')
const tree = dir => readdirSync(dir,{recursive:true,withFileTypes:true})
  .filter(e=>e.isFile()).map(e=>slash(join(e.parentPath,e.name)).slice(dir.length+1)).sort()
const read = (file, enc = 'utf8') => readFileSync(join('dist', file), enc)
const encode = (bytes, type) => 'data:'+type+';base64,'+Buffer.from(bytes).toString('base64')
const dataURL = file => encode(read(file, null), types[extname(file).toLowerCase()] ?? 'application/octet-stream')

const built = tree('dist').filter(file=>!/^(Raohe\.html|THIRD_PARTY\.txt)$/.test(file))
const wasm = built.filter(file=>file.endsWith('.wasm'))
if (wasm.length !== 1) throw new Error('Expected one Blood engine .wasm in dist, found '+(wasm.join(', ') || 'none'))

// The host reads these by their public path, and the engine by a fixed name
// whether or not Vite added a content hash.
const data = {'raohe.wasm':encode(gzipSync(read(wasm[0],null),{level:9}), 'application/gzip')}
for (const file of tree('public')) if (/\.(webp|jpg|bin)$/i.test(file)) data[file] = dataURL(file)

// A path in dist that `ref`, written in the file `from`, points to.
function local(ref, from) {
  if (/^(data:|blob:|#)/.test(ref)) return null
  const file = posix.normalize(posix.join(posix.dirname(from), ref.replace(/[?#].*$/, '')))
  if (/^[a-z]+:|^\/\//i.test(ref) || !built.includes(file)) throw new Error('Cannot embed '+ref+' from '+from)
  return file
}
const cssURLs = (css, from) => css.replace(/url\(\s*(["']?)(.*?)\1\s*\)/g, (all, _, ref) => {
  const file = local(ref, from)
  return file ? 'url('+dataURL(file)+')' : all
})

// Join split chunks, then turn every URL Vite resolves beside the script into
// embedded data. Workers and worklets are scripts with the same treatment.
async function script(file) {
  let code = read(file)
  if (/(?:from|import)\s*\(?\s*["'`]\.{1,2}\//.test(code)) {
    const {build} = await import('esbuild')
    code = (await build({entryPoints:[join('dist',file)],bundle:true,format:'esm',minify:true,charset:'utf8',write:false})).outputFiles[0].text
  }
  const found = {}
  for (const [all,,ref] of code.matchAll(/new URL\(\s*(["'`])([^"'`$]+)\1\s*,\s*import\.meta\.url\s*\)/g)) {
    const target = local(ref, file)
    if (!target) continue
    const name = target === wasm[0] ? 'raohe.wasm' : target
    data[name] ??= target.endsWith('.js') ? encode(await script(target), types['.js']) : dataURL(target)
    found[all] = 'new URL(globalThis.RAOHE_ASSETS['+JSON.stringify(name)+'])'
  }
  for (const [all, value] of Object.entries(found)) code = code.replaceAll(all, () => value)
  return code
}

const mit = `Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`
// The engine links parts of the Blood runtime and standard library.
const notices = [
  '# Engine\n\nraohe.wasm is compiled with Blood and includes parts of its standard library,\nreleased under the MIT License.\n\nCopyright (c) 2026 Anomaly\n\n'+mit,
  'Its floating point remainder and fused multiply-add derive from musl, under the\nsame MIT License. Copyright (c) 2005-2020 Rich Felker, et al.',
  `Some of its math constants derive from FDLIBM.

Copyright (C) 1993 by Sun Microsystems, Inc. All rights reserved.

Developed at SunPro, a Sun Microsystems, Inc. business.
Permission to use, copy, modify, and distribute this software
is freely granted, provided that this notice is preserved.`,
  '# Fonts\n\n'+read('fonts/UKai-license.txt'), read('fonts/Noto-license.txt'),
  read('ground/SOURCES.md'),
  '# Generated images\n\nThe menu photos, kitchen and dining material atlases and six shop interior panels were generated for this scene with ImageGen.'
].map(text=>text.trim()).join('\n\n')+'\n'
writeFileSync('dist/THIRD_PARTY.txt', notices)

let html = read('index.html').replace(/<link\b[^>]*\brel=["']?(?:preload|modulepreload)\b[^>]*>\s*/g, '')
const entry = [...html.matchAll(/<script\b[^>]*\btype="module"[^>]*?\bsrc="([^"]+)"[^>]*><\/script>/g)]
if (entry.length !== 1) throw new Error('Expected a single Vite module entry, found '+entry.length)
const escapeScript = s => s.replace(/<\/script/gi, '<\\/script')
const code = escapeScript(await script(local(entry[0][1], 'index.html')))
html = html.replace(entry[0][0], '')
  .replace(/<link\b[^>]*\brel="stylesheet"[^>]*>/g, tag => {
    const file = local(tag.match(/href="([^"]+)"/)[1], 'index.html')
    return '<style>'+cssURLs(read(file), file)+'</style>'
  })
  .replace(/<style\b[^>]*>[\s\S]*?<\/style>/g, css => cssURLs(css, 'index.html'))
  .replace(/\b(src|href)="([^"]*)"/g, (all, name, ref) => {
    const file = local(ref, 'index.html')
    return file ? name+'="'+dataURL(file)+'"' : all
  })

// Nothing may still point outside the document. Asset table keys may.
const rest = code.replace(/RAOHE_ASSETS\["[^"]+"\]/g, '')
const left = [
  ...[...html.matchAll(/(?:\b(?:src|srcset|href|poster)\s*=\s*|url\(\s*)["']?(?!data:|#|["'])[^"')\s>]+/g)].map(m=>m[0]),
  ...[...code.matchAll(/\.(?:src|href)\s*=\s*["'`](?!data:|blob:|#)[^"'`$]+/g)].map(m=>m[0]),
  ...[...code.matchAll(/\b(?:from|import)\s*\(?\s*["'`][^"'`]+["'`]/g)].map(m=>m[0]),
  ...built.filter(file=>/-[\w-]{8}\.\w+$/.test(file) && rest.includes(basename(file)))
]
if (left.length) throw new Error('External links left in standalone HTML: '+left.map(s=>s.slice(0,90)).join(', '))

// Only the offline file pays for unpacking. Restore the same typed data URL
// that the asset loader accepts, without holding a second copy in the HTML.
const unpack = `{
  const assets = globalThis.RAOHE_ASSETS
  const response = await fetch(assets['raohe.wasm'])
  const stream = response.body.pipeThrough(new DecompressionStream('gzip'))
  const wasm = await new Response(stream,{headers:{'Content-Type':'application/wasm'}}).blob()
  assets['raohe.wasm'] = await new Promise((resolve,reject)=>{
    const reader = new FileReader()
    reader.onload = ()=>resolve(reader.result)
    reader.onerror = ()=>reject(reader.error)
    reader.readAsDataURL(wasm)
  })
}`
const parts = {
  licenses:'<script type="text/plain" id="licenses">'+escapeScript(notices)+'</script>\n',
  assets:'<script>globalThis.RAOHE_ASSETS='+JSON.stringify(data)+'</script>\n',
  code:'<script type="module">\n'+unpack+'\n'+code+'\n</script>\n'
}
if (!html.includes('</body>')) throw new Error('Expected a closing body tag')
const page = html.replace('</body>', () => parts.licenses+parts.assets+parts.code+'</body>')
writeFileSync('dist/Raohe.html', page)

const bytes = Buffer.byteLength, row = (name, size) => console.log('  '+name.padEnd(34)+(size/1000).toFixed(1).padStart(9)+' kB')
const fonts = [...html.matchAll(/data:font\/woff2;base64,[\w+/=]+/g)].reduce((n,m)=>n+m[0].length, 0)
console.log('dist/Raohe.html, embedded size')
row('HTML, CSS and icon', bytes(html)-fonts)
row('Fonts', fonts)
row('License notices', bytes(parts.licenses))
row('JS host', bytes(parts.code))
row('WASM engine (gzip + base64)', data['raohe.wasm'].length)
for (const [name, uri] of Object.entries(data)) if (name !== 'raohe.wasm') row(name, uri.length)
row('Asset names and markup', bytes(parts.assets)-Object.values(data).reduce((n,uri)=>n+uri.length, 0))
console.log('  '+'Total'.padEnd(34)+(bytes(page)/1e6).toFixed(2).padStart(9)+' MB, offline, no external links')
