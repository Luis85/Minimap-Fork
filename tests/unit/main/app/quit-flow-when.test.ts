/** Das stille Beenden für ein Update (remote-control/121): ohne Rückfrage, und nur, wenn Ruhe ist. */
import { expect, it, vi } from 'vitest'
import { pending, setup } from './quit-flow.testutil'

it('beendet ohne Rückfrage, wenn Ruhe ist, mit allen Schritten und einem app.quit()', async () => {
  const step = vi.fn()
  const { app, flow, options, quitted } = setup(() => [{ name: 'eins', run: step }])
  await flow.quitWhen(async () => true)
  expect(quitted()).toBe(true)
  expect(options.ask).not.toHaveBeenCalled()
  expect(step).toHaveBeenCalledOnce()
  expect(app.quit).toHaveBeenCalledOnce()
})

it.each([
  ['keine Ruhe ist', async () => false],
  ['das Nachsehen scheitert', () => Promise.reject(Error('weg'))]
])('lässt die App offen, wenn %s, und fragt nichts', async (_name, calm) => {
  const { app, flow, options, requestQuit, quitted } = setup(() => [])
  await flow.quitWhen(calm)
  expect(app.quit).not.toHaveBeenCalled()
  expect(options.ask).not.toHaveBeenCalled()
  expect(options.cancelled).not.toHaveBeenCalled()
  // Danach beendet der Nutzer wie immer.
  requestQuit()
  await vi.waitFor(() => expect(quitted()).toBe(true))
  expect(options.ask).toHaveBeenCalledOnce()
})

it('stellt die Rückfrage danach, wenn der Nutzer inzwischen beenden wollte', async () => {
  const calm = pending<boolean>()
  const { flow, options, requestQuit, quitted } = setup(() => [])
  const looking = flow.quitWhen(() => calm.promise)
  requestQuit()
  expect(options.ask).not.toHaveBeenCalled()
  calm.resolve(false)
  await looking
  await vi.waitFor(() => expect(quitted()).toBe(true))
  expect(options.ask).toHaveBeenCalledOnce()
})

it('sieht nicht nach, solange die Rückfrage offen ist', async () => {
  const answer = pending<boolean>()
  const { flow, requestQuit } = setup(
    () => [],
    () => answer.promise
  )
  requestQuit()
  const calm = vi.fn(async () => true)
  await flow.quitWhen(calm)
  expect(calm).not.toHaveBeenCalled()
})

it('holt die Windows-Abmeldung nach, wenn die stille Prüfung keine Ruhe findet', async () => {
  const calm = pending<boolean>()
  const { flow, options, passes, quitted } = setup(() => [])
  const looking = flow.quitWhen(() => calm.promise)
  expect(passes('query-session-end')).toBe(false)
  expect(options.ask).not.toHaveBeenCalled()
  calm.resolve(false)
  await looking
  await vi.waitFor(() => expect(quitted()).toBe(true))
  expect(options.ask).toHaveBeenCalledOnce()
})
