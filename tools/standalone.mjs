import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { extname, join, sep } from 'node:path'

// Fold the built, single-entry Vite app into an offline file. No file://
// fetches, web fonts from remote providers, or local server are required.
const read = (file, enc = 'utf8') => readFileSync(join('dist', file), enc)
const dataURL = (file, type) => 'data:' + type + ';base64,' + read(file, null).toString('base64')
const files = {}
const types = {'.glb':'model/gltf-binary','.webp':'image/webp','.jpg':'image/jpeg','.mp3':'audio/mpeg'}
for (const file of readdirSync('public',{recursive:true}).sort()) {
  const type=types[extname(file).toLowerCase()]
  if(type)files[file.split(sep).join('/')]=type
}
const data = Object.fromEntries(Object.entries(files).map(([name,type]) => [name, dataURL(name, type)]))
const mit = readFileSync('node_modules/three/LICENSE', 'utf8')
const meshopt = readFileSync('node_modules/three/examples/jsm/libs/meshopt_decoder.module.js', 'utf8')
const notices = [
  mit, meshopt.split('\n').slice(0,2).join('\n') + '\n' + mit.slice(mit.indexOf('Permission is hereby granted')),
  read('fonts/UKai-license.txt'), read('fonts/Noto-license.txt'), read('cast/SOURCES.md'),
  read('ground/SOURCES.md'),read('voices/SOURCES.md'),
  'The menu photos, kitchen material atlas and six shop interior panels were generated for this scene with ImageGen.'
].join('\n\n')
writeFileSync('dist/THIRD_PARTY.txt', notices)
let html = read('index.html').replace(/<link rel="preload"[^>]+>/g, '')
for (const file of ['fonts/market.woff2', 'fonts/brush.woff2', 'lantern.svg']) {
  const uri = dataURL(file, file.endsWith('svg') ? 'image/svg+xml' : 'font/woff2')
  html = html.replaceAll('./' + file, uri).replaceAll('url(' + file + ')', 'url(' + uri + ')')
}
const entry = html.match(/<script type="module"[^>]*?src="([^"]+)"[^>]*><\/script>/)
if (!entry) throw new Error('Expected a single Vite module entry')
const escapeScript = s => s.replace(/<\/script/gi, '<\\/script')
const scripts =
  '<script type="text/plain" id="licenses">' + escapeScript(notices) + '</script>\n' +
  '<script>globalThis.RAOHE_ASSETS=' + JSON.stringify(data) + '</script>\n' +
  '<script type="module">\n' + escapeScript(read(entry[1])) + '\n</script>\n'
html = html.replace(entry[0], '').replace('</body>', () => scripts + '</body>')
if (/(?:src=|href=|url\()["']?(?:\.\/)?(?:fonts\/|assets\/|lantern\.svg)/.test(html)) throw new Error('Asset link left in standalone HTML')
writeFileSync('dist/Raohe.html', html)
console.log('dist/Raohe.html  ' + (Buffer.byteLength(html)/1e6).toFixed(2) + ' MB, offline')
