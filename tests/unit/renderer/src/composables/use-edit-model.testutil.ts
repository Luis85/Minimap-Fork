import { vi } from 'vitest'
import type { FilePreview, FileSaveResult } from '@src/shared/explorer'
import { createEditModel } from '@src/renderer/src/composables/use-edit-model'

export const text = (content: string, hash: string, truncated = false): FilePreview => ({
  kind: 'text',
  text: content,
  truncated,
  hash
})

export function setup(save?: (...args: unknown[]) => Promise<FileSaveResult>, path = 'a.txt') {
  const shown: FilePreview[] = []
  const saveFile = vi.fn(save ?? (async () => ({ ok: true as const, hash: 'neu' })))
  const confirmOverwrite = vi.fn(async () => true)
  const model = createEditModel({
    path,
    save: saveFile as never,
    confirmOverwrite,
    show: (preview) => shown.push(preview)
  })
  return { model, shown, saveFile, confirmOverwrite }
}
