/** Die Wissensquellen aus dem Fenster zählen auch bei einer Handynachricht im selben Chat (native-agent-sessions/127). */
import { expect, it, onTestFinished, vi } from 'vitest'
import { chainGates, createWorkContexts, type WorkContexts } from '@src/main/work-contexts'
import type { NativeSnapshot } from '@src/shared/sessions/native-session'
import { selected, sourceAttachment, sourceDigest } from '@src/shared/work-contexts/sources'
import { memoryMentions } from '@tests/fakes/mention-places'
import { memoryWorkContextStore } from '@tests/fakes/work-context-store'
import { root, shared, startable } from './computer'

async function confirmSource(contexts: WorkContexts, session: NativeSnapshot, index: number) {
  const made = await contexts.as({ kind: 'user' }).create(root, {
    operationId: crypto.randomUUID(),
    title: `Quelle ${index}`,
    entries: [{ id: crypto.randomUUID(), section: 'goal', text: `Notiz ${index} prüfen` }],
    provenance: { origin: 'user' },
    template: 'feature'
  })
  if ('reason' in made) throw new Error(made.reason)
  const { id } = made.value
  expect(await contexts.linkSource(root, session.sessionId, id)).toEqual({ value: true })
  const preview = await contexts.sourcePreview(root, session.sessionId, id)
  if ('reason' in preview) throw new Error(preview.reason)
  const { revision } = preview.value
  const sections = ['goal']
  const digest = sourceDigest(revision, selected(preview.value.sections, sections))
  expect(await contexts.prepareSource(root, id, session, { revision, sections, digest })).toEqual({ value: true })
  return id
}

it('lehnt zehn Einträge vom Handy mit 41 bestätigten Quellen ab und sendet nach der Korrektur genau einmal', async () => {
  const store = memoryWorkContextStore()
  const contexts = createWorkContexts(store, {
    kind: async () => undefined,
    readText: async () => undefined,
    realPath: async (path) => path,
    directoryId: async (path) => 'id:' + path
  })
  const context = chainGates([contexts.gate, contexts.sourceGate])
  const { files, places } = memoryMentions()
  files.push(...Array.from({ length: 10 }, (_, i) => `Notiz-${i}.md`))
  const { chat, open, provider, shares, sessions } = await shared({
    mode: 'complete',
    context,
    sources: { mentions: places }
  })
  onTestFinished(async () => {
    shares.dispose()
    sessions.dispose()
    await store.close()
  })
  provider.capabilities = async () => ({
    value: { ...startable, features: { ...startable.features, attachments: 'confirmed' as const } }
  })
  const first = await (await open('Begrüße mich')).start()
  if ('reason' in first) throw new Error(first.reason)
  const { snapshot } = first.value
  const { sessionId } = snapshot
  const ids: string[] = []
  for (let i = 0; i < 41; i++) ids.push(await confirmSource(contexts, snapshot, i))

  const { id } = (await chat.list())[0]!
  const before = (await chat.read(id))!
  const mentions = files.map((path) => ({ kind: 'file' as const, id: path }))
  const send = (request: string) =>
    chat.send(id, 'Prüfe die Notizen', before.sequence, undefined, { mentions }, request)
  const start = vi.spyOn(provider, 'start')
  const selection = async () => {
    const result = await contexts.sources(root, sessionId)
    if ('reason' in result) throw new Error(result.reason)
    return result.value.sources.map(({ contextId, prepared, grant }) => ({ contextId, prepared, grant }))
  }
  async function expectRefusal(expected: { reason: 'unsuited'; referenceCount?: number }) {
    const request = crypto.randomUUID()
    expect(await send(request)).toStrictEqual(expected)
    expect(start).not.toHaveBeenCalled()
    expect(await store.commandUses(sessionId, request)).toStrictEqual({ value: [] })
    const after = await chat.read(id)
    expect(after?.history).toEqual(before.history)
    expect(after?.waiting).toBeUndefined()
  }
  const chosen = await selection()
  await expectRefusal({ reason: 'unsuited', referenceCount: 51 })
  expect(await selection()).toStrictEqual(chosen)

  // Genau 50 Verweise, aber weiterhin mehr als acht Anhänge.
  expect(await contexts.unlinkSource(root, sessionId, ids[40]!)).toEqual({ value: true })
  await expectRefusal({ reason: 'unsuited' })
  expect(await selection()).toStrictEqual(chosen.slice(0, 40))

  for (const source of ids.slice(8, 40))
    expect(await contexts.unlinkSource(root, sessionId, source)).toEqual({ value: true })
  const corrected = crypto.randomUUID()
  expect(await send(corrected)).toEqual({ value: true })
  const references = [
    ...files.map((path) => ({ kind: 'minimap-item', item: 'file', project: root, id: path, title: path, path })),
    ...ids.slice(0, 8).map((source) => ({ kind: 'attachment', name: sourceAttachment(source) }))
  ]
  expect(start).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ references }))
  expect(await store.commandUses(sessionId, corrected)).toMatchObject({
    value: ids.slice(0, 8).map(() => ({ outcome: 'sent' }))
  })
})
