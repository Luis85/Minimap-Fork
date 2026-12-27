/**
 * Der Start des Kerns (agenten-zugriff/32): der Ort des Programms der App je System, und ein echter Kindprozess hinter
 * dem Port. Dass das gebaute Paket so liegt, zeigt erst ein Paket-Lauf.
 */
import { copyFile, mkdir, mkdtemp, realpath, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  appProgramBeside,
  appProgramPath,
  coreEnvironment,
  coreLauncher,
  displaySwitches
} from '@src/main/adapters/core-launcher'
import type { PlatformId } from '@src/main/ports/host-platform'

const system = process.platform as PlatformId
let folder: string
beforeEach(async () => {
  folder = await realpath(await mkdtemp(join(tmpdir(), 'minimap-core-launcher-')))
})
afterEach(() => rm(folder, { recursive: true, force: true, maxRetries: 5 }))

describe('das Programm der App neben der CLI', () => {
  it.each<[PlatformId, string, string]>([
    ['win32', 'C:\\Programme\\Minimap\\resources\\bin\\minimap.exe', 'C:\\Programme\\Minimap\\Minimap.exe'],
    [
      'darwin',
      '/Applications/Minimap.app/Contents/Resources/bin/minimap',
      '/Applications/Minimap.app/Contents/MacOS/Minimap'
    ],
    ['linux', '/opt/Minimap/resources/bin/minimap', '/opt/Minimap/minimap']
  ])('liegt unter %s, wo electron-builder es hinlegt', (id, cli, app) => {
    expect(appProgramPath(cli, id)).toBe(app)
  })

  it('wird auf dem laufenden System gefunden; ohne es gibt es kein Programm', async () => {
    const cli = join(folder, 'Contents', 'Resources', 'bin', 'minimap')
    await mkdir(dirname(cli), { recursive: true })
    await writeFile(cli, '')
    expect(await appProgramBeside(cli, system)).toBeUndefined()
    const app = appProgramPath(cli, system)
    // Ein Ordner dieses Namens ist kein Programm.
    await mkdir(app, { recursive: true })
    expect(await appProgramBeside(cli, system)).toBeUndefined()
    await rm(app, { recursive: true })
    await writeFile(app, '')
    expect(await appProgramBeside(cli, system)).toEqual({ file: app })
    expect(await appProgramBeside(join(folder, 'fort'), system)).toBeUndefined()
  })

  it('zählt vom Ziel eines Verweises, etwa aus einem Ordner im PATH', async () => {
    const bin = join(folder, 'Contents', 'Resources', 'bin')
    await mkdir(bin, { recursive: true })
    await writeFile(join(bin, 'minimap'), '')
    const app = appProgramPath(join(bin, 'minimap'), system)
    await mkdir(dirname(app), { recursive: true })
    await writeFile(app, '')
    // Ein Verweis auf einen Ordner geht unter Windows ohne Administratorrechte.
    await symlink(bin, join(folder, 'verweis'), 'junction')
    expect(await appProgramBeside(join(folder, 'verweis', 'minimap'), system)).toEqual({ file: app })
  })
})

it('vererbt weder Tür noch Tokens der CLI, sonst alles', () => {
  expect(
    coreEnvironment({
      PATH: '/bin',
      ELECTRON_RUN_AS_NODE: '1',
      MINIMAP_AGENT_DOOR: 'x',
      MINIMAP_AGENT_TOKEN: 'x',
      MINIMAP_CLIENT_TOKEN: 'x',
      MINIMAP_LANGUAGE: 'de'
    })
  ).toEqual({ PATH: '/bin', MINIMAP_LANGUAGE: 'de' })
})

it('nimmt nur unter Linux ohne Anzeige den Schalter ohne Anzeige', () => {
  expect(displaySwitches('linux', {})).toEqual(['--ozone-platform=headless'])
  expect(displaySwitches('linux', { DISPLAY: ':0' })).toEqual([])
  expect(displaySwitches('linux', { WAYLAND_DISPLAY: 'wayland-0' })).toEqual([])
  expect(displaySwitches('win32', {})).toEqual([])
  expect(displaySwitches('darwin', {})).toEqual([])
})

describe('der Prozess', () => {
  const launch = (file: string, script: string, lines: string[]) =>
    coreLauncher({
      system,
      env: { ...process.env, DISPLAY: ':0' },
      program: async () => ({ file, args: ['-e', script, '--'] })
    }).launch((line) => void lines.push(line))

  it('trägt Zeilen in beide Richtungen und meldet Exitcode und stderr', async () => {
    const lines: string[] = []
    const core = await launch(
      process.execPath,
      `console.log(process.argv.at(-1)); console.error('nebenbei')
       require('node:readline').createInterface({ input: process.stdin }).on('line', (line) => { console.log('> ' + line); process.exit(3) })`,
      lines
    )
    if ('reason' in core) throw new Error(core.reason)
    core.send('stop')
    expect(await core.ended).toEqual({ code: 3, errors: expect.stringContaining('nebenbei') })
    expect(lines).toEqual(['serve', '> stop'])
    // Nach dem Ende ohne Wirkung.
    core.send('stop')
  })

  it('meldet das Ende auch, wenn ein Programm weiterläuft, das der Kern gestartet hat, mit allem, was er noch schrieb', async ({
    skip
  }) => {
    skip(system !== 'win32', 'nur unter Windows erbt es die Pipes ungefragt')
    const lines: string[] = []
    const core = await launch(
      process.execPath,
      `const { pid } = require('node:child_process').spawn(process.execPath, ['-e', 'setTimeout(() => {}, 20000)'], { stdio: 'inherit', detached: true })
       console.log(pid); console.log('letzte Zeile'); process.exit(3)`,
      lines
    )
    if ('reason' in core) throw new Error(core.reason)
    expect((await core.ended).code).toBe(3)
    expect(lines).toEqual([expect.stringMatching(/^\d+$/), 'letzte Zeile'])
    // Wirft, wenn es schon zu Ende wäre: Dann hätte der Test nichts gezeigt.
    process.kill(Number(lines[0]), 'SIGKILL')
  })

  it('endet hart auf Verlangen', async () => {
    const core = await launch(process.execPath, 'setInterval(() => {}, 1000)', [])
    if ('reason' in core) throw new Error(core.reason)
    core.kill()
    expect((await core.ended).code).not.toBe(0)
  })

  it('wirft nicht, wenn sich das Programm nicht starten lässt oder fehlt', async () => {
    await copyFile(import.meta.filename, join(folder, 'kein-programm'))
    const core = await launch(join(folder, 'kein-programm'), '', [])
    if ('reason' in core) throw new Error(core.reason)
    expect(await core.ended).toMatchObject({ code: null, errors: expect.stringMatching(/\S/) })
    const missing = coreLauncher({ system, env: {}, program: async () => undefined })
    expect(await missing.launch(() => {})).toEqual({ reason: 'app-not-found' })
  })
})
