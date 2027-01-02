/** Ändern, ohne dass der Hauptthread auf die Platte wartet (remote-control/542): nichts geht verloren, nichts bleibt liegen. */
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import fs from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createAppData } from '@src/main/adapters/app-data'
import { APP_FILES } from '@src/main/ports/app-data'
import { asObject } from '@src/shared/util/as-object'

const FILE = APP_FILES.sessionRegister
let folder: string
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'minimap-behind-'))
})
afterEach(() => {
  vi.restoreAllMocks()
  rmSync(folder, { recursive: true, force: true })
})
const open = () => createAppData((file) => join(folder, file))
const stored = (): unknown => JSON.parse(readFileSync(join(folder, FILE), 'utf8'))
const drafts = () => readdirSync(folder).filter((name) => name.endsWith('.tmp'))
const plus = (key: string) => (current: unknown) => ({ ...asObject(current), [key]: true })

describe('Ändern neben dem Hauptthread', () => {
  it('ersetzt die Datei erst, wenn der Entwurf gesichert ist, und lässt bis dahin den alten Inhalt stehen', async () => {
    const data = open()
    data.update(FILE, plus('alt'))
    const written = data.updateBehind!(FILE, plus('neu'))
    expect(stored()).toEqual({ version: 1, alt: true })
    expect(await written).toEqual({ ok: true })
    expect(stored()).toEqual({ version: 1, alt: true, neu: true })
    expect(drafts()).toEqual([])
  })

  it('sichert nichts am Stück auf die Platte', async () => {
    const data = open()
    data.update(FILE, plus('alt'))
    const atOnce = vi.spyOn(fs, 'fsyncSync')
    const whole = vi.spyOn(fs, 'writeFileSync')
    await data.updateBehind!(FILE, plus('neu'))
    expect(atOnce).not.toHaveBeenCalled()
    expect(whole).not.toHaveBeenCalled()
  })

  it('beginnt mit dem neuen Inhalt von vorn, wenn inzwischen jemand schrieb', async () => {
    const data = open()
    data.update(FILE, plus('alt'))
    const change = vi.fn(plus('neu'))
    const written = data.updateBehind!(FILE, change)
    open().update(FILE, plus('anderer'))
    expect(await written).toEqual({ ok: true })
    expect(change).toHaveBeenCalledTimes(2)
    expect(stored()).toEqual({ version: 1, alt: true, anderer: true, neu: true })
    expect(drafts()).toEqual([])
  })

  it('schreibt am Stück, wenn jedes Mal jemand dazwischenkommt', async () => {
    const data = open()
    let count = 0
    const change = vi.fn((current: unknown) => {
      queueMicrotask(() => count++ < 3 && writeFileSync(join(folder, FILE), JSON.stringify({ anderer: count })))
      return plus('neu')(current)
    })
    expect(await data.updateBehind!(FILE, change)).toEqual({ ok: true })
    expect(change).toHaveBeenCalledTimes(4)
    expect(stored()).toMatchObject({ neu: true })
    expect(drafts()).toEqual([])
  })

  it('lässt ohne Änderung alles, wie es ist, und eine neuere Fassung unberührt', async () => {
    const data = open()
    expect(await data.updateBehind!(FILE, () => undefined)).toEqual({ ok: false, reason: 'unchanged' })
    expect(readdirSync(folder)).toEqual([])
    writeFileSync(join(folder, FILE), '{"version":9}')
    const change = vi.fn(plus('neu'))
    expect(await data.updateBehind!(FILE, change)).toEqual({ ok: false, reason: 'unsupported-version' })
    expect(change).not.toHaveBeenCalled()
    expect(stored()).toEqual({ version: 9 })
  })

  it('legt eine kaputte Datei beiseite wie jedes Schreiben', async () => {
    writeFileSync(join(folder, FILE), '{kaputt')
    expect(await open().updateBehind!(FILE, plus('neu'))).toEqual({ ok: true })
    expect(stored()).toEqual({ version: 1, neu: true })
    expect(readdirSync(folder).some((name) => name.startsWith(`${FILE}.corrupt-`))).toBe(true)
  })

  it('meldet einen Fehler der Platte als Grund', async () => {
    writeFileSync(join(folder, 'datei'), '')
    const error = vi.fn()
    const log = { error, info: vi.fn(), warn: vi.fn() }
    const data = createAppData((file) => join(folder, 'datei', file), log)
    expect(await data.updateBehind!(FILE, plus('neu'))).toEqual({ ok: false, reason: 'io' })
    expect(error).toHaveBeenCalledOnce()
  })
})
