// Der Lauf `kern` (agenten-zugriff/37) an kleinen Einstiegen statt am Build: Er ist nur grün, wenn der Kern bereit wird,
// auf SIGINT sauber endet und von `electron` nur berührt, was die Liste des Laufs kennt.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { runNodeCore } from '../../node-core/start.mjs'

const READY = "process.stdout.write(JSON.stringify({ event: 'ready' }) + '\\n')"
/** Ein Einstieg wie der Kern ohne Fenster; `extra` läuft vor „bereit“. */
const core = (extra = '', end = 'app.exit(0)') => `
import { app, clipboard as board, Tray } from "electron"
process.once('SIGINT', () => { ${end} })
setInterval(() => {}, 1000)
await app.whenReady()
app.getPath('userData')
${extra}
${READY}
`

// Windows beendet ein Kind bei SIGINT hart; dort gibt es den Lauf nicht.
describe.skipIf(process.platform === 'win32')('Lauf kern unter reinem Node', { timeout: 30_000 }, () => {
  let folder = ''
  beforeEach(() => {
    folder = mkdtempSync(join(tmpdir(), 'minimap-lauf-kern-'))
  })
  afterEach(() => rmSync(folder, { recursive: true, force: true }))

  const run = (source: string, { holdMs = 50, timeoutMs = 20_000 } = {}) => {
    const entry = join(folder, 'einstieg.mjs')
    writeFileSync(entry, source)
    return runNodeCore({ entry, folder, holdMs, timeoutMs })
  }
  const unknown = (path: string) => expect.stringContaining(`berührt electron: ${path}, nicht in der Liste`)

  it('ist grün, wenn der Kern nur Bekanntes berührt; ein Import allein zählt nicht', async () => {
    const { readyMs, touched, problems } = await run(core())

    expect(problems).toEqual([])
    expect(readyMs).toBeGreaterThan(0)
    expect(touched.map(({ path }) => path)).toEqual(['app.whenReady', 'app.getPath', 'app.exit'])
  })

  it.each([
    ['ein Glied eines unbekannten Moduls', 'board.readText()', 'clipboard.readText'],
    ['ein unbekanntes Glied von app', 'app.requestSingleInstanceLock()', 'app.requestSingleInstanceLock'],
    ['ein neues Objekt', "new Tray('x').setTitle('y')", 'new Tray']
  ])('ist rot, wenn der Kern zusätzlich %s berührt', async (_name, extra, path) => {
    expect((await run(core(extra))).problems).toEqual([unknown(path)])
  })

  it('ist rot, wenn ein Modul electron als Ganzes lädt', async () => {
    const source = core('', 'process.exit(0)').replace(/^import .*$/m, "import app from 'electron'")

    expect((await run(source)).problems).toContainEqual(unknown('electron als ganzes Modul'))
  })

  it('ist rot, wenn der Kern nicht bereit wird', async () => {
    expect((await run(core('app.exit(3)'))).problems).toEqual([
      'Der Kern wurde nicht bereit.',
      'Der Kern endete mit Exit 3 statt mit Exit 0.'
    ])
  })

  it('ist rot, wenn der Kern sich nicht abbauen lässt', async () => {
    expect((await run(core('', ''), { timeoutMs: 1_500 })).problems).toEqual([
      'Der Kern endete mit SIGKILL statt mit Exit 0.'
    ])
  })

  it('ist rot, wenn der Kern nach „bereit“ von selbst endet', async () => {
    expect((await run(`${core()}\nprocess.exit(0)`, { holdMs: 5_000 })).problems).toEqual([
      'Der Kern endete von selbst.'
    ])
  })

  it('ist rot, wenn der Ersatz für electron nie berührt wurde', async () => {
    const source = `process.once('SIGINT', () => process.exit(0))\nsetInterval(() => {}, 1000)\n${READY}\n`

    expect((await run(source)).problems).toEqual(['Der Ersatz für electron wurde nicht berührt.'])
  })
})
