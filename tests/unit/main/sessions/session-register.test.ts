/** Session-Register auf der Profilnaht, ohne Backend und ohne Fenster. */
import { describe, expect, it, vi } from 'vitest'
import { createSessionRegister } from '@src/main/sessions'
import { createSessionOwnership } from '@src/main/providers'
import { storedFile } from '@src/main/adapters/app-data/call-files'
import { APP_FILES } from '@src/main/ports/app-data'
import { absolutePath } from '@src/shared/brands'
import { readSessionRecords } from '@src/shared/sessions/session-record'
import { memoryAppData } from '@tests/fakes/app-data'
import { sid } from '@tests/fakes/session-id'

const place = { environment: absolutePath('/projekt'), cwd: absolutePath('/projekt') }
const input = { place, provider: 'claude', kind: 'native', holder: 'core' } as const
function setup() {
  const { appData } = memoryAppData()
  const file = storedFile(appData, APP_FILES.sessionRegister)
  const open = () => createSessionRegister(file, { error: vi.fn() })
  return { open, file, update: vi.spyOn(file, 'update'), book: open() }
}
describe('Register im Kern', () => {
  it('behält die Kennung bei clear und Fortsetzen, ungültige Zeilen fallen einzeln weg', async () => {
    const { book, open } = setup()
    const { id } = book.start(input)
    expect(book.moved(id, sid('neu'))).toBe(true)
    expect(book.moved(sid('neu'), sid('noch-neuer'))).toBe(true)
    await Promise.resolve()
    const row = open().get(sid('noch-neuer'))
    expect(row).toMatchObject({ id, backend: { handles: [id, 'neu', 'noch-neuer'] }, lifecycle: 'unreconciled' })
    expect(readSessionRecords([{}, row, { ...row, activity: 'ended' }, { ...row, place: { cwd: 'relativ' } }])).toEqual(
      [row]
    )
  })
  it('schreibt bei Start und Ende später und bei 100 Aktivitätswechseln gar nicht', async () => {
    const { book, update } = setup()
    const { id } = book.start(input)
    expect(update).not.toHaveBeenCalled()
    await Promise.resolve()
    expect(update).toHaveBeenCalledOnce()
    for (let i = 0; i < 100; i++) book.activity(id, i % 2 ? 'free' : 'running')
    await Promise.resolve()
    expect(update).toHaveBeenCalledOnce()
    book.finish(id, 'closed')
    await Promise.resolve()
    expect(update).toHaveBeenCalledTimes(2)
  })
  it('überschreibt keine neuere Fassung, auch bei einem Wechsel nach dem Lesen', async () => {
    const { book, file, open } = setup()
    file.update(() => ({ format: 2, records: ['neuer'] }))
    book.start(input)
    const next = open()
    expect(next.writable).toBe(false)
    next.start(input)
    await Promise.resolve()
    expect(file.read()).toEqual({ ok: true, value: { format: 2, records: ['neuer'] } })
  })
  it('vergibt einen neuen Zaun und liefert demselben Besitzer die Vormerkungen in Reihenfolge', async () => {
    const { book } = setup()
    const { id } = book.start(input)
    const ownership = createSessionOwnership(book, (a, b) => a.split(':')[0] === b.split(':')[0])
    const first = ownership.reserve(id, undefined, 'owner:1')!
    expect(ownership.request(id, 'agent')).toEqual({ reason: 'session-busy' })
    const waiting = ownership.request(id, 'owner:2')
    const last = ownership.request(id, 'owner:3')
    first.release(true)
    const second = await waiting.waiting!
    expect(ownership.accepts(id, first.fence)).toBe(false)
    first.release(true)
    expect(second.current()).toBe(true)
    second.release(true)
    const third = await last.waiting!
    expect(third.fence).toBe(3)
    third.release(true)
    expect(book.get(id)).toMatchObject({ writer: null, fence: 3 })
  })
  it('blockiert den Schreiber nach unbestätigtem Prozessende auch nach Neustart', async () => {
    const { book, open } = setup()
    const { id } = book.start(input)
    createSessionOwnership(book).reserve(id)!.release(false)
    await Promise.resolve()
    const next = open()
    expect(next.get(id)).toMatchObject({ lifecycle: 'unclear', reason: 'connection-lost' })
    expect(createSessionOwnership(next).reserve(id)).toBeUndefined()
  })

  it('ignoriert verspätete Meldungen der alten Kennung nach /clear', () => {
    const { book } = setup()
    const old = sid('old')
    book.background(old, place.environment, place.cwd)
    book.moved(old, sid('next'))
    book.project(place.environment, { id: old, cwd: place.cwd, status: 'ended', archived: false, lastActivity: 1 })
    expect(book.get(old)).toMatchObject({ lifecycle: 'live', activity: 'running' })
  })
  it('übernimmt Start und Ende nur von der aktuellen PTY', () => {
    const { book } = setup()
    const handle = sid('direct')
    const entry = { ...place, handle, provider: 'gemini', kind: 'terminal', owner: 'window' } as const
    const old = book.terminal({ ...entry, terminalId: 'old' })
    const next = book.terminal({ ...entry, terminalId: 'next' })
    next.end('unknown')
    old.live()
    old.end('ended')
    expect(book.get(handle)).toMatchObject({ lifecycle: 'unclear', activity: 'unknown', observers: [] })
  })
})
