/** ADR 0059: App und Autopilot teilen das Profil. Nur der Tod des zuständigen Prozesses beendet dessen Turn. */
import { expect, it, vi } from 'vitest'
import { jsonProfile } from '@src/main/adapters/app-data/profile'
import { storedFile } from '@src/main/adapters/app-data/call-files'
import { APP_FILES } from '@src/main/ports/app-data'
import { createSessionRegister } from '@src/main/sessions'
import { absolutePath } from '@src/shared/brands'
import { memoryAppData } from '@tests/fakes/app-data'

const root = absolutePath('/projekt')
const app = 101
const autopilot = 202
const live = { lifecycle: 'live', activity: 'running' } as const
const lost = { lifecycle: 'ended', reason: 'connection-lost' }

function setup() {
  const { appData } = memoryAppData()
  const file = storedFile(appData, APP_FILES.sessionRegister)
  const dead = new Set<number>()
  function open(pid: number) {
    const turnProcess = { pid, exited: (owner: number) => dead.has(owner) }
    const shared = { ...file, turnProcess }
    return createSessionRegister(shared, { error: vi.fn() }, () => 1_000)
  }
  return { open, dead }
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
