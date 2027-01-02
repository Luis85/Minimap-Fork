/** Checkdefinitionen schreiben (checks/09), am echten Dateisystem: Verweise und Stände zählen dort wirklich. */
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { checkFiles } from '@src/main/checks'
import { absolutePath } from '@src/shared/brands'

let base: string
beforeEach(() => {
  base = realpathSync(mkdtempSync(join(tmpdir(), 'minimap-checks-')))
  mkdirSync(join(base, 'projekt'))
  put('lint.mjs', '')
})
afterEach(() => rmSync(base, { recursive: true, force: true }))

const at = (path: string) => join(base, 'projekt', path)
const put = (path: string, text: string) => writeFileSync(at(path), text)
const LINT = '.minimap/checks/lint.yaml'
const TEXT = 'run: lint.mjs\n'
const checks = () => checkFiles(environmentFiles)
const named = (name: string) => ({ environment: absolutePath(join(base, 'projekt')), name })
async function created(name = 'lint', text = TEXT) {
  const saved = await checks().save(named(name), text, null)
  if ('reason' in saved) throw new Error(saved.reason)
  return saved.value.revision
}

describe('speichern', () => {
  it('legt Ordner und Datei an; die Quelle nennt denselben Stand', async () => {
    const revision = await created()
    expect(readFileSync(at(LINT), 'utf8')).toBe(TEXT)
    expect(await checks().source(named('lint'))).toEqual({
      value: { file: LINT, text: TEXT, revision, problems: [] }
    })
  })

  it.each([
    ['- a', { reason: 'yaml' }],
    ['run: lint.mjs\nfarbe: rot', { field: 'farbe', reason: 'field' }],
    ['title: Lint', { reason: 'choice' }],
    ['run: lint.mjs\ntimeout: bald', { field: 'timeout', reason: 'value' }],
    ['run: lint.mjs\non: [merged]', { field: 'on', reason: 'event' }],
    ['run: ../lint.mjs', { field: 'run', reason: 'outside' }],
    ['run: fehlt.mjs', { field: 'run', reason: 'script' }],
    ['checks: [fehlt]', { field: 'checks', reason: 'check' }],
    ['checks: [neu]', { field: 'checks', reason: 'cycle' }]
  ])('schreibt nicht, was nicht gilt: %j', async (text, problem) => {
    expect(await checks().save(named('neu'), text, null)).toEqual({
      reason: 'invalid',
      problem: { file: 'neu.yaml', ...problem }
    })
    expect(existsSync(at('.minimap'))).toBe(false)
  })

  it('schreibt nur über den gelesenen Stand', async () => {
    const revision = await created()
    expect(await checks().save(named('lint'), TEXT, null)).toEqual({ reason: 'exists' })
    put(LINT, 'title: Von Hand\nrun: lint.mjs\n')
    expect(await checks().save(named('lint'), 'title: Neu\nrun: lint.mjs\n', revision)).toEqual({ reason: 'changed' })
    expect(readFileSync(at(LINT), 'utf8')).toContain('Von Hand')
    rmSync(at(LINT))
    expect(await checks().save(named('lint'), TEXT, revision)).toEqual({ reason: 'changed' })
    expect(existsSync(at(LINT))).toBe(false)
  })

  it('ein ungültiger Check lässt sich lesen und ersetzen', async () => {
    await created()
    put(LINT, 'run: weg.mjs\n')
    const read = await checks().source(named('lint'))
    if (!('value' in read)) throw new Error(read.reason)
    expect(read.value.problems).toEqual([{ file: 'lint.yaml', field: 'run', reason: 'script' }])
    expect(await checks().save(named('lint'), TEXT, read.value.revision)).toHaveProperty('value')
  })

  // Unter Windows braucht ein Dateiverweis Rechte, die der Testrechner nicht hat; Junctions gehen.
  it('folgt keinem Verweis nach draußen, weder am Ordner noch darüber', async () => {
    mkdirSync(join(base, 'fremd/checks'), { recursive: true })
    symlinkSync(join(base, 'fremd'), at('.minimap'), 'junction')
    const refused = (entry: string) => ({ reason: 'write-failed', file: { reason: 'not-a-file', entry } })
    expect(await checks().save(named('lint'), TEXT, null)).toEqual(refused('.minimap'))
    rmSync(at('.minimap'), { recursive: true })
    mkdirSync(at('.minimap'))
    mkdirSync(at('anderswo'))
    symlinkSync(at('anderswo'), at('.minimap/checks'), 'junction')
    expect(await checks().save(named('lint'), TEXT, null)).toEqual(refused('.minimap/checks'))
    expect(await checks().source(named('lint'))).toEqual({ reason: 'unavailable' })
    expect(existsSync(at('anderswo/lint.yaml')) || existsSync(join(base, 'fremd/checks/lint.yaml'))).toBe(false)
  })
})

describe('entfernen', () => {
  it('löscht nur den gelesenen Stand und lässt das Skript liegen', async () => {
    const revision = await created()
    expect(await checks().remove(named('lint'), 'veraltet')).toEqual({ reason: 'changed' })
    expect(await checks().remove(named('lint'), revision)).toEqual({ value: { file: LINT } })
    expect([existsSync(at(LINT)), existsSync(at('lint.mjs'))]).toEqual([false, true])
    expect(await checks().remove(named('lint'), revision)).toEqual({ reason: 'not-found' })
  })

  it('lässt stehen, was eine Gruppe noch nennt', async () => {
    const revision = await created()
    await created('alles', 'checks: [lint]\n')
    expect(await checks().remove(named('lint'), revision)).toEqual({ reason: 'referenced' })
  })
})
