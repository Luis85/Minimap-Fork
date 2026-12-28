/** Lokale Sicherung, wenn eine Markdown-Datei trotz „Verwerfen“ offen bleibt (dateien/101). */
import { useMarkdownDraft } from '@src/renderer/src/composables/use-markdown-draft'
import { usePreviewFeed } from '@src/renderer/src/composables/use-preview-feed'
import { useEditingStore } from '@src/renderer/src/stores/editing'
import { useViewOpenStore } from '@src/renderer/src/stores/view-open'
import { useViewTabsStore } from '@src/renderer/src/stores/view-tabs'
import { contract } from '@src/shared/contract'
import type { DraftReference, StoredDraft } from '@src/shared/markdown-draft'
import { deferred } from '@tests/support/deferred'
import { useFakeApi } from '@tests/unit/api-module'
import { createFakeApi } from '@tests/unit/fake-api'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'
import { text } from './use-preview-feed.testutil'

const path = 'Plan.md'
const next = { text: 'ZWEI', baseText: 'EINS', baseHash: 'h2' }
const tick = () => vi.advanceTimersByTimeAsync(0)

async function setup(waitForDelete?: Promise<void>) {
  setActivePinia(createPinia())
  vi.useFakeTimers()
  const api = useFakeApi(createFakeApi())
  const edits = useEditingStore()
  const files = useViewOpenStore()
  const tabs = useViewTabsStore()
  let backup: StoredDraft | null = null
  let counter = 0
  api.answer(contract.preview.readMarkdownDraft, () => ({ draft: backup }))
  api.answer(contract.preview.writeMarkdownDraft, async ({ draft, expected }) => {
    if (!draft) await waitForDelete
    if (expected !== (backup?.revision ?? null)) return { reason: 'changed' } as const
    backup = draft && { ...draft, revision: String(++counter) }
    return { revision: backup?.revision ?? null }
  })
  await files.showFile(path)
  const pane = tabs.paneOfFile(path)!
  const send = (preview: ReturnType<typeof text>) => api.emit('preview.update', { slot: pane, path, preview })

  function mount() {
    const scope = effectScope()
    const field = scope.run(() => {
      const feed = usePreviewFeed(
        {
          path,
          pane,
          name: path,
          isMarkdown: true,
          area: () => null,
          focused: () => undefined,
          canSave: () => true,
          held: () => tabs.paneOfFile(path) !== undefined
        },
        {
          edits,
          preview: api.preview,
          slots: { claim: vi.fn(), release: () => true },
          followSave: () => vi.fn(),
          clearFailure: vi.fn()
        }
      )
      const draft = useMarkdownDraft(path, feed.session, feed.preview, feed.settled)
      feed.start()
      return { ...feed.session, draft, stop: feed.stop }
    })!
    return {
      ...field,
      detach() {
        field.stop()
        scope.stop()
      }
    }
  }

  let editor = mount()
  send(text('x', 'h1'))
  await tick()
  const showAgain = async (version = text('x', 'h1')) => {
    editor = mount()
    send(version)
    await tick()
    expect(editor.model.draft.value).toBe('ZWEI')
  }
  return { api, edits, files, tabs, pane, showAgain, current: () => editor, stored: () => backup }
}

afterEach(() => vi.useRealTimers())

async function discardWhileSaving(move: boolean) {
  const view = await setup()
  const { api, edits, files, tabs, pane, current } = view
  const writing = deferred<void>()
  api.answer(contract.preview.save, async () => {
    await writing.promise
    return { ok: true, hash: 'h2' } as const
  })
  current().input('EINS')
  const saving = current().saveNow()
  await tick()
  expect(api.preview.save).toHaveBeenCalledOnce()
  const leaving = move ? tabs.closeTab(tabs.frontTab!.id) : files.showFile('Ziel.txt')
  await tick()
  expect(edits.asking).toBeUndefined()
  current().input('ZWEI')
  if (move) {
    expect(await tabs.moveToTab(pane)).toBe(true)
    current().detach()
    await view.showAgain(text('EINS', 'h2'))
  } else {
    files.showFileBeside('Ziel.txt')
    await tick()
    expect(tabs.paneOfFile('Ziel.txt')).toBeDefined()
  }
  writing.resolve()
  await saving
  await tick()
  edits.asking!.resolve('discard')
  expect(await leaving).toBe(true)
  await tick()
  expect(tabs.paneOfFile(path)).toBe(pane)
  expect(current().model.draft.value).toBe('ZWEI')
  expect(view.stored()).toBeNull()
  expect(current().guard.canAutoSave()).toBe(false)
  return view
}

