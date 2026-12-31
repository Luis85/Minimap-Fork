/** Startbeleg und Folgeauftrag nach dem Wiederöffnen einer alten Runde mit 51 Verweisen (native-agent-sessions/127). */
import { expect, it, onTestFinished, vi } from 'vitest'
import { routeNative } from '@src/main/ipc/routes/native'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { commandDigest } from '@src/main/sessions/native-command-receipts'
import { entryPath } from '@src/shared/brands'
import { native } from '@src/shared/contract/native'
import { BASE_ATTACHMENT } from '@src/shared/work-contexts/base-context'
import { fakePage } from '@tests/fakes/connection'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { nativeAppData, testSessions } from '@tests/fakes/native-app-data'
import { fakeNativeFolders } from '@tests/fakes/native-folders'
import { memoryHistory } from '@tests/fakes/native-history'
import { routeHarness } from '@tests/support/route-harness'
import { entriesOf } from '../../adapters/app-data/native-history.testutil'
import { setup } from './native-context-world'

const attachment = { name: 'Fristen.txt', text: 'Bis Montag' }
const files = Array.from({ length: 48 }, (_, index) => ({
  kind: 'file' as const,
  entry: entryPath(`notiz-${index}.md`)
}))

async function savedChat() {
  const { call, a, draft, contexts, data: original } = await setup()
  const { sessionId, commandId } = draft
  const selected = {
    ...draft,
    attachments: [attachment],
    references: [
      { kind: 'attachment' as const, name: attachment.name },
      { kind: 'quote' as const, text: 'Welche Frist?' }
    ]
  }
  expect(await call(native.start, selected, a)).toMatchObject({
    value: { snapshot: { lastRun: { result: { kind: 'completed' } } } }
  })
  const [entry] = entriesOf(original)
  expect(await call(native.close, sessionId, a)).toEqual({ value: true })

  // Die heutige Route darf diese Runde nicht mehr senden. Nur im Abbild des abgeschlossenen
  // Auftrags ergänzen wir die damaligen Dateien und binden den Beleg an die ursprüngliche Eingabe.
  const input = { ...selected, references: [...files, ...selected.references] }
  const turn = entry?.conversation.history[0]
  const receipt = entry?.commandReceipts?.[0]
  if (!entry || !turn?.references || !receipt) throw Error('Gesicherte Runde mit Startbeleg fehlt')
  expect(receipt).toMatchObject({ commandId, submittedAt: turn.submittedAt, digest: commandDigest(selected) })
  expect(turn.submittedAt).toEqual(expect.any(Number))
  turn.references = [...files, ...turn.references]
  receipt.digest = commandDigest(input)
  expect(turn.references).toEqual([...input.references, { kind: 'attachment', name: BASE_ATTACHMENT }])
  expect(turn.references).toHaveLength(51)
  const data = nativeAppData()
  expect(memoryHistory(data).save(entry)).toEqual({ value: true })
  const visible = { ...turn, references: input.references, earlierAttachments: [BASE_ATTACHMENT] }
  return { data, input, contexts, entry, visible }
}

function reopen({ data, entry, contexts }: Awaited<ReturnType<typeof savedChat>>) {
  const provider = fakeNativeProvider('complete', 'fake', (_, finish) => finish('Montag'))
  const start = vi.spyOn(provider, 'start')
  const resume = vi.spyOn(provider, 'resume')
  const sessions = testSessions(data, provider, fakeNativeFolders())
  const scopes = createConnectionScopes(vi.fn())
  const registry = { environmentOf: () => ({ name: 'Projekt', path: entry.environment }) }
  const { call } = routeHarness((router) => {
    const routes = routeNative(
      router,
      sessions,
      registry,
      scopes.scopeOf,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      contexts.gate,
      contexts.sourceGate
    )
    onTestFinished(() => {
      routes.dispose()
      scopes.dispose()
      sessions.dispose()
    })
  })
  return { start, resume, call, page: fakePage(2) }
}

it('bestätigt die alte Runde mit 51 Verweisen nur bei unverändertem Anhang ohne neuen Anbieteraufruf', async () => {
  const chat = await savedChat()
  const { input, visible, entry } = chat
  const { start, resume, call, page } = reopen(chat)
  const changed = { ...input, attachments: [{ ...attachment, text: 'Bis Freitag' }] }
  expect(await call(native.start, changed, page)).toStrictEqual({ reason: 'wrong-request' })
  expect(await call(native.start, input, page)).toEqual({
    value: { snapshot: entry.conversation.snapshot, history: [visible] }
  })
  expect(resume).not.toHaveBeenCalled()
  expect(start).not.toHaveBeenCalled()
})

it('sendet einen Folgeauftrag einmal und erhält beim Wiederöffnen alle 51 Verweise und den alten Startbeleg', async () => {
  const chat = await savedChat()
  const { sessionId, options } = chat.input
  const { start, call, page } = reopen(chat)
  const next = { sessionId, options, commandId: 'zwei', prompt: 'Wann endet die Frist?', references: [] }
  const accepted = structuredClone(await call(native.start, next, page))
  const events = [{ kind: 'started' }, { kind: 'text-delta', text: 'Montag' }, { kind: 'completed' }]
  const followUp = { commandId: next.commandId, prompt: next.prompt, events }
  expect(accepted).toMatchObject({ value: { history: [chat.visible, followUp] } })
  expect(await call(native.start, next, page)).toEqual(accepted)
  expect(start).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ sessionId, prompt: next.prompt, references: [] })
  )

  const [restored] = entriesOf(chat.data)
  expect(restored?.conversation.history).toMatchObject([...chat.entry.conversation.history, followUp])
  expect(restored?.commandReceipts).toEqual(chat.entry.commandReceipts)
})
