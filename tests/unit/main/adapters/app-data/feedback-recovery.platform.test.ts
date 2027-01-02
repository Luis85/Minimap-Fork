/** Erst nach Bestätigung darf ein unbrauchbarer Feedbackbestand einer leeren Datei weichen (release/08). */
import {
  chmodSync,
  fsyncSync,
  linkSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync
} from 'node:fs'
import { dirname, join } from 'node:path'
import { afterEach, expect, it, vi } from 'vitest'
import { createAppData } from '@src/main/adapters/app-data'
import { jsonProfile } from '@src/main/adapters/app-data/profile'
import { APP_FILES } from '@src/main/ports/app-data'
import { profileFolder } from '@tests/support/profile-folder'

vi.mock('node:fs', async (original) => {
  const fs = await original<typeof import('node:fs')>()
  return {
    ...fs,
    fsyncSync: vi.fn(fs.fsyncSync),
    renameSync: vi.fn(fs.renameSync),
    writeFileSync: vi.fn(fs.writeFileSync)
  }
})
const actual = await vi.importActual<typeof import('node:fs')>('node:fs')
afterEach(() => {
  vi.mocked(fsyncSync).mockReset()
  vi.mocked(renameSync).mockReset()
  vi.mocked(writeFileSync).mockReset()
})
/** Läuft einmal, sobald der nächste Entwurf geschrieben ist: zuerst der der Sicherung, dann der des leeren Bestands. */
const afterWrite = (work: () => void) =>
  vi.mocked(writeFileSync).mockImplementationOnce((...args) => {
    actual.writeFileSync(...args)
    work()
  })

const file = APP_FILES.feedbackDrafts
const backups = (path: string) =>
  readdirSync(dirname(path))
    .filter((name) => name.startsWith(file + '.corrupt-'))
    .map((name) => join(dirname(path), name))

function feedbackProfile() {
  const { file } = profileFolder()
  const open = () => jsonProfile(createAppData(file), { error: vi.fn() }, 'posix').feedbackDrafts
  return { open, path: file(APP_FILES.feedbackDrafts) }
}

function damaged(raw: Buffer | string = '{') {
  const { open, path } = feedbackProfile()
  writeFileSync(path, raw)
  const prepare = () => {
    const result = open().prepareRestart!()
    if ('reason' in result) throw new Error(result.reason)
    if (result.value.kind !== 'backup') throw new Error(result.value.kind)
    return result.value
  }
  return { open, path, prepare }
}

it('bewahrt leere, beschädigte und neuere Dateien bis zur Bestätigung und sichert dann exakt die gelesenen Bytes', () => {
  for (const raw of [
    Buffer.alloc(0),
    Buffer.from('{'),
    Buffer.from('{"version":"2","drafts":[]}'),
    Buffer.from('{"version":1,"drafts":[{}]}'),
    Buffer.from('{"drafts":[],"ambiguous":["00000000-0000-4000-8000-000000000001"]}'),
    Buffer.from([0xff, 0x00, 0xfe]),
    Buffer.from('\uFEFF{"version":2,"drafts":[]}\r\n')
  ]) {
    const { path, open, prepare } = damaged(raw)
    const reason = raw.includes('"version":2') ? 'unsupported-version' : 'corrupt'
    const offer = prepare()
    expect(offer.reason).toBe(reason)
    expect(open().read()).toEqual({ reason })
    expect(open().change(() => ({ drafts: [] }))).toBe(reason)
    expect(readFileSync(path)).toEqual(raw)
    expect(readdirSync(dirname(path))).toEqual([file])
    expect(offer.restart()).toBe('saved')
    expect(open().read()).toStrictEqual({ value: { drafts: [] } })
    expect(JSON.parse(readFileSync(path, 'utf8'))).toEqual({ version: 1, drafts: [] })
    const copies = backups(path)
    expect(copies).toHaveLength(1)
    expect(readFileSync(copies[0]!)).toEqual(raw)
    if (process.platform !== 'win32') expect(statSync(copies[0]!).mode & 0o777).toBe(0o600)
    expect(readdirSync(dirname(path))).toHaveLength(2)
  }
})

it('bietet bei fehlender, gültiger und unlesbarer Datei keinen Neustart an', () => {
  const { path, open } = feedbackProfile()
  expect(open().prepareRestart!()).toEqual({ reason: 'changed' })
  expect(readdirSync(dirname(path))).toEqual([])
  for (const raw of ['\uFEFF{"drafts":[]}', '{"version":1,"drafts":[]}']) {
    writeFileSync(path, raw)
    expect(open().prepareRestart!()).toEqual({ reason: 'changed' })
    expect(readFileSync(path, 'utf8')).toBe(raw)
  }
  rmSync(path)
  mkdirSync(path)
  expect(open().prepareRestart!()).toEqual({ reason: 'unavailable' })
  expect(readdirSync(dirname(path))).toEqual([file])
})

