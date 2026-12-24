import { defineConfig } from 'vite'
import { bloodPlugin } from './tools/blood.mjs'
export default defineConfig({base:'./',plugins:[bloodPlugin()]})
