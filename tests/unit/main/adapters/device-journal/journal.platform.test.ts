/** Das Geräteprotokoll in einem eigenen Profil, auch nach Neustart und beim Drehen (agenten-zugriff/62). */
import { link, mkdir, mkdtemp, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it, onTestFinished, vi } from 'vitest'
import { fileDeviceJournal } from '@src/main/adapters/device-journal'
import * as privateFiles from '@src/main/adapters/private-file'
import { DEVICE_OPERATIONS, type DeviceOperation } from '@src/main/ports/device-journal'

async function setup() {
  const folder = await mkdtemp(join(tmpdir(), 'device-journal-'))
  onTestFinished(() => rm(folder, { recursive: true, force: true }))
  let time = 10
  const id = crypto.randomUUID()
  const session = crypto.randomUUID()
  const log = { warn: vi.fn() }
  const open = (limit?: number) => fileDeviceJournal(folder, () => time, log, limit)
  const path = (n = 1) => join(folder, `device-actions-000${n}.jsonl`)
  const text = (n = 1) => readFile(path(n), 'utf8')
  return {
    folder,
    id,
    session,
    log,
    open,
    path,
    text,
    clock: (value: number) => {
      time = value
    }
  }
}

it('schreibt genau die sechs Handlungen und nur ihre Kennungen und Ergebniswörter', async () => {
  const { open, text, id, session, path } = await setup()
  const journal = open()
  for (const operation of DEVICE_OPERATIONS) journal.record(id, operation, session, 'ok')
  journal.record(id, 'sessions.list' as DeviceOperation, session, 'ok')
  await journal.read(id)
  const lines = (await text()).trim().split('\n')
  expect(lines).toEqual(
    DEVICE_OPERATIONS.map((operation) => JSON.stringify({ v: 1, at: 10, device: id, operation, session, result: 'ok' }))
  )
  if (process.platform !== 'win32') expect((await stat(path())).mode & 0o777).toBe(0o600)
  expect(await open().read(id)).toEqual({ acted: 10, actions: expect.any(Array) })
})

it('übernimmt aus einer ungültigen Eingabe weder Text noch Taste oder Token', async () => {
  const { open, text, id } = await setup()
  const journal = open()
  const token = 'a'.repeat(64)
  journal.record(id, 'sessions.send', token, 'no-access')
  journal.record(id, 'remote.input', 'enter', 'Mein Auftrag')
  journal.record(id, 'sessions.send', undefined, 'expired')
  journal.record(token, 'sessions.start', undefined, 'ok')
  expect((await journal.read(id)).actions).toHaveLength(3)
  await journal.save?.()
  const saved = await text()
  expect(saved).not.toContain(token)
  expect(saved).not.toContain('enter')
  expect(saved).not.toContain('Mein Auftrag')
  expect(saved).toContain('"result":"no-access"')
  expect(saved).toContain('"result":"expired"')
  expect(saved.trim().split('\n')).toHaveLength(3)
})

it('fasst nur gleiche Ablehnungen je Gerät, Operation und Ergebnis zusammen und leert beim Beenden', async () => {
  const { open, text, id, session, clock } = await setup()
  const other = crypto.randomUUID()
  const journal = open()
  journal.record(id, 'sessions.send', session, 'ok')
  clock(100)
  for (let i = 0; i < 100; i++) journal.record(id, 'sessions.steer', session, 'rate-limited')
  journal.record(id, 'sessions.send', session, 'rate-limited')
  journal.record(other, 'sessions.steer', session, 'rate-limited')
  journal.record(id, 'sessions.steer', session, 'no-access')
  expect(await journal.read(id)).toEqual({ acted: 10, actions: expect.any(Array) })
  expect((await text()).trim().split('\n')).toHaveLength(1)
  clock(60_099)
  journal.record(id, 'sessions.steer', crypto.randomUUID(), 'no-access')
  await journal.save?.()
  const rows = (await text())
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line) as unknown)
  expect(rows).toMatchObject([
    { result: 'ok' },
    { device: id, operation: 'sessions.steer', session, result: 'rate-limited', count: 100 },
    { device: id, operation: 'sessions.send', result: 'rate-limited' },
    { device: other, operation: 'sessions.steer', result: 'rate-limited' },
    { device: id, operation: 'sessions.steer', result: 'no-access', session: null, count: 2, multipleSessions: true }
  ])
  const next = open()
  expect((await next.read(id)).actions).toContainEqual(
    expect.objectContaining({ multipleSessions: true, session: null, count: 2 })
  )
  next.record(id, 'sessions.steer', session, 'rate-limited')
  await next.save?.()
  expect((await text()).trim().split('\n')).toHaveLength(5)
  next.record(id, 'sessions.steer', session, 'rate-limited')
  clock(60_100)
  next.record(id, 'sessions.steer', session, 'rate-limited')
  await next.save?.()
  expect((await text()).trim().split('\n')).toHaveLength(6)
  expect(await text()).toContain('"at":60100')
  expect(await open().read(id)).toEqual({ acted: 10, actions: expect.any(Array) })
})

