import { expect, it, vi } from 'vitest'
import type { EditGuard } from '@src/renderer/src/explorer/edit-guard'
import { createParkedDrafts } from '@src/renderer/src/explorer/parked-drafts'
import type { PaneId } from '@src/shared/pane'
import { deferred } from '@tests/support/deferred'

/** Eine abgehängte Datei mit „ALT“, deren Schreiben der Test beendet. */
function parkedFile() {
  const written = deferred<boolean>()
  const origin = {
    path: 'c.md',
    name: 'c.md',
    isDirty: () => true,
    canAutoSave: () => true,
    snapshot: () => ({ draft: 'ALT', base: { text: 'c', hash: 'h1' } }),
    save: vi.fn(() => written.promise),
    autoSave: vi.fn(() => written.promise),
    discardDraft: vi.fn()
  } satisfies EditGuard
  const guards = new Map<PaneId, EditGuard>()
  const parked = createParkedDrafts(guards)
  parked.park('p1', origin, () => true)
  return { origin, parked, written, guard: guards.get('p1')! }
}

it('ein abgelöster Wächter schreibt nicht mehr (dateien/98)', async () => {
  const { origin, parked, guard } = parkedFile()
  expect(parked.take('c.md')).toMatchObject({ draft: 'ALT' })
  expect(await guard.save()).toBe(false)
  expect(await guard.autoSave()).toBe(false)
  expect(origin.save).not.toHaveBeenCalled()
  expect(origin.autoSave).not.toHaveBeenCalled()
})

it.each([true, false])('räumt nach dem Schreiben nur die eigene lokale Sicherung weg (abgelöst: %s)', async (taken) => {
  const { origin, parked, guard, written } = parkedFile()
  const saving = guard.save()
  if (taken) parked.take('c.md')
  written.resolve(true)
  expect(await saving).toBe(true)
  expect(origin.discardDraft).toHaveBeenCalledTimes(taken ? 0 : 1)
})
