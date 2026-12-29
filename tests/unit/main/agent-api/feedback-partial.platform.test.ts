/** Eine Sicherung erscheint erst vollständig am Ziel, auch nach einem Abbruch (release/08). */
import {
  existsSync,
  linkSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  statSync,
  unlinkSync,
  writeFileSync
} from 'node:fs'
import { dirname } from 'node:path'
import { afterEach, expect, it, vi } from 'vitest'
import { first, setup } from './feedback-service.testutil'
import { valueOf } from './feedback.testutil'

vi.mock('node:fs', async (original) => {
  const fs = await original<typeof import('node:fs')>()
  return {
    ...fs,
    linkSync: vi.fn(fs.linkSync),
    unlinkSync: vi.fn(fs.unlinkSync),
    writeFileSync: vi.fn(fs.writeFileSync)
  }
})
const actual = await vi.importActual<typeof import('node:fs')>('node:fs')
afterEach(() => {
  vi.mocked(linkSync).mockReset()
  vi.mocked(writeFileSync).mockReset()
  vi.mocked(unlinkSync).mockReset()
})

const damaged = Buffer.from('{"drafts":[{"title":"Test"}')
function restart() {
  const { path, start } = setup()
  actual.writeFileSync(path, damaged)
  const prepare = () => {
    const service = start()
    const offer = valueOf(service.prepareRestart(first))
    if (offer.kind !== 'backup') throw new Error(offer.kind)
    return { backup: offer.path, confirm: () => service.restart(first, offer.token) }
  }
  const offer = prepare()
  const staging = path + '.' + offer.backup.slice(-32) + '.tmp'
  function intact() {
    expect(readFileSync(path)).toEqual(damaged)
    expect(unlinkSync).not.toHaveBeenCalledWith(offer.backup)
  }
  function retry() {
    const next = prepare()
    expect(next.backup).toBe(offer.backup)
    expect(next.confirm()).toEqual({ value: true })
    expect(readFileSync(offer.backup)).toEqual(damaged)
    expect(statSync(offer.backup).nlink).toBe(1)
    expect(readdirSync(dirname(path))).toHaveLength(2)
    expect(unlinkSync).not.toHaveBeenCalledWith(offer.backup)
  }
  return { path, staging, intact, retry, ...offer }
}

function failWrite(afterPartial?: () => void) {
  vi.mocked(writeFileSync).mockImplementationOnce((file, content, options) => {
    if (typeof content !== 'string' && !Buffer.isBuffer(content)) throw new Error('Inhalt erwartet')
    actual.writeFileSync(file, content.slice(0, 4), options)
    afterPartial?.()
    throw Object.assign(new Error('ENOSPC'), { code: 'ENOSPC' })
  })
}

it('hinterlässt nach Teilfehlern kein Fragment unter dem endgültigen Namen', () => {
  const { backup, staging, confirm, intact, retry } = restart()
  failWrite()
  expect(confirm()).toEqual({ reason: 'feedback-storage' })
  expect(confirm()).toEqual({ reason: 'expired' })
  intact()
  expect(existsSync(backup)).toBe(false)
  expect(existsSync(staging)).toBe(false)
  retry()
})

it('erkennt nach hartem Abbruch eine unvollständige vorläufige Kopie erst bei neuer Bestätigung', () => {
  const { staging, intact, retry } = restart()
  const part = damaged.subarray(0, 4)
  actual.writeFileSync(staging, part, { flag: 'wx', mode: 0o600 })
  intact()
  expect(readFileSync(staging)).toEqual(part)
  retry()
})

it('gibt nur den zweiten Namen frei, wenn nach der Verknüpfung das Aufräumen scheitert', () => {
  const { backup, staging, confirm, intact, retry } = restart()
  vi.mocked(unlinkSync).mockImplementationOnce(() => {
    throw new Error('EBUSY')
  })
  expect(confirm()).toEqual({ reason: 'feedback-storage' })
  intact()
  expect(readFileSync(backup)).toEqual(damaged)
  expect(readFileSync(staging)).toEqual(damaged)
  expect(statSync(backup).nlink).toBe(2)
  retry()
  expect(linkSync).toHaveBeenCalledOnce()
})

it('verzichtet bei fehlender Unterstützung auf eine halbfertige Sicherung und erhält das Original', () => {
  const { backup, staging, confirm, intact, retry } = restart()
  vi.mocked(linkSync).mockImplementationOnce(() => {
    throw Object.assign(new Error('ENOTSUP'), { code: 'ENOTSUP' })
  })
  expect(confirm()).toEqual({ reason: 'feedback-storage' })
  intact()
  expect(existsSync(backup)).toBe(false)
  expect(existsSync(staging)).toBe(false)
  retry()
})

it('ersetzt auch ein unmittelbar vor dem Verknüpfen belegtes Ziel nicht', () => {
  const { backup, staging, confirm, intact } = restart()
  vi.mocked(linkSync).mockImplementationOnce((temp, target) => {
    actual.writeFileSync(backup, 'andere Sicherung', { flag: 'wx', mode: 0o600 })
    actual.linkSync(temp, target)
  })
  expect(confirm()).toEqual({ reason: 'feedback-storage' })
  intact()
  expect(readFileSync(backup, 'utf8')).toBe('andere Sicherung')
  expect(existsSync(staging)).toBe(false)
})

it('löscht bei gleichzeitiger Fertigstellung der einzigen Kopie nie am Sicherungspfad', () => {
  const { path, backup, confirm } = restart()
  failWrite(() => {
    actual.writeFileSync(backup, damaged)
    rmSync(path)
  })
  expect(confirm()).toEqual({ reason: 'feedback-storage' })
  expect(unlinkSync).not.toHaveBeenCalledWith(backup)
  expect(readFileSync(backup)).toEqual(damaged)
})

it('räumt bei Schreibabbruch im leeren Bestand den eigenen Teilentwurf weg', () => {
  const { backup, confirm, intact, retry } = restart()
  vi.mocked(writeFileSync).mockImplementationOnce(actual.writeFileSync)
  failWrite()
  expect(confirm()).toEqual({ reason: 'feedback-storage' })
  intact()
  expect(readFileSync(backup)).toEqual(damaged)
  expect(readdirSync(dirname(backup))).toHaveLength(2)
  retry()
})

it('bewahrt ein ausgetauschtes Fragment am endgültigen Ziel', () => {
  const { backup, staging, confirm, intact } = restart()
  failWrite(() => {
    renameSync(staging, staging + '.verschoben')
    actual.writeFileSync(backup, damaged.subarray(0, 4), { mode: 0o600 })
  })
  expect(confirm()).toEqual({ reason: 'feedback-storage' })
  intact()
  expect(readFileSync(backup)).toEqual(damaged.subarray(0, 4))
})

it('bewahrt das eigene Fragment bei gleichzeitigem Verlust des Originals', () => {
  const { path, backup, staging, confirm } = restart()
  failWrite(() => rmSync(path))
  expect(confirm()).toEqual({ reason: 'feedback-storage' })
  expect(existsSync(backup)).toBe(false)
  expect(readFileSync(staging)).toEqual(damaged.subarray(0, 4))
})