it('schreibt Ablehnungen nach einer Minute auch ohne weiteren Aufruf und zählt Verfall einzeln', async () => {
  const { open, text, id, session, clock } = await setup()
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  onTestFinished(() => {
    vi.useRealTimers()
  })
  const journal = open()
  for (let n = 0; n < 2; n++) {
    journal.record(id, 'sessions.send', session, 'expired')
    journal.record(id, 'sessions.send', session, 'stale')
  }
  await journal.read(id)
  expect((await text()).trim().split('\n')).toHaveLength(2)
  clock(60_010)
  vi.advanceTimersByTime(60_000)
  await journal.read(id)
  expect((await text()).trim().split('\n')).toHaveLength(3)
  expect(await text()).toContain('"count":2')
  await journal.save?.()
  expect(vi.getTimerCount()).toBe(0)
})

it('merkt Lesen sofort, speichert je Minute nur den Zeitpunkt und erzeugt keine Protokollzeile', async () => {
  const { folder, id, open, clock } = await setup()
  const journal = open()
  journal.seen(id)
  clock(60_009)
  journal.seen(id)
  expect(await journal.read(id)).toEqual({ seen: 60_009 })
  expect(await readdir(folder)).toEqual([`device-seen-${id}.json`])
  expect(await open().read(id)).toEqual({ seen: 10 })
  const next = open()
  next.seen(id)
  await next.read(id)
  expect(await open().read(id)).toEqual({ seen: 10 })
  clock(60_010)
  next.seen(id)
  await next.read(id)
  expect(await open().read(id)).toEqual({ seen: 60_010 })
})

it('dreht vor der Grenze und erhält die ältere Datei auch nach Neustart unverändert', async () => {
  const { open, text, id, session, clock, folder } = await setup()
  const journal = open(220)
  journal.record(id, 'sessions.send', session, 'ok')
  await journal.read(id)
  const first = await text()
  clock(30)
  journal.record(id, 'sessions.start', session, 'no-access')
  expect(await journal.read(id)).toEqual({ acted: 10, actions: expect.any(Array) })
  expect(await text()).toBe(first)
  await journal.save?.()
  expect(await text(2)).toContain('"at":30')
  expect(await readdir(folder)).toHaveLength(2)
  expect(await open(220).read(id)).toEqual({ acted: 10, actions: expect.any(Array) })
})

it.each(['{"v":2,"neuer":true}\n', '{"abgerissen"'])(
  'erhält unbekannte oder unvollständige Dateien (%#)',
  async (raw) => {
    const { folder, path, open, text, id } = await setup()
    const last = join(folder, `device-seen-${id}.json`)
    await writeFile(path(), raw)
    await writeFile(last, raw)
    const journal = open()
    journal.seen(id)
    journal.record(id, 'sessions.answer', undefined, 'ok')
    await journal.read(id)
    expect(await text()).toBe(raw)
    expect(await text(2)).toContain('sessions.answer')
    expect(await readFile(last, 'utf8')).toBe(raw)
  }
)

it('lässt eine während des Betriebs erschienene neuere Fassung beider Dateien stehen', async () => {
  const { open, folder, clock, path, text, id } = await setup()
  const journal = open()
  journal.record(id, 'sessions.answer', undefined, 'ok')
  journal.seen(id)
  await journal.read(id)
  const last = join(folder, `device-seen-${id}.json`)
  const newer = '{"v":2,"seen":12}\n'
  await writeFile(last, newer)
  await writeFile(path(), newer)
  clock(61_000)
  journal.seen(id)
  journal.record(id, 'sessions.steer', undefined, 'ok')
  expect(await journal.read(id)).toEqual({ seen: 61_000, acted: 61_000, actions: expect.any(Array) })
  expect(await readFile(last, 'utf8')).toBe(newer)
  expect(await text()).toBe(newer)
  expect(await text(2)).toContain('sessions.steer')
})

