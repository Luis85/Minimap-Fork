/** Vorschaufeld und nachgebildeter Revisionsspeicher für Tests zum Verwerfen einer Markdown-Sicherung. */
import { useMarkdownDraft } from '@src/renderer/src/composables/use-markdown-draft'
import { usePreviewFeed } from '@src/renderer/src/composables/use-preview-feed'
import { useEditingStore } from '@src/renderer/src/stores/editing'
import { useViewOpenStore } from '@src/renderer/src/stores/view-open'
import { useViewTabsStore } from '@src/renderer/src/stores/view-tabs'
import { contract } from '@src/shared/contract'
import type { DraftWritten, StoredDraft } from '@src/shared/markdown-draft'
import { useFakeApi } from '@tests/unit/api-module'
import { createFakeApi } from '@tests/unit/fake-api'
import { createPinia, setActivePinia } from 'pinia'
import { expect, vi } from 'vitest'
import { effectScope } from 'vue'
import { text } from './use-preview-feed.testutil'

export const path = 'Plan.md'
export const tick = () => vi.advanceTimersByTimeAsync(0)

/** Der erste Schreibauftrag kann den Zugriff auf den Speicher oder nur seine Antwort verzögern. */
export async function setup(
  waitForDelete?: Promise<void>,
  initial: StoredDraft | null = null,
  writeFirst?: (write: () => DraftWritten) => Promise<DraftWritten>
) {
  setActivePinia(createPinia())
  vi.useFakeTimers()
  const api = useFakeApi(createFakeApi())
  const edits = useEditingStore()
  const files = useViewOpenStore()
  const tabs = useViewTabsStore()
  let backup = initial
  let counter = 0
  api.answer(contract.preview.readMarkdownDraft, () => ({ draft: backup }))
  api.answer(contract.preview.writeMarkdownDraft, async ({ draft, expected }) => {
    if (!draft) await waitForDelete
    function write(): DraftWritten {
      if (expected !== (backup?.revision ?? null)) return { reason: 'changed' }
      backup = draft && { ...draft, revision: String(++counter) }
      return { revision: backup?.revision ?? null }
    }

    if (draft && writeFirst) {
      const first = writeFirst
      writeFirst = undefined
      return first(write)
    }
    return write()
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
