/** Der Wächter ohne Fenster, wie `minimap autopilot` ihm folgt (agenten-zugriff/42). */
import { expect, it, vi } from 'vitest'
import { ENV, path, settled, started, ticket, world } from './watcher-world'

it('folgt dem Ordner auch ohne Fenster und endet erst, wenn ihn niemand mehr braucht (agenten-zugriff/42)', async () => {
  const w = world()
  w.configure({ on: true })
  const seen = vi.fn()
  const following = w.autopilot.follow(ENV, seen)
  w.open(1)
  w.close(1)
  w.board.tickets = [ticket('01')]
  w.refresh()
  await settled()
  expect(started(w.start)).toEqual([path('01')])
  expect(seen).toHaveBeenLastCalledWith(expect.objectContaining({ known: true, on: true }))
  w.succeed('01')
  await settled()
  following.dispose()
  seen.mockClear()
  w.idle('01')
  w.board.tickets = [...w.board.tickets, ticket('02')]
  w.refresh()
  await settled()
  expect(started(w.start)).toEqual([path('01')])
  expect(seen).not.toHaveBeenCalled()
})
