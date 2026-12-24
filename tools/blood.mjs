import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const engine = join(root, 'engine')
const cache = join(root, '.cache')
const wasm = join(cache, 'raohe.wasm')
const llvm = join(homedir(), '.local/llvm-20/bin')
const opts = ['build','raohe','--target','wasm32-unknown-unknown','--emit','cdylib','--release','--opt','s','--lto','thin']

function compile() {
  const env = {
    ...process.env,
    PATH: homedir()+'/.blood/bin:'+llvm+':'+process.env.PATH,
    BLOOD_CC: process.env.BLOOD_CC || join(llvm,'clang'),
    BLOOD_WASM_LD: process.env.BLOOD_WASM_LD || join(llvm,'wasm-ld')
  }
  const hash = createHash('sha256').update(opts.join(' ')).update(execFileSync('blood',['--version'],{env}))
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

function build() {
  mkdirSync(cache,{recursive:true})
  // Recheck the key inside the lock, including across concurrent Vite processes.
  execFileSync('flock',[wasm+'.lock',process.execPath,join(root,'tools/blood.mjs'),'--locked'],{stdio:'inherit'})
}
if (process.argv[1]===fileURLToPath(import.meta.url)) {
  if (process.argv[2]==='--locked') compile()
  else build()
}

export function bloodPlugin() {
  let dev
  return {
    name:'raohe-blood',
    configResolved(config) { dev = config.command==='serve' },
    buildStart() {
      build()
      if (!dev) this.emitFile({type:'asset',fileName:'raohe.wasm',source:readFileSync(wasm)})
    },
    configureServer(server) {
      server.middlewares.use('/raohe.wasm',(_req,res)=>{
        res.setHeader('Content-Type','application/wasm')
        res.setHeader('Cache-Control','no-store')
        res.end(readFileSync(wasm))
      })
    },
    handleHotUpdate({file,server}) {
      if (file.startsWith(engine+'/') && file.endsWith('.blood')) {
        build()
        server.ws.send({type:'full-reload'})
        return []
      }
    }
  }
}
