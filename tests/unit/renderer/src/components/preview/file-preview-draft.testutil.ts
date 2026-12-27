/** Markdown-Vorschau mit lokaler Sicherung und Revisionsvergleich wie im Hauptprozess. */
import type { StoredDraft } from '@src/shared/markdown-draft'
import { deferred } from '@tests/support/deferred'
import { flushPromises } from '@vue/test-utils'
import { vi } from 'vitest'
import { open, sourceEditor, text } from './file-preview.testutil'

export async function openDraft(path: string, waitForWrite?: Promise<void>) {
  const first = await open(text('x'), { path })
  let stored: StoredDraft | null = null
  let revision = 0
  const currentRevision = () => stored?.revision ?? null
  first.api.preview.readMarkdownDraft.mockImplementation(async () => ({ draft: stored }))
  const removing = deferred<void>()
  let pause = false
  first.api.preview.writeMarkdownDraft.mockImplementation(async ({ draft, expected }) => {
    if (waitForWrite && draft) await waitForWrite
    if (pause && !draft) await removing.promise
    if (expected !== currentRevision()) return { reason: 'changed' }
    stored = draft && { ...draft, revision: String(++revision) }
    return { revision: currentRevision() }
  })
  await first.wrapper.get('[data-mode=source]').trigger('click')
  await vi.dynamicImportSettled()
  const editor = await sourceEditor(first.wrapper)
  const input = async (insert: string) => {
    editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert } })
    await flushPromises()
  }
  return {
    ...first,
    input,
    stored: () => stored,
    pauseRemoval: () => {
      pause = true
      return removing.resolve
    }
  }
}
