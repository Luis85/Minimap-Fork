/** Die zuletzt offenen Projekte für `serve --remote` ohne Ordner (remote-control/369). */
import { expect, it, vi } from 'vitest'
import { rememberOpenProjects } from '@src/main/app/open-projects'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'

const [a, b] = [absolutePath('/a'), absolutePath('/b')]

function setup() {
  const now = { open: [] as AbsolutePath[], quitting: false }
  const save = vi.fn()
  const changed = rememberOpenProjects({ projects: { save }, open: () => now.open, quitting: () => now.quitting })
  return {
    save,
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
