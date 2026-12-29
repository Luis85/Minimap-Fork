/**
 * Fehlt ist nicht gelöscht (remote-control/375): Ein beschädigter Chat kostet nichts, was zu ihm gehört. Erst wer ihn
 * ausdrücklich löscht, nimmt es mit.
 */
import { afterEach, expect, it, vi } from 'vitest'
import { absolutePath, type SessionId } from '@src/shared/brands'
import { automationStore } from '@src/main/adapters/app-data/automation-store'
import { chatName, wholeName } from '@src/main/adapters/app-data/chat-text'
import { jsonHeldMessages } from '@src/main/adapters/app-data/held-messages'
import { forgetMessages } from '@src/main/device-sessions'
import { createNativeAutomations } from '@src/main/sessions/native-automations'
import { memoryAppData } from '@tests/fakes/app-data'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { fakeNativeFolders } from '@tests/fakes/native-folders'
import { memoryChatFiles, memoryHistory } from '@tests/fakes/native-history'
import { testNativeSessions } from '@tests/fakes/native-registry'

const root = absolutePath('/project')
const stops: (() => void)[] = []
afterEach(() => {
  for (const stop of stops.splice(0)) stop()
})

/** Ein Start der App über demselben Bestand. */
function started(data: ReturnType<typeof memoryAppData>['appData']) {
  const sessions = testNativeSessions(
    memoryHistory(data),
    fakeNativeProvider('complete', 'claude'),
    fakeNativeFolders(),
    undefined,
    () => true
  )
  const heldMessages = jsonHeldMessages(data)
  const store = automationStore(data)
  const jobs = createNativeAutomations({
    ...{ sessions, store, notify: vi.fn(), active: () => true },
    ready: async () => ({ value: { items: [], partial: false } })
  })
  const messages = forgetMessages(sessions, { heldMessages })
  stops.push(jobs.dispose, messages.dispose, sessions.dispose)
  const left = () => {
    const rows = store.read()
    return { messages: heldMessages.sessions(), jobs: 'value' in rows ? rows.value.length : rows.reason }
  }
  return { sessions, heldMessages, store, jobs, left }
}

/** Zwei beendete Chats; am ersten hängen eine wartende Nachricht und eine Automation. */
async function twoChats() {
  const data = memoryAppData().appData
  const app = started(data)
  const ids: SessionId[] = []
  for (const _chat of [1, 2]) {
    const opened = await app.sessions.open(root)
    if ('reason' in opened) throw Error(opened.reason)
    const { sessionId } = opened.value.snapshot
    ids.push(sessionId)
    const found = app.sessions.find(root, sessionId)
    if ('value' in found) await found.value.close()
  }
  const [first, second] = [ids[0]!, ids[1]!]
  app.heldMessages.save(first, [{ request: 'r', id: 'r', text: 'Wartet', device: undefined }])
  const config = { minutes: 15, instruction: 'Test', kind: 'tickets' } as const
  const job = { sessionId: first, id: '0051bde4-dcd3-4146-8583-cc9eae13a58a', config, revision: 1 }
  const row = {
    ...{ confirmed: true, root, cwd: root, folder: '.', providerId: 'claude', accountId: 'a' },
    job: { ...job, enabled: true, next: Date.now() + 60_000 }
  }
  expect(app.store.write(row as never, 0)).not.toHaveProperty('reason')
  expect(app.left()).toEqual({ messages: [first], jobs: 1 })
  return { data, app, first, second }
}

it.each(['beschädigt', 'verschwunden'])(
  'ist die Datei eines Chats %s, bleibt alles, was zu ihm gehört',
  async (how) => {
    const { data, first, second } = await twoChats()
    const files = memoryChatFiles(data)
    const name = wholeName(chatName(first))
    if (how === 'beschädigt') files.write(name, '{"halb')
    else files.remove(name)
    const next = started(data)
    expect(next.sessions.find(root, first)).toEqual({ reason: 'corrupt' })
    expect(next.sessions.exists(first)).toBe(true)
    expect(next.sessions.holds(first)).toBe(true)
    // Beides räumt sonst auf, sobald sich an irgendeinem Chat etwas ändert oder die Zeit kommt.
    expect(next.sessions.deleteHistory(root, second)).toEqual({ value: true })
    await next.jobs.tick()
    expect(next.left()).toEqual({ messages: [first], jobs: 1 })
  }
)

it('wer den Chat löscht, nimmt beides mit', async () => {
  const { app, first, left } = await twoChats().then((all) => ({ ...all, left: all.app.left }))
  expect(app.sessions.deleteHistory(root, first)).toEqual({ value: true })
  expect(app.sessions.exists(first)).toBe(false)
  expect(app.sessions.holds(first)).toBe(false)
  await app.jobs.tick()
  expect(left()).toEqual({ messages: [], jobs: 0 })
})

it('endet Minimap gleich nach dem Löschen, geht der Rest beim nächsten Start', async () => {
  const { data, app, first } = await twoChats()
  expect(app.sessions.deleteHistory(root, first)).toEqual({ value: true })
  // Bis dahin ist auch vom Chat selbst alles aufgeräumt.
  await new Promise((resolve) => setTimeout(resolve, 5))
  const next = started(data)
  expect(next.sessions.exists(first)).toBe(false)
  await next.jobs.tick()
  expect(next.left()).toEqual({ messages: [], jobs: 0 })
})

it('kennt einen Chat auch im Archiv und in einem anderen Projekt; Unlesbares gilt als vorhanden', async () => {
  const { app, first, data } = await twoChats()
  expect(app.sessions.archive(root, first)).toEqual({ value: true })
  // Eine Session, die Minimap nie als Chat hatte: Niemand löschte sie, aber sie liegt auch nicht hier.
  expect([app.sessions.exists('fremd'), app.sessions.holds('fremd')]).toEqual([true, false])
  expect(app.sessions.exists(first)).toBe(true)
  expect(app.sessions.find(absolutePath('/anders'), first)).toEqual({ reason: 'missing' })
  memoryChatFiles(data).write('stand.json', '{"format":2}')
  expect(started(data).sessions.exists(first)).toBe(true)
})
