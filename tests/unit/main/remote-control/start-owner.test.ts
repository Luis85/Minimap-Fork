// Wem ein Start gehört (remote-control/145).
import { expect, it } from 'vitest'
import { startOwner } from '@src/main/device-sessions/start-owner'
import { absolutePath } from '@src/shared/brands'
import { page } from './native-computer'

it('nimmt das Fenster, ohne Fenster den Kern, und nichts für ein geschlossenes Projekt', () => {
  const [shown, unseen] = [absolutePath('/fenster'), absolutePath('/ohne')]
  const window = page(1)
  const open = [shown, unseen]
  const ownerOf = startOwner(
    { environmentPages: () => [{ page: window, environment: { path: shown, name: 'Fenster' } }] },
    { openEnvironments: () => open }
  )
  expect(ownerOf(shown)).toBe(window)
  expect(ownerOf(absolutePath('/zu'))).toBeUndefined()
  const owner = ownerOf(unseen)!
  expect([owner.kind, owner.isClosed()]).toEqual(['local', false])
  // Geht das Projekt zu, endet auch, was der Kern dort hält.
  open.pop()
  expect(owner.isClosed()).toBe(true)
})