it('vergleicht selbst gleich aussehende ungültige Bytes erneut und verbraucht eine überholte Bestätigung', () => {
  const { path, prepare } = damaged(Buffer.from([0xff]))
  const { restart } = prepare()
  writeFileSync(path, Buffer.from([0xfe]))
  expect(restart()).toBe('changed')
  expect(readFileSync(path)).toEqual(Buffer.from([0xfe]))
  writeFileSync(path, Buffer.from([0xff]))
  expect(restart()).toBe('changed')
  expect(backups(path)).toEqual([])
})

it('schützt den neuen Bestand vor Bestätigungen aus zwei Fenstern und vor Wiederholung', () => {
  const { prepare, path } = damaged()
  const a = prepare()
  const b = prepare()
  expect(a.restart()).toBe('saved')
  const valid = '{"version":1,"drafts":[]}'
  writeFileSync(path, valid)
  expect(b.restart()).toBe('changed')
  expect(readFileSync(path, 'utf8')).toBe(valid)
  writeFileSync(path, '{')
  expect(a.restart()).toBe('changed')
  expect(readFileSync(path, 'utf8')).toBe('{')
  expect(backups(path)).toHaveLength(1)
})

it('verweigert den Neustart bei Verlust der Datei oder einem späteren Lesefehler', () => {
  const { prepare, path } = damaged()
  const a = prepare()
  const b = prepare()
  rmSync(path)
  expect(a.restart()).toBe('changed')
  mkdirSync(path)
  expect(b.restart()).toBe('unavailable')
  expect(backups(path)).toEqual([])
})

it('überschreibt bei einer Namenskollision keine vorhandene Sicherung und versucht es nicht erneut', () => {
  const { path, prepare } = damaged()
  const { path: existing, restart } = prepare()
  writeFileSync(existing, 'ältere Sicherung', { mode: 0o600 })
  expect(restart()).toBe('unavailable')
  expect(readFileSync(existing, 'utf8')).toBe('ältere Sicherung')
  expect(readFileSync(path, 'utf8')).toBe('{')
  expect(readdirSync(dirname(path))).toHaveLength(2)
})

it('behält nach einem Schreibfehler das Original und verlangt eine neue Bestätigung', () => {
  const { path, prepare } = damaged()
  const { restart } = prepare()
  vi.mocked(writeFileSync).mockImplementationOnce(() => {
    throw new Error('ENOSPC')
  })
  expect(restart()).toBe('unavailable')
  expect(restart()).toBe('changed')
  expect(readFileSync(path, 'utf8')).toBe('{')
  expect(renameSync).not.toHaveBeenCalled()
})

it('bringt Sicherung und Ordner auf die Platte, bevor der leere Bestand das Original ersetzt', () => {
  const { prepare } = damaged()
  const offer = prepare()
  vi.mocked(fsyncSync).mockClear()
  vi.mocked(writeFileSync).mockClear()
  expect(offer.restart()).toBe('saved')
  const [backup, empty] = vi.mocked(writeFileSync).mock.calls
  expect(backup).toEqual([expect.any(String), Buffer.from('{'), { flag: 'wx', mode: 0o600, flush: true }])
  expect(empty?.[2]).toEqual({ flush: true })
  // Unter Windows lässt sich ein Ordner so nicht sichern.
  if (process.platform === 'win32') return
  expect(fsyncSync).toHaveBeenCalledOnce()
  expect(vi.mocked(fsyncSync).mock.invocationCallOrder[0]).toBeLessThan(
    vi.mocked(renameSync).mock.invocationCallOrder[0]!
  )
})

it('prüft die Sicherung vor dem Ersetzen bytegenau', () => {
  const { path, prepare } = damaged()
  afterWrite(() => undefined)
  afterWrite(() => {
    for (const copy of backups(path)) actual.writeFileSync(copy, 'unvollständig')
  })
  expect(prepare().restart()).toBe('unavailable')
  expect(readFileSync(path, 'utf8')).toBe('{')
  expect(renameSync).not.toHaveBeenCalled()
})

it('bewahrt fremde Änderungen noch während des Schreibens', () => {
  const { path, prepare } = damaged()
  afterWrite(() => undefined)
  afterWrite(() => actual.writeFileSync(path, 'anderer Stand'))
  expect(prepare().restart()).toBe('changed')
  expect(readFileSync(path, 'utf8')).toBe('anderer Stand')
  expect(readdirSync(dirname(path))).toHaveLength(2)
  expect(renameSync).not.toHaveBeenCalled()
})