it('unterscheidet einen Lesefehler von fehlender Aktivität und arbeitet danach weiter', async () => {
  const { folder, id, open, log } = await setup()
  const journal = open()
  await rm(folder, { recursive: true })
  await writeFile(folder, '')
  await expect(journal.read(id)).rejects.toThrow()
  expect(log.warn).toHaveBeenCalledWith('device-journal.unavailable', { code: expect.stringMatching(/^E[A-Z0-9]+$/) })
  await rm(folder)
  journal.record(id, 'sessions.answer', undefined, 'ok')
  await expect(journal.read(id)).resolves.toEqual({ acted: 10, actions: expect.any(Array) })
})

it('versucht nach einem Lesefehler der Besuchsdatei die nächste Sichtung erneut', async () => {
  const { folder, id, open, clock } = await setup()
  const path = join(folder, `device-seen-${id}.json`)
  await mkdir(path)
  const journal = open()
  journal.seen(id)
  expect(await journal.read(id)).toEqual({ unavailable: true })
  await rm(path, { recursive: true })
  clock(20)
  journal.seen(id)
  expect(await journal.read(id)).toEqual({ seen: 20 })
  expect(await open().read(id)).toEqual({ seen: 20 })
})

it('versucht nach einem gescheiterten Schreiben schon vor Ablauf der Minute erneut zu speichern', async () => {
  const { folder, id, open, clock, log } = await setup()
  const path = join(folder, `device-seen-${id}.json`)
  const journal = open()
  // Zwischen Lesen und Schreiben belegt ein Ordner den Zielnamen. Das echte rename scheitert auch als root.
  const write = privateFiles.writePrivateFile
  const spy = vi.spyOn(privateFiles, 'writePrivateFile').mockImplementationOnce(async (file, text) => {
    await mkdir(file)
    return write(file, text)
  })
  onTestFinished(() => {
    spy.mockRestore()
  })
  journal.seen(id)
  expect(await journal.read(id)).toEqual({ seen: 10, unavailable: true })
  expect(log.warn).toHaveBeenCalledWith('device-journal.unavailable', { code: expect.stringMatching(/^E[A-Z0-9]+$/) })
  expect(await readdir(folder)).toEqual([`device-seen-${id}.json`])
  await rm(path, { recursive: true })
  clock(20)
  journal.seen(id)
  expect(await journal.read(id)).toEqual({ seen: 20 })
  expect(await open().read(id)).toEqual({ seen: 20 })
})

it.each([220, 4096])(
  'hängt nach einem Wechsel der Generation durch einen anderen Build nur vorne an (%i)',
  async (limit) => {
    const { id, open, path, text } = await setup()
    const journal = open(limit)
    journal.record(id, 'sessions.answer', undefined, 'ok')
    await journal.read(id)
    const first = await text()
    const other = '{"v":2}\n'
    await writeFile(path(2), other)
    journal.record(id, 'sessions.send', undefined, 'ok')
    await journal.read(id)
    expect(await text()).toBe(first)
    expect(await text(2)).toBe(other)
    expect(await text(3)).toContain('sessions.send')
  }
)

it('meldet wiederholte Schreibfehler einmal mit Code und ohne fremde Inhalte', async () => {
  const { id, open, log } = await setup()
  const journal = open()
  const spy = vi.spyOn(privateFiles, 'writePrivateFile').mockResolvedValue({ reason: 'write-failed', code: 'ENOSPC' })
  onTestFinished(() => {
    spy.mockRestore()
  })
  journal.seen(id)
  journal.seen(id)
  journal.record(id, 'sessions.send', undefined, 'ok')
  await journal.save?.()
  expect(await journal.read(id)).toEqual({ seen: 10, acted: 10, unavailable: true, actions: expect.any(Array) })
  expect(log.warn).toHaveBeenCalledExactlyOnceWith('device-journal.unavailable', { code: 'ENOSPC' })
})

it('meldet das gescheiterte Anhängen auch ohne Systemcode im Fenster', async () => {
  const { id, open, log } = await setup()
  const journal = open(1)
  journal.record(id, 'sessions.send', undefined, 'ok')
  journal.record(id, 'sessions.send', undefined, 'ok')
  expect(await journal.read(id)).toEqual({ unavailable: true })
  expect(log.warn).toHaveBeenCalledExactlyOnceWith('device-journal.unavailable', { code: 'unknown' })
})

it('übernimmt weder fremde Fehlermeldungen noch Pfade aus einem Fehlercode', async () => {
  const { id, open, log } = await setup()
  const journal = open()
  const error = Object.assign(new Error('Text des Auftrags'), { code: 'ENOSPC /home/user' })
  const spy = vi.spyOn(privateFiles, 'writePrivateFile').mockRejectedValueOnce(error)
  onTestFinished(() => {
    spy.mockRestore()
  })
  journal.seen(id)
  expect(await journal.read(id)).toEqual({ seen: 10, unavailable: true })
  expect(log.warn).toHaveBeenCalledExactlyOnceWith('device-journal.unavailable', { code: 'unknown' })
})

