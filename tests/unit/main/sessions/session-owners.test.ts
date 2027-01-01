/** ADR 0059: App und Autopilot teilen das Profil. Nur der Tod des zuständigen Prozesses beendet dessen Turn. */
import { expect, it, vi } from 'vitest'
import { startTick, turnProcess } from '@src/main/adapters/turn-process'
import { jsonProfile } from '@src/main/adapters/app-data/profile'
import { storedFile } from '@src/main/adapters/app-data/call-files'
import { APP_FILES } from '@src/main/ports/app-data'
import { createSessionRegister } from '@src/main/sessions'
import { absolutePath } from '@src/shared/brands'
import { memoryAppData } from '@tests/fakes/app-data'

it('hält weder den Kern noch einen unbelegten früheren Prozess an', async () => {
  const host = turnProcess()
  expect(await host.stopTerminal?.(host.pid, 'alt', false)).toBe(false)
  expect(await host.stopTerminal?.(1, 'alt', false)).toBe(false)
  expect(await host.stopTerminal?.(host.pid, 'alt', true)).toBe(false)
})
const root = absolutePath('/projekt')
const app = 101
const autopilot = 202
const live = { lifecycle: 'live', activity: 'running' } as const
const lost = { lifecycle: 'ended', reason: 'connection-lost' }

function setup() {
  const { appData } = memoryAppData()
  const file = storedFile(appData, APP_FILES.sessionRegister)
  const dead = new Set<number>()
  const starts = new Map<number, string>()
  function open(pid: number, startedAt = 100) {
    const turnProcess = {
      pid,
      startedAt,
      startOf: (owner: number) => starts.get(owner),
      exited: (owner: number) => dead.has(owner)
    }
    const shared = { ...file, turnProcess }
    return createSessionRegister(shared, { error: vi.fn() }, () => 1_000)
  }
  return { open, dead, starts, file }
}

function start(book: ReturnType<typeof createSessionRegister>) {
  const { id } = book.start({
    kind: 'native',
    holder: 'core',
    place: { environment: root, cwd: root },
    provider: 'codex',
    origin: { automatic: true, singleTurn: 'autopilot' }
  })
  book.change(id, live)
  return id
}

it('lässt den Einzelturn des laufenden Autopiloten beim Öffnen der App unberührt', async () => {
  const { open, dead } = setup()
  const owner = open(autopilot)
  const id = start(owner)
  await Promise.resolve()
  const second = open(app)
  expect(second.get(id)).toMatchObject(live)
  second.dispose()

  dead.add(autopilot)
  const next = open(app)
  expect(next.get(id)).toMatchObject(lost)
  next.dispose()
  expect(open(app).get(id)).toMatchObject(lost)
})

it('bewahrt den bestätigten Abschluss des anderen Kerns beim Schreiben aus einem älteren Stand', async () => {
  const { open, dead } = setup()
  const owner = open(autopilot)
  const id = start(owner)
  await Promise.resolve()
  const second = open(app)
  expect(second.get(id)).toMatchObject(live)

  owner.finish(id, 'exited')
  owner.dispose()
  dead.add(autopilot)
  const own = start(second)
  second.dispose()
  const next = open(303)
  expect(next.get(id)).toMatchObject({ lifecycle: 'ended', reason: 'exited' })
  expect(next.get(own)).toMatchObject(live)
})

it('behält beim Umbenennen und Aufräumen die Zuordnung zum ursprünglichen Prozess', async () => {
  const { open, dead } = setup()
  const owner = open(autopilot)
  const id = start(owner)
  await Promise.resolve()
  const second = open(app)
  second.change(id, { title: 'Neuer Titel' })
  for (let i = 0; i < 110; i++) second.finish(start(second), 'exited')
  const own = start(second)
  await Promise.resolve()

  dead.add(app)
  const next = open(303)
  expect(next.get(id)).toMatchObject({ ...live, title: 'Neuer Titel' })
  expect(next.get(own)).toMatchObject(lost)
  next.dispose()
  expect(open(404).get(id)).toMatchObject(live)
})

