import { expect, it, vi } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { harnessDetails } from '@src/shared/contract/harness-details'
import { APP_FILES } from '@src/main/ports/app-data'
import { storedFile } from '@src/main/adapters/app-data/call-files'
import { harnessDetailsMain } from '@src/main/ipc/plugins/harness-details'
import { createSessionEvents } from '@src/main/sessions/session-events'
import { createSessionRegister } from '@src/main/sessions/session-register'
import { memoryAppData } from '@tests/fakes/app-data'
import { fakePage } from '@tests/fakes/connection'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { nativeAppData, testSessions } from '@tests/fakes/native-app-data'
import { fakeNativeFolders } from '@tests/fakes/native-folders'
import { routeHarness } from '@tests/support/route-harness'

const root = absolutePath('/projekt')

function setup(data: ReturnType<typeof nativeAppData>) {
  const sessionRegister = createSessionRegister(
    storedFile(memoryAppData().appData, APP_FILES.sessionRegister),
    { error: vi.fn() },
    Date.now,
    undefined,
    () => ({ patterns: ['privat', 'Hallo'], limits: {} })
  )
  const provider = fakeNativeProvider('complete', 'claude')
  const nativeSessions = testSessions(data, provider, fakeNativeFolders(), undefined, undefined, undefined, [], {
    sessionRegister,
    sessions: createSessionEvents({ sessionRegister, environments: () => [], sink: undefined })
  })
  const core = {
    settings: { get: (name: string) => (name === 'alwaysSaveLogs' ? false : { global: [], projects: [] }) },
    registry: { environmentOf: () => ({ path: root }) },
    nativeSessions
  }
  const route = routeHarness((router) => harnessDetailsMain.routes(router, { core, own: () => {} } as never))
  const page = fakePage(1)
  const search = (text: string) =>
    route.call(
      harnessDetails.search,
      { text, path: '', session: '', source: 'all', from: null, until: null, offset: 0 },
      page
    )
  return { nativeSessions, search, read: () => route.call(harnessDetails.turns, {}, page) }
}

it.each([false, true])('schützt Ein- und Ausgabe in Protokoll und Suche, Neustart: %s', async (restart) => {
  const data = nativeAppData()
  const live = setup(data)
  const opened = await live.nativeSessions.open(root)
  if ('reason' in opened) throw Error(opened.reason)
  const { sessionId } = opened.value.snapshot
  const chat = live.nativeSessions.find(root, sessionId)
  if ('reason' in chat) throw Error(chat.reason)
  const prompt = 'Bitte privat prüfen'
  const options = { profile: 'read-only' as const, effort: null, model: 'm' }
  expect(await chat.value.start({ commandId: 'one', sessionId, prompt, references: [], options })).toHaveProperty(
    'value'
  )
  if (restart) live.nativeSessions.dispose()
  const logs = restart ? setup(data) : live
  try {
    const snapshot = await logs.read()
    expect(snapshot?.detail?.prompt).toContain('Bitte')
    expect(snapshot?.detail?.output).toBeTruthy()
    expect.soft(JSON.stringify(snapshot)).not.toMatch(/privat|Hallo/)
    expect(await logs.search('Bitte')).toMatchObject({ total: 1 })
    for (const word of ['privat', 'Hallo']) expect.soft(await logs.search(word)).toEqual({ hits: [], total: 0 })
    if (!restart) {
      const turn = chat.value.entry.conversation.history[0]!
      expect(turn.prompt).toBe(prompt)
      expect(turn.events).toContainEqual(expect.objectContaining({ kind: 'text-delta', text: 'Hallo' }))
    }
  } finally {
    logs.nativeSessions.dispose()
  }
})
