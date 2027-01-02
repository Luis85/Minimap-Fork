/** Eine Startbestätigung gilt auch nach dem Neustart nur für den Auftrag mit denselben Anhängen und Verweisen. */
import { expect, it, vi } from 'vitest'
import { routeNative } from '@src/main/ipc/routes/native'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { APP_FILES } from '@src/main/ports/app-data'
import { absolutePath } from '@src/shared/brands'
import { native } from '@src/shared/contract/native'
import { memoryFiles } from '@tests/fakes/memory-files'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { nativeAppData, testSessions } from '@tests/fakes/native-app-data'
import { fakeNativeFolders } from '@tests/fakes/native-folders'
import { savedChats } from '@tests/fakes/native-history'
import { routeHarness } from '@tests/support/route-harness'
import { page } from './native-harness'

async function app(data: ReturnType<typeof nativeAppData>) {
  const provider = fakeNativeProvider('complete')
  const capabilities = await provider.capabilities()
  if ('reason' in capabilities) throw Error(capabilities.reason)
  const { value } = capabilities
  vi.spyOn(provider, 'capabilities').mockResolvedValue({
    value: { ...value, features: { ...value.features, attachments: 'confirmed', references: 'confirmed' } }
  })
  const files = memoryFiles({ 'a.md': 'Inhalt', 'b.md': 'Inhalt' })
  const sessions = testSessions(data, provider, fakeNativeFolders(), files)
  const registry = { environmentOf: () => ({ name: 'Projekt', path: absolutePath('/root') }) }
  const scopes = createConnectionScopes(vi.fn())
  const { call } = routeHarness((router) => routeNative(router, sessions, registry, scopes.scopeOf))
  return { call, sessions, start: vi.spyOn(provider, 'start'), resume: vi.spyOn(provider, 'resume') }
}

function attachment(text: string, name = 'notiz.txt') {
  return { references: [{ kind: 'attachment' as const, name }], attachments: [{ name, text }] }
}

const original = attachment('Anhangfassung A')
const plain = { references: [] }
const quote = (text: string) => ({ references: [{ kind: 'quote' as const, text }] })
const file = (entry: string) => ({ references: [{ kind: 'file' as const, entry }] })

it.each([
  { change: 'neuem Text im gleichnamigen Anhang', before: original, after: attachment('Anhangfassung B') },
  { change: 'neuem Namen für denselben Anhang', before: original, after: attachment('Anhangfassung A', 'hinweis.txt') },
  { change: 'entferntem Anhang', before: original, after: plain },
  { change: 'neu angehängter Datei', before: plain, after: original },
  { change: 'geändertem Zitat', before: quote('Zitat A'), after: quote('Zitat B') },
  { change: 'anderer Datei gleichen Inhalts', before: file('a.md'), after: file('b.md') }
])('verweigert die alte Bestätigung bei $change auch nach dem Neustart', async ({ before, after }) => {
  const data = nativeAppData()
  const first = await app(data)
  const a = page(1)
  const opened = await first.call(native.open, 'fake', a)
  if ('reason' in opened) throw Error(opened.reason)
  const { sessionId } = opened.value.snapshot
  const options = { model: 'm', effort: null, profile: 'read-only' as const }
  const request = { sessionId, commandId: 'one', prompt: 'Prüfen', options }
  const input = { ...request, ...before }
  const changed = { ...request, ...after }
  const accepted = await first.call(native.start, input, a)
  expect(accepted).toMatchObject({ value: { snapshot: { lastRun: { result: { kind: 'completed' } } } } })
  expect.soft(await first.call(native.start, changed, a)).toStrictEqual({ reason: 'wrong-request' })
  expect(await first.call(native.start, input, a)).toEqual(accepted)
  expect(first.start).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ references: before.references }))
  if ('attachments' in before) {
    expect(first.start.mock.calls[0]?.[0].contents).toEqual([{ index: 0, text: before.attachments[0]!.text }])
  }
  first.sessions.dispose()

  const next = await app(data)
  const b = page(2)
  expect.soft(await next.call(native.start, changed, b)).toStrictEqual({ reason: 'wrong-request' })
  expect(await next.call(native.start, input, b)).toEqual(accepted)
  expect(next.start).not.toHaveBeenCalled()
  expect(next.resume).not.toHaveBeenCalled()
  const snapshot = await next.call(native.snapshot, sessionId, b)
  expect(snapshot).toMatchObject({
    value: { history: [{ commandId: request.commandId, references: before.references }] }
  })
  expect(JSON.stringify(snapshot)).not.toContain('Anhangfassung')
  const saved = savedChats(data)
  expect(saved).toContain(request.prompt)
  expect(saved).not.toContain('Anhangfassung')
  expect(JSON.stringify(data.read(APP_FILES.nativeSessions))).not.toContain('Anhangfassung')
  next.sessions.dispose()
})
