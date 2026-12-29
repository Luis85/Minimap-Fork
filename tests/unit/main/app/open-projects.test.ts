/** Die zuletzt offenen Projekte für `serve --remote` ohne Ordner (remote-control/369). */
import { expect, it, vi } from 'vitest'
import { rememberOpenProjects } from '@src/main/app/open-projects'
import type { RecentEnvironments } from '@src/main/ports/recents'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'

const [a, b] = [absolutePath('/a'), absolutePath('/b')]

function setup() {
  const now = { open: [] as AbsolutePath[], shown: [] as AbsolutePath[], quitting: false }
  let stored: readonly AbsolutePath[] = []
  const save = vi.fn((paths: readonly AbsolutePath[]) => void (stored = paths))
  const { changed, ...rest } = rememberOpenProjects({
    projects: { save, read: () => [...stored] },
    open: () => now.open,
    shown: () => now.shown,
    quitting: () => now.quitting
  })
  return {
    ...{ save, now, ...rest },
    to(open: AbsolutePath[], quitting = false) {
      Object.assign(now, { open, quitting })
      changed()
    }
  }
}

it('merkt sich jede Änderung einmal', () => {
  const { save, to } = setup()
  to([a])
  to([a])
  to([a, b])
  expect(save.mock.calls).toEqual([[[a]], [[a, b]]])
})

it('behält das letzte Projekt, wenn es zugeht, und den Stand beim Beenden', () => {
  const { save, to } = setup()
  to([a, b])
  to([a], true)
  to([], true)
  to([])
  expect(save.mock.calls).toEqual([[[a, b]]])
})

it('merkt sich nicht, was nur ein Client-Token öffnete, bis es ein Fenster hat', () => {
  const { save, to, guest, now } = setup()
  to([a])
  guest(a)
  guest(b)
  to([a, b])
  expect(save.mock.calls).toEqual([[[a]]])
  now.shown = [b]
  to([a, b])
  expect(save).toHaveBeenLastCalledWith([a, b])
})

it('vergisst ein Projekt, das der Nutzer aus „Zuletzt geöffnet“ nimmt', () => {
  const { save, to, forgetting } = setup()
  to([a, b])
  const forget = vi.fn<RecentEnvironments['forget']>(() => ({ value: undefined }))
  const recents = forgetting({ forget } as Partial<RecentEnvironments> as RecentEnvironments)
  recents.forget(b)
  expect(save).toHaveBeenLastCalledWith([a])
  forget.mockReturnValue({ reason: 'io' })
  recents.forget(a)
  expect(save).toHaveBeenLastCalledWith([a])
})