it.each([
  { name: 'Umzug in einen anderen Tab', move: true },
  { name: 'Öffnen desselben Suchziels daneben', move: false }
])('sichert nach dem $name den erneut eingegebenen Text vor dem Abbau', async ({ move }) => {
  const { current, stored } = await discardWhileSaving(move)
  current().input('EINS')
  await tick()
  current().input('ZWEI')
  await vi.advanceTimersByTimeAsync(250)
  expect(current().guard.canAutoSave()).toBe(true)
  expect(stored()).toMatchObject(next)
  current().detach()
})

it('lässt beim erneuten Einhängen die Sicherung leer, bis der Nutzer wieder tippt', async () => {
  const { current, stored, showAgain } = await discardWhileSaving(true)
  current().detach()
  await showAgain(text('EINS', 'h2'))
  await vi.advanceTimersByTimeAsync(250)
  expect(stored()).toBeNull()
  current().input('ZWEI')
  await vi.advanceTimersByTimeAsync(250)
  expect(stored()).toMatchObject(next)
  current().detach()
})

it('schützt eine gleichlautende fremde Revision auch bei zwei Eingaben im selben Takt', async () => {
  const { current, stored, api } = await discardWhileSaving(false)
  await api.preview.writeMarkdownDraft({ path, expected: null, draft: next })
  const foreign = stored()
  expect(foreign).toMatchObject(next)
  current().input('EINS')
  current().input('ZWEI')
  await vi.advanceTimersByTimeAsync(250)
  expect(current().draft.failure.value).toBe('changed')
  expect(stored()).toEqual(foreign)
  current().detach()
})

it('behält beim abgebrochenen Beenden die nur zum Verwerfen vorgemerkte Sicherung', async () => {
  const { current, stored, edits, showAgain } = await setup()
  current().input('ZWEI')
  await tick()
  const drafts: DraftReference[] = []
  const leave = edits.confirmLeave('all', { drafts })
  await tick()
  edits.asking!.resolve('discard')
  expect(await leave).toBe(true)
  const original = stored()
  expect(drafts).toEqual([{ path, revision: original!.revision }])
  current().detach()
  await showAgain()
  await vi.advanceTimersByTimeAsync(250)
  expect(stored()).toEqual(original)
  current().detach()
})

it('verwirft auch im abgehängten Feld nur die alte Eingabe', async () => {
  const { current, stored, edits, showAgain } = await setup()
  current().input('ZWEI')
  await tick()
  const original = stored()
  current().detach()
  const leave = edits.confirmLeave()
  await tick()
  edits.asking!.resolve('discard')
  expect(await leave).toBe(true)
  await showAgain()
  expect(stored()).toBeNull()
  current().input('ZWEI')
  await vi.advanceTimersByTimeAsync(250)
  expect(stored()?.text).toBe('ZWEI')
  expect(stored()?.revision).not.toBe(original!.revision)
  current().detach()
})

it('sichert den erneut getippten Text auch nach einer späten Löschbestätigung', async () => {
  const deleting = deferred<void>()
  const { current, stored, edits } = await setup(deleting.promise)
  current().input('ZWEI')
  await tick()
  const original = stored()
  const leave = edits.confirmLeave()
  await tick()
  edits.asking!.resolve('discard')
  expect(await leave).toBe(true)
  current().input('ZWEI')
  await vi.advanceTimersByTimeAsync(250)
  expect(stored()).toEqual(original)
  deleting.resolve()
  await tick()
  expect(stored()?.text).toBe('ZWEI')
  expect(stored()?.revision).not.toBe(original!.revision)
  current().detach()
})
