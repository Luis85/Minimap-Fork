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

it.each(['session-end', 'end()'])('ignoriert die späte Antwort der stillen Prüfung nach %s', async (ending) => {
  const calm = pending<boolean>()
  const step = vi.fn()
  const { app, flow, options, passes, quitted } = setup(() => [{ name: 'eins', run: step }])
  const looking = flow.quitWhen(() => calm.promise)

  if (ending === 'session-end') passes('session-end')
  else flow.end()
  expect(quitted()).toBe(true)
  expect(step).toHaveBeenCalledOnce()
  expect(options.sessionEnds).toHaveBeenCalledOnce()

  calm.resolve(true)
  await looking
  expect(step).toHaveBeenCalledOnce()
  expect(app.quit).toHaveBeenCalledOnce()
  expect(options.ask).not.toHaveBeenCalled()
  expect(options.cancelled).not.toHaveBeenCalled()
})

it('meldet den Abbruch eines späteren Beenden-Wunsches erst nach seiner eigenen Rückfrage', async () => {
  const calm = pending<boolean>()
  const answer = pending<boolean>()
  const cancelled = vi.fn()
  const { flow, options, quitted } = setup(
    () => [],
    () => answer.promise
  )
  const looking = flow.quitWhen(() => calm.promise)
  flow.request(cancelled)
  expect(options.ask).not.toHaveBeenCalled()

  calm.resolve(false)
  await looking
  expect(options.ask).toHaveBeenCalledOnce()
  expect(cancelled).not.toHaveBeenCalled()
  expect(options.cancelled).not.toHaveBeenCalled()

  answer.resolve(false)
  await vi.waitFor(() => expect(cancelled).toHaveBeenCalledOnce())
  expect(options.cancelled).toHaveBeenCalledOnce()
  expect(quitted()).toBe(false)
})

it('nimmt einen späteren Beenden-Wunsch zurück, wenn die stille Prüfung das Beenden erlaubt', async () => {
  const calm = pending<boolean>()
  const cancelled = vi.fn()
  const { flow, options, quitted } = setup(() => [])
  const looking = flow.quitWhen(() => calm.promise)
  flow.request(cancelled)
  expect(cancelled).not.toHaveBeenCalled()

  calm.resolve(true)
  await looking
  expect(cancelled).toHaveBeenCalledOnce()
  expect(options.ask).not.toHaveBeenCalled()
  expect(options.cancelled).not.toHaveBeenCalled()
  expect(quitted()).toBe(true)
})
