/** Der vollständige Chat-Auftrag zählt jeden Verweis, auch wenn zugleich der neunte Anhang hinzukommt. */
import { describe, expect, it, vi } from 'vitest'
import { entryPath } from '@src/shared/brands'
import { native, type NativeDraft } from '@src/shared/contract/native'
import { BASE_ATTACHMENT } from '@src/shared/work-contexts/base-context'
import { CONTINUATION_ATTACHMENT } from '@src/shared/work-contexts/continuations'
import { sourceAttachment } from '@src/shared/work-contexts/sources'
import { prepareAttachment, setup } from './native-context-world'

type App = Awaited<ReturnType<typeof setup>>

function selection(files: number, external: number) {
  const attachments = Array.from({ length: external }, (_, i) => ({ name: `Anhang-${i}.txt`, text: `Notiz ${i}` }))
  const references = [
    ...Array.from({ length: files }, (_, i) => ({ kind: 'file' as const, entry: entryPath(`Notiz-${i}.md`) })),
    ...attachments.map(({ name }) => ({ kind: 'attachment' as const, name })),
    { kind: 'quote' as const, text: 'Hallo' }
  ]
  return { references, attachments }
}

async function readSelection({ store, projectId, draft }: App) {
  const sources = await store.sources(projectId, draft.sessionId)
  if ('reason' in sources) throw new Error(sources.reason)
  return {
    links: await store.sessionLinks(projectId),
    continuations: await store.continuations(projectId),
    // Beim Vormerken ändert sich der Zeitstempel der Quelle, die bestätigte Auswahl bleibt dieselbe.
    sources: sources.value.sources.map(({ contextId, prepared, grant }) => ({ contextId, prepared, grant })),
    uses: sources.value.uses
  }
}

async function expectRefusal(app: App, input: NativeDraft, expected: { reason: 'invalid'; referenceCount?: number }) {
  const { call, a, provider, store } = app
  const start = vi.spyOn(provider, 'start')
  const before = structuredClone(await readSelection(app))
  expect.soft(await call(native.start, input, a)).toStrictEqual(expected)
  expect(await call(native.snapshot, input.sessionId, a)).toMatchObject({ value: { history: [] } })
  expect(start).not.toHaveBeenCalled()
  expect(await store.commandUses(input.sessionId, input.commandId)).toStrictEqual({ value: [] })
  expect(await readSelection(app)).toStrictEqual(before)
  return start
}

async function sendAgain({ call, a, store }: App, input: NativeDraft, names: string[]) {
  const references = [...input.references, ...names.map((name) => ({ kind: 'attachment', name }))]
  const { commandId, sessionId, prompt } = input
  const accepted = structuredClone(await call(native.start, input, a))
  expect(accepted).toMatchObject({ value: { history: [{ commandId, prompt, references }] } })
  const before = structuredClone(await store.commandUses(sessionId, commandId))
  expect(before).toMatchObject({ value: names.map(() => ({ outcome: 'sent' })) })
  expect(await call(native.start, input, a)).toStrictEqual(accepted)
  expect(await store.commandUses(sessionId, commandId)).toStrictEqual(before)
  return references
}

describe.each(['Grundkontext', 'Quelle', 'Übergabe'] as const)('Automatischer Anhang aus %s', (kind) => {
  it.each([
    { files: 41, external: 8, total: 51, expected: { reason: 'invalid', referenceCount: 51 } },
    { files: 40, external: 8, total: 50, expected: { reason: 'invalid' } },
    { files: 49, external: 0, total: 51, expected: { reason: 'invalid', referenceCount: 51 } }
  ] as const)(
    'lehnt $total Verweise mit $external externen Anhängen ab und erhält die Auswahl',
    async ({ files, external, expected }) => {
      const app = await setup()
      const { workContext, ...plain } = app.draft
      const extra = kind === 'Grundkontext' ? undefined : await prepareAttachment(app, kind)
      const draft = extra ? plain : app.draft
      const start = await expectRefusal(app, { ...draft, ...selection(files, external) }, expected)

      // Der Nutzer entfernt die Dateiverweise und bei Bedarf einen externen Anhang. Das Zitat bleibt.
      const next = { ...draft, commandId: 'two', ...selection(0, Math.min(7, external)) }
      const name = extra ? (kind === 'Quelle' ? sourceAttachment(extra.id) : CONTINUATION_ATTACHMENT) : BASE_ATTACHMENT
      const references = await sendAgain(app, next, [name])
      expect(start).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ references }))
      if (extra) await extra.expectSent(next.commandId)
      else {
        expect(await app.store.sessionLinks(app.projectId)).toMatchObject({
          value: { uses: [{ contextId: workContext.id, commandId: next.commandId, outcome: 'sent' }] }
        })
      }
    }
  )
})

it('zählt neun verschiedene Quellen zu 50 Verweisen und gibt alle neun wieder frei', async () => {
  const app = await setup()
  const { workContext: _base, ...plain } = app.draft
  const ids: string[] = []
  for (let i = 0; i < 9; i++) ids.push((await prepareAttachment(app, 'Quelle')).id)
  const start = await expectRefusal(app, { ...plain, ...selection(49, 0) }, { reason: 'invalid', referenceCount: 59 })

  expect(await app.store.unlinkSource(app.projectId, plain.sessionId, ids[8]!)).toStrictEqual({ value: true })
  const next = { ...plain, commandId: 'two', ...selection(0, 0) }
  const references = await sendAgain(app, next, ids.slice(0, 8).map(sourceAttachment))
  expect(start).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ references }))
})

it.each([
  { files: 40, handover: false, count: 51 },
  { files: 41, handover: false, count: 52 },
  { files: 39, handover: true, count: 51 }
])(
  'zählt auch nach Überschreiten der Anhanggrenze alle $count Verweise mit Grundkontext und Quelle (Übergabe $handover)',
  async ({ files, handover, count }) => {
    const app = await setup()
    if (handover) await prepareAttachment(app, 'Übergabe')
    await prepareAttachment(app, 'Quelle')
    await expectRefusal(app, { ...app.draft, ...selection(files, 8) }, { reason: 'invalid', referenceCount: count })
  }
)
