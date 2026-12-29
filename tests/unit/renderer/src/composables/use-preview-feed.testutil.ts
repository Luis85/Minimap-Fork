import { vi } from 'vitest'
import { usePreviewFeed, type PreviewFeedServices } from '@src/renderer/src/composables/use-preview-feed'
import type { EditGuard } from '@src/renderer/src/explorer/edit-guard'
import { whenever } from '@src/renderer/src/composables/use-whenever'
import { createParkedDrafts } from '@src/renderer/src/explorer/parked-drafts'
import type { FilePreview } from '@src/shared/explorer'
import type { PaneId } from '@src/shared/pane'

export const pane = 'main' as PaneId
export const text = (value: string, hash = value): FilePreview => ({
  kind: 'text',
  text: value,
  truncated: false,
  hash
})

export function fakeEdits(fresh = new Set<string>()) {
  const guards = new Map<PaneId, EditGuard>()
  const parked = createParkedDrafts(guards, whenever)
  return {
    guards,
    savePreview: vi.fn(async () => ({ ok: true, hash: 'neu' })),
    askOverwrite: vi.fn(async () => false),
    autoSave: false,
    register: vi.fn((at: PaneId, guard: EditGuard) => void guards.set(at, guard)),
    unregister: vi.fn((at: PaneId, guard: EditGuard) => void (guards.get(at) === guard && guards.delete(at))),
    park: vi.fn(parked.park),
    takeParked: vi.fn(parked.take),
    adoptParked: vi.fn(parked.adopt),
    isNewFile: (path: string) => fresh.has(path),
    forgetNewFile: vi.fn((path: string) => fresh.delete(path))
  }
}

export function setup(
  options: {
    markdown?: boolean
    canSave?: boolean
    held?: () => boolean
    edits?: ReturnType<typeof fakeEdits>
    fresh?: Set<string>
  } = {}
) {
  let listener: ((update: { slot: string; path: string; preview: FilePreview }) => void) | undefined
  let save: (() => void) | undefined
  const services = {
    edits: options.edits ?? fakeEdits(options.fresh),
    slots: { claim: vi.fn(), release: vi.fn(() => true) },
    preview: {
      show: vi.fn(),
      onUpdate: vi.fn((next: typeof listener) => {
        listener = next
        return () => (listener = undefined)
      })
    },
    followSave: vi.fn((next: () => void) => {
      save = next
      return () => (save = undefined)
    }),
    clearFailure: vi.fn()
  }
  const feed = usePreviewFeed(
    {
      path: 'Plan.md',
      pane,
      name: 'Plan',
      isMarkdown: options.markdown ?? true,
      area: () => undefined,
      focused: () => undefined,
      canSave: () => options.canSave ?? true,
      held: options.held ?? (() => false)
    },
    services as unknown as PreviewFeedServices
  )
  const send = (update: { slot: string; path: string; preview: FilePreview }) => listener?.(update)
  return { feed, services, send, save: () => save?.(), listening: () => !!listener }
}