it.each([true, false])(
  'verliert den Abschluss beim gleichzeitigen Umbenennen nicht (Ende zuerst: %s)',
  async (first) => {
    const { open } = setup()
    const owner = open(autopilot)
    const id = start(owner)
    await Promise.resolve()
    const second = open(app)
    if (first) {
      owner.finish(id, 'exited')
      owner.shutdown()
    }
    second.change(id, { title: 'Neuer Titel' })
    if (!first) second.change(id, { title: 'Noch neuer' })
    second.shutdown()
    if (!first) {
      owner.finish(id, 'exited')
      owner.shutdown()
    }
    expect(open(303).get(id)).toMatchObject({ lifecycle: 'ended', reason: 'exited' })
  }
)

it('erkennt im Profil den noch laufenden Prozess und wertet eine fehlende Kennung nicht als Tod', () => {
  const { appData } = memoryAppData()
  const log = { error: vi.fn() }
  const open = () => createSessionRegister(jsonProfile(appData, log, 'posix').sessionRegister, log)
  const owner = open()
  const id = start(owner)
  owner.shutdown()
  expect(open().get(id)).toMatchObject(live)
  const file = storedFile(appData, APP_FILES.sessionRegister)
  file.update((data) => (data && typeof data === 'object' ? { ...data, turnOwners: {} } : undefined))
  expect(open().get(id)).toMatchObject(live)
  expect(log.error).not.toHaveBeenCalled()
})

it('unterscheidet ein zweites Register im selben Prozess von einem Neustart mit derselben PID', () => {
  const { open } = setup()
  const owner = open(app, 100)
  const id = start(owner)
  owner.shutdown()
  expect(open(app, 100).get(id)).toMatchObject(live)
  const restarted = open(app, 200)
  expect(restarted.get(id)).toMatchObject(lost)
  restarted.shutdown()
  expect(open(autopilot).get(id)).toMatchObject(lost)
})

it('erkennt die Neuvergabe einer fremden PID auch nach einem fremden Schreibvorgang', () => {
  const { open, starts } = setup()
  starts.set(autopilot, 'boot:100')
  const owner = open(autopilot)
  const id = start(owner)
  owner.shutdown()
  const other = open(app)
  expect(other.get(id)).toMatchObject(live)
  starts.set(autopilot, 'boot:200')
  other.change(id, { title: 'Neuer Titel' })
  other.shutdown()
  expect(open(303).get(id)).toMatchObject({ ...lost, title: 'Neuer Titel' })
})

it('behält eine fremde Sitzung bei fehlender Auskunft und schreibt ihre Startzeit nicht um', () => {
  const { open, starts } = setup()
  starts.set(autopilot, 'boot:100')
  const owner = open(autopilot)
  const id = start(owner)
  owner.shutdown()
  starts.delete(autopilot)
  const other = open(app)
  expect(other.get(id)).toMatchObject(live)
  start(other)
  other.shutdown()
  starts.set(autopilot, 'neu:100')
  expect(open(303).get(id)).toMatchObject(lost)
})

it('wertet eine alte PID ohne Startzeit nur für die eigene Kennung als Neustart', () => {
  const { open, file } = setup()
  const owner = open(app)
  const id = start(owner)
  owner.shutdown()
  file.update((data) =>
    data && typeof data === 'object' ? { ...data, turnOwners: { [root]: { [id]: app } } } : undefined
  )
  expect(open(autopilot).get(id)).toMatchObject(live)
  expect(open(app).get(id)).toMatchObject(lost)
})

it('liest den Starttick hinter einem mehrteiligen Prozessnamen mit Klammern', () => {
  const fields = Array.from({ length: 18 }, (_, i) => i + 4)
  expect(startTick(`42 (Name ) mit Klammer) S ${fields.join(' ')} 12345 6789`)).toBe('12345')
  expect(startTick('42 (kurz) S 1 2')).toBeUndefined()
  expect(startTick(`42 (Name) S ${fields.join(' ')} ? 6789`)).toBeUndefined()
})