it('behält die letzten zwanzig Generationen und zeigt nur die eigenen Handlungen, neueste zuerst', async () => {
  const { id, session, open, folder, clock } = await setup()
  const journal = open(220)
  const second = crypto.randomUUID()
  journal.record(second, 'sessions.send', session, 'ok')
  for (let n = 1; n <= 22; n++) {
    clock(100 + n)
    journal.record(id, 'sessions.send', session, 'ok')
  }
  await journal.save?.()
  const files = await readdir(folder)
  expect(files).toHaveLength(20)
  expect(files).not.toContain('device-actions-0001.jsonl')
  expect(files).toContain('device-actions-0023.jsonl')
  const actions = Array.from({ length: 20 }, (_, i) => ({
    at: 122 - i,
    session,
    operation: 'sessions.send',
    result: 'ok'
  }))
  expect(await journal.read(id)).toEqual({ acted: 122, actions })
  expect(await open(220).read(id)).toEqual({ acted: 122, actions })
  expect(await journal.read(second)).toEqual({})
})

it('zeigt eine noch nicht abgeschlossene Ablehnungsgruppe und Verfall vor und nach dem Schreiben', async () => {
  const { id, open, session, clock } = await setup()
  const journal = open()
  journal.record(id, 'sessions.send', session, 'expired')
  clock(20)
  journal.record(id, 'remote.input', session, 'no-access')
  journal.record(id, 'remote.input', session, 'no-access')
  const actions = [
    { at: 20, operation: 'remote.input', session, result: 'no-access', count: 2 },
    { at: 10, operation: 'sessions.send', session, result: 'expired' }
  ]
  expect(await journal.read(id)).toEqual({ actions })
  await journal.save?.()
  expect(await journal.read(id)).toEqual({ actions })
  expect(await open().read(id)).toEqual({ actions })
})

it('zeigt den Schreibausfall auch bei gleichzeitigem Lesefehler', async () => {
  const { folder, id, open } = await setup()
  await rm(folder, { recursive: true })
  await writeFile(folder, '')
  const journal = open()
  journal.record(id, 'sessions.send', undefined, 'ok')
  expect(await journal.read(id)).toEqual({ unavailable: true })
  await rm(folder)
  await mkdir(folder)
  expect(await journal.read(id)).toEqual({})
  expect(await readdir(folder)).toEqual([])
})

it('lässt Mehrfachlinks und abweichend geschriebene Nummern auch beim Anhängen unangetastet', async () => {
  const { folder, id, open, path, text } = await setup()
  const journal = open()
  journal.record(id, 'sessions.send', undefined, 'ok')
  await journal.save?.()
  const first = await text()
  await link(path(), join(folder, 'anderer-Name'))
  const wrong = join(folder, 'device-actions-00003.jsonl')
  await writeFile(wrong, first)
  journal.record(id, 'sessions.answer', undefined, 'ok')
  await journal.save?.()
  expect(await text()).toBe(first)
  expect(await readFile(wrong, 'utf8')).toBe(first)
  expect(await text(2)).toContain('sessions.answer')
})

it('holt nach einem Schreibausfall nur die tatsächliche Sichtung ohne neue Handlung nach', async () => {
  const { id, open } = await setup()
  const journal = open()
  const spy = vi.spyOn(privateFiles, 'writePrivateFile').mockResolvedValue({ reason: 'write-failed', code: 'ENOSPC' })
  onTestFinished(() => {
    spy.mockRestore()
  })
  journal.seen(id)
  expect(await journal.read(id)).toEqual({ seen: 10, unavailable: true })
  expect(await journal.read(id)).toEqual({ seen: 10, unavailable: true })
  spy.mockRestore()
  expect(await journal.read(id)).toEqual({ seen: 10 })
  expect(await open().read(id)).toEqual({ seen: 10 })
})

it('erkennt einen wiederhergestellten leeren Ordner trotz einer früheren Generation', async () => {
  const { folder, id, open } = await setup()
  const journal = open()
  journal.record(id, 'sessions.send', undefined, 'ok')
  await journal.save?.()
  await rm(folder, { recursive: true })
  await writeFile(folder, '')
  journal.record(id, 'sessions.send', undefined, 'ok')
  expect(await journal.read(id)).toMatchObject({ unavailable: true })
  await rm(folder)
  await mkdir(folder)
  expect(await journal.read(id)).toEqual({})
})
