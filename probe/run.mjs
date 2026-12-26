import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { bundleProgram } from '../scripts/lib/node-sea.mjs'
const require = createRequire(import.meta.url)
const child = resolve('probe/child.cjs')
await bundleProgram(resolve('probe/child.ts'), child)
const wait = (ms) => new Promise((done) => setTimeout(done, ms))
async function scene(name, steps) {
  const t = require('node-pty').spawn(process.execPath, [child, name[0]], { cols: 100, rows: 30, env: process.env })
  let text = ''
  t.onData((d) => void (text += d))
  let exit
  t.onExit((e) => void (exit = e.exitCode))
  const until = async (word) => { for (let i = 0; i < 100 && !text.includes(word); i++) await wait(100); if (!text.includes(word)) console.log('FEHLT', word) }
  for (const step of steps) typeof step === 'number' ? await wait(step) : step.until ? await until(step.until) : t.write(step.type)
  console.log(`== ${name}`, JSON.stringify(text), 'exit', exit)
  try { t.kill() } catch {}
}
const type = (type) => ({ type }), until = (until) => ({ until })
await scene('R1 Strg+D vor dem rohen Lesen', [until('bereit'), type('\x04'), until('liest'), 800])
await scene('R2 x Strg+D vor dem rohen Lesen', [until('bereit'), type('x\x04'), until('liest'), 800])
await scene('S roh Strg+D', [until('liest'), 200, type('x\x04'), 800, type('y'), 500])
await scene('Z zeilenweise x Strg+D y Enter', [until('liest'), 200, type('x\x04'), 800, type('y\r'), 800, type('\x04'), 300, type('15m\r'), 800])
await scene('D Adapter: x Strg+D, dann 15m', [until('bereit'), type('x\x04'), until('liest'), type('15m\r'), 800])
await scene('E Adapter: Strg+D, dann 15m', [until('bereit'), type('\x04'), until('liest'), type('15m\r'), 800])
process.exit(0)
