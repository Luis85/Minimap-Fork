/**
 * Zwei Prozesse schreiben dieselbe Datei der Einstellungsschicht (app-rahmen/118): Während dieser hier zwischen Lesen
 * und Schreiben steht, setzt ein zweiter den strengsten Wert eines anderen Schlüssels. Nie meldet er Erfolg, und die
 * Datei sagt danach etwas anderes.
 */
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterAll, beforeAll, expect, it, onTestFinished, vi } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { createAppData } from '@src/main/adapters/app-data'
import { jsonSettingValues } from '@src/main/adapters/app-data/setting-values'
import type { AppData } from '@src/main/ports/app-data'
import { createSettingsLayer } from '@src/main/settings/layer'
import { memoryFiles } from '@tests/fakes/memory-files'
import { exampleSettings } from '@tests/support/example-settings'
import { bundleProgram } from '@scripts/lib/node-sea.mjs'

const folder = absolutePath('/projekt')
let programs: string
let program: string

const from = (path: string) => JSON.stringify(resolve('src/main', path))

/** Der zweite Prozess: dieselbe Schicht am selben Profil; er setzt einen Wert als Besitzer und gibt die Antwort aus. */
const SECOND = `
import { createAppData } from ${from('adapters/app-data/index.ts')}
import { jsonSettingValues } from ${from('adapters/app-data/setting-values.ts')}
import { createSettingsLayer } from ${from('settings/layer.ts')}
const [profile, folder, definitions, key, value] = process.argv.slice(2)
const isMove = key === '$move'
const refused = []
const log = { error: (operation, reason) => refused.push([operation, reason]), warn() {}, info() {}, debug() {} }
const layer = createSettingsLayer({
  definitions: JSON.parse(definitions),
  store: jsonSettingValues(createAppData((name) => profile + '/' + name, log), {}, 'posix'),
  events: { publish() {}, on: () => () => {} },
  log
})
if (isMove) {
  layer.move(JSON.parse(value), () => undefined)
  console.log(JSON.stringify(refused.filter(([operation]) => operation === 'setting-values.move')))
} else layer.set(key, JSON.parse(value), { caller: { kind: 'owner' }, folder }).then((answer) => console.log(JSON.stringify(answer)))
`

beforeAll(async () => {
  programs = mkdtempSync(join(tmpdir(), 'minimap-second-writer-'))
  const entry = join(programs, 'second.mjs')
  program = join(programs, 'second.cjs')
  writeFileSync(entry, SECOND)
  await bundleProgram(entry, program)
}, 60_000)

afterAll(() => rmSync(programs, { recursive: true, force: true }))

function setUp() {
  const profile = mkdtempSync(join(tmpdir(), 'minimap-two-processes-'))
  onTestFinished(() => rmSync(profile, { recursive: true, force: true }))
  const log = { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() }
  const second = (key: string, value: unknown) => {
    const args = [program, profile, folder, JSON.stringify(exampleSettings), key, JSON.stringify(value)]
    return JSON.parse(execFileSync(process.execPath, args, { encoding: 'utf8' })) as unknown
  }
  const data = createAppData((name) => join(profile, name), log)
  /** Läuft einmal, wenn dieser Prozess gelesen und noch nicht geschrieben hat. */
  let between: (() => void) | undefined
  const update: AppData['update'] = (file, change, options) =>
    data.update(
      file,
      (current) => {
        const next = change(current)
        const run = between
        between = undefined
        run?.()
        return next
      },
      options
    )
  const layer = createSettingsLayer({
    definitions: exampleSettings,
    store: jsonSettingValues({ read: data.read, update }, memoryFiles({}), 'posix'),
    events: { publish: vi.fn(), on: () => () => {} },
    log
  })
  const whileWriting = (run: () => void) => void (between = run)
  return { layer, second, whileWriting }
}

it.each([
  { file: 'setting-values.json', key: 'core.exampleServer', loose: true, strict: false, other: 'core.exampleSlider', value: 20 }, // prettier-ignore
  { file: 'folder-settings.json', key: 'core.exampleAccess', loose: { a: 'see' }, strict: {}, other: 'core.exampleLocal', value: 'x' } // prettier-ignore
] as const)(
  '$file: Die strengere Wahl des zweiten Prozesses geht nie still verloren',
  async ({ key, loose, strict, other, value }) => {
    const { layer, second, whileWriting } = setUp()
    const byOwner = { caller: { kind: 'owner' }, folder } as const
    await layer.set(key, loose, byOwner)
    const answers: unknown[] = []
    whileWriting(() => answers.push(second(key, strict)))
    expect(await layer.set(other, value, byOwner)).toEqual({ value })
    // Die Datei gehört gerade dem ersten: Der zweite erfährt, dass sein Wert nicht steht.
    expect(answers).toEqual([{ reason: 'failed' }])
    expect(await layer.get(key, folder)).toEqual({ value: loose, source: 'stored' })

    expect(second(key, strict)).toEqual({ value: strict })
    expect(await layer.get(key, folder)).toEqual({ value: strict, source: 'stored' })
    expect(await layer.get(other, folder)).toEqual({ value, source: 'stored' })
  },
  30_000
)

it('Umzug: Zwei Prozesse zugleich ziehen einmal um, und keiner überschreibt den anderen (app-rahmen/120)', async () => {
  const { layer, second, whileWriting } = setUp()
  const step = (value: number) => ({ version: 1, values: { 'core.exampleSlider': value, 'core.exampleNumber': 2000 } })
  const answers: unknown[] = []
  whileWriting(() => answers.push(second('$move', step(21))))
  layer.move(step(20), () => undefined)
  // Die Datei gehörte gerade dem ersten: Der zweite schrieb nichts und versucht es beim nächsten Start.
  expect(answers).toEqual([[['setting-values.move', 'io']]])
  expect(second('$move', step(22))).toEqual([])
  expect(layer.current('core.exampleSlider')).toBe(20)

  // Eine Wahl des Nutzers im ersten, dann der Umzug eines späteren Schritts im zweiten: Die Wahl bleibt.
  await layer.set('core.exampleSlider', 14, { caller: { kind: 'owner' } })
  expect(second('$move', { ...step(22), version: 2 })).toEqual([])
  expect(await layer.get('core.exampleSlider')).toEqual({ value: 14, source: 'stored' })
  expect(second('core.exampleServer', false)).toEqual({ value: false })
  expect([layer.hasMoved(1), layer.hasMoved(2)]).toEqual([true, true])
}, 30_000)
