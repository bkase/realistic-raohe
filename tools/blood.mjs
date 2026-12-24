import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { accessSync, constants, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { delimiter, join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const engine = join(root, 'engine')
const cache = join(root, '.cache')
const wasm = join(cache, 'raohe.wasm')
const lock = wasm+'.build.lock'
const bins = [join(homedir(),'.local/llvm-20/bin'),'/opt/homebrew/opt/llvm/bin','/opt/homebrew/opt/lld/bin',
  '/usr/local/opt/llvm/bin','/usr/local/opt/lld/bin',...(process.env.PATH||'').split(delimiter)]
const opts = ['build','raohe','--target','wasm32-unknown-unknown','--emit','cdylib','--release','--opt','s','--lto','thin']

// Nix and Homebrew can put Clang and LLD in separate prefixes.
function executable(name) {
  for (const dir of bins) {
    if (!dir) continue
    const file = join(dir,name)
    try { accessSync(file,constants.X_OK); return file } catch {}
  }
  throw Error('Cannot find '+name+' in the LLVM directories or on PATH')
}

function compile() {
  const env = {
    ...process.env,
    PATH: [join(homedir(),'.blood/bin'),...bins].join(delimiter),
    BLOOD_CC: process.env.BLOOD_CC || executable('clang'),
    BLOOD_WASM_LD: process.env.BLOOD_WASM_LD || executable('wasm-ld')
  }
  const hash = createHash('sha256').update(opts.join(' ')).update(execFileSync('blood',['--version'],{env}))
  hash.update(env.BLOOD_CC).update(env.BLOOD_WASM_LD)
  for (const file of ['package.blood', ...readdirSync(join(engine,'src'),{recursive:true})
    .filter(file=>file.endsWith('.blood')).sort().map(file=>join('src',file))]) {
    hash.update(file).update(readFileSync(join(engine,file)))
  }
  const key = hash.digest('hex')
  if (existsSync(wasm) && existsSync(wasm+'.key') && readFileSync(wasm+'.key','utf8')===key) return
  execFileSync('blood', [...opts,'-o',wasm+'.tmp'], {cwd:engine, env, stdio:'inherit'})
  renameSync(wasm+'.tmp',wasm)
  writeFileSync(wasm+'.key',key)
}

async function build() {
  mkdirSync(cache,{recursive:true})
  // Exclusive creation also serializes separate Vite processes on macOS.
  const deadline = Date.now()+60000
  for (;;) {
    try {
      writeFileSync(lock,String(process.pid),{flag:'wx'})
      break
    } catch (err) {
      if (err.code!=='EEXIST') throw err
      if (Date.now()>deadline) throw Error('Build lock timed out. If no build is running, remove '+lock)
      await delay(50)
    }
  }
  // Recheck the cache key only after acquiring the lock.
  try { compile() } finally { rmSync(lock,{force:true}) }
}
if (process.argv[1]===fileURLToPath(import.meta.url)) await build()

export function bloodPlugin() {
  let dev
  return {
    name:'raohe-blood',
    configResolved(config) { dev = config.command==='serve' },
    async buildStart() {
      await build()
      if (!dev) this.emitFile({type:'asset',fileName:'raohe.wasm',source:readFileSync(wasm)})
    },
    configureServer(server) {
      server.middlewares.use('/raohe.wasm',(_req,res)=>{
        res.setHeader('Content-Type','application/wasm')
        res.setHeader('Cache-Control','no-store')
        res.end(readFileSync(wasm))
      })
    },
    async handleHotUpdate({file,server}) {
      if (file.startsWith(engine+'/') && file.endsWith('.blood')) {
        await build()
        server.ws.send({type:'full-reload'})
        return []
      }
    }
  }
}