it('ersetzt erst nach der Sicherung und lässt bei gescheitertem Ersetzen das Original stehen', () => {
  const { path, prepare } = damaged()
  vi.mocked(renameSync).mockImplementationOnce(() => {
    throw Object.assign(new Error('EBUSY'), { code: 'EBUSY' })
  })
  expect(prepare().restart()).toBe('unavailable')
  expect(renameSync).toHaveBeenCalledTimes(1)
  expect(readFileSync(path, 'utf8')).toBe('{')
  expect(backups(path).map((copy) => readFileSync(copy, 'utf8'))).toEqual(['{'])
  expect(readdirSync(dirname(path))).toHaveLength(2)
})

it('verwendet nach mehrfachem Fehlschlag dieselbe private Sicherung auch im neuen Profilzugriff', () => {
  const { path, prepare } = damaged()
  vi.mocked(renameSync).mockImplementation(() => {
    throw new Error('EBUSY')
  })
  expect(prepare().restart()).toBe('unavailable')
  const copies = backups(path)
  expect(copies).toHaveLength(1)
  expect(prepare().restart()).toBe('unavailable')
  expect(backups(path)).toEqual(copies)
  vi.mocked(renameSync).mockReset()
  const retry = prepare()
  expect(retry.path).toBe(copies[0])
  expect(retry.restart()).toBe('saved')
  expect(backups(path)).toEqual(copies)
  expect(readFileSync(retry.path, 'utf8')).toBe('{')
})

it('bewahrt die einzige vollständige Kopie auch bei einem Fehler am Ende des Schreibens', () => {
  const { path, prepare } = damaged()
  afterWrite(() => {
    rmSync(path)
    throw new Error('EIO')
  })
  expect(prepare().restart()).toBe('unavailable')
  expect(backups(path)).toEqual([])
  const rest = readdirSync(dirname(path))
  expect(rest).toEqual([expect.stringMatching(/\.tmp$/)])
  expect(readFileSync(join(dirname(path), rest[0]!), 'utf8')).toBe('{')
})

it('lehnt eine verknüpfte oder nicht mehr private Sicherung auch bei gleichen Bytes ab', () => {
  const { path, prepare } = damaged()
  const offer = prepare()
  const other = path + '.andere'
  writeFileSync(other, '{', { mode: 0o600 })
  linkSync(other, offer.path)
  expect(offer.restart()).toBe('unavailable')
  expect(statSync(offer.path).nlink).toBe(2)
  expect(prepare().restart()).toBe('unavailable')
  rmSync(other)
  if (process.platform !== 'win32') {
    const beforeChange = prepare()
    chmodSync(offer.path, 0o644)
    expect(beforeChange.restart()).toBe('unavailable')
    expect(prepare().restart()).toBe('unavailable')
  }
  expect(readFileSync(path, 'utf8')).toBe('{')
  expect(readFileSync(offer.path, 'utf8')).toBe('{')
  expect(renameSync).not.toHaveBeenCalled()
})

it.each([
  { mode: 0o400, text: '{"abgebrochen"' },
  { mode: 0o000, text: '{"ab' }
])('überschreibt bei fehlendem Dateizugriff nie das belegte Sicherungsziel (Fall %#)', ({ mode, text }) => {
  const { path, prepare } = damaged('{"abgebrochen"')
  const target = prepare().path
  writeFileSync(target, text, { flag: 'wx', mode: 0o600 })
  chmodSync(target, mode)
  try {
    expect(prepare().restart()).toBe('unavailable')
    expect(readFileSync(path, 'utf8')).toBe('{"abgebrochen"')
  } finally {
    chmodSync(target, 0o600)
  }
  const moved = target + '.verschoben'
  renameSync(target, moved)
  expect(prepare().restart()).toBe('saved')
  expect(readFileSync(target, 'utf8')).toBe('{"abgebrochen"')
  expect(readFileSync(moved, 'utf8')).toBe(text)
})

it('sichert bei einem späteren anderen Schaden unter neuem Namen und verwendet gleiche Inhalte wieder', () => {
  const { path, prepare } = damaged('erster Schaden')
  const first = prepare()
  expect(first.restart()).toBe('saved')
  writeFileSync(path, 'zweiter Schaden')
  const second = prepare()
  expect(second.path).not.toBe(first.path)
  expect(second.restart()).toBe('saved')
  writeFileSync(path, 'erster Schaden')
  const same = prepare()
  expect(same.path).toBe(first.path)
  expect(same.restart()).toBe('saved')
  expect(readFileSync(first.path, 'utf8')).toBe('erster Schaden')
  expect(readFileSync(second.path, 'utf8')).toBe('zweiter Schaden')
  expect(backups(path)).toHaveLength(2)
})

it('lässt bis zum vollständigen Schreiben das endgültige Ziel frei', () => {
  const { path, prepare } = damaged()
  const offer = prepare()
  let wasFree = false
  afterWrite(() => {
    wasFree = backups(path).length === 0
  })
  expect(offer.restart()).toBe('saved')
  expect(wasFree).toBe(true)
  expect(readFileSync(offer.path, 'utf8')).toBe('{')
})
