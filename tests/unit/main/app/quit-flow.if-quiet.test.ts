/** Beenden nur, wenn es nichts zu fragen gibt: für den Kern ohne Fenster (agenten-zugriff/32). */
import { expect, it, vi } from 'vitest'
import { setup } from './quit-flow.testutil'

const step = (log: string[]) => [{ name: 'Schritt', run: () => void log.push('Schritt') }]

it('ist nichts offen, laufen die Schritte ohne Rückfrage', () => {
  const { flow, options, quitted, log } = setup(step, undefined, () => true)
  expect(flow.requestIfQuiet()).toBe(true)
  expect(quitted()).toBe(true)
  expect(log).toContain('Schritt')
  expect(options.ask).not.toHaveBeenCalled()
  expect(flow.requestIfQuiet()).toBe(true)
})

it('ist etwas offen, geschieht nichts, auch keine Rückfrage', () => {
  const { flow, options, app } = setup(step)
  expect(flow.requestIfQuiet()).toBe(false)
  expect(app.quit).not.toHaveBeenCalled()
  expect(options.ask).not.toHaveBeenCalled()
})

it('läuft schon eine Rückfrage, etwa aus einem Fenster, bleibt sie die eine', () => {
  const { flow, options, requestQuit, app } = setup(step, () => new Promise(() => {}))
  requestQuit()
  expect(flow.requestIfQuiet()).toBe(false)
  expect(app.quit).not.toHaveBeenCalled()
  expect(options.ask).toHaveBeenCalledOnce()
})

it('übernimmt ein anderer das Beenden, hält der Ablauf es an, fragt nicht und bleibt bereit', () => {
  const { flow, options, requestQuit, passes, quitted } = setup(step, undefined, () => true)
  const takes = vi.fn(() => true)
  Object.assign(options, { takes })
  requestQuit()
  requestQuit()
  expect(takes).toHaveBeenCalledTimes(2)
  expect(takes).toHaveBeenLastCalledWith(true)
  expect(options.cancelled).toHaveBeenCalledTimes(2)
  expect(quitted()).toBe(false)
  options.quiet.mockReturnValue(false)
  expect(passes('query-session-end')).toBe(false)
  expect(takes).toHaveBeenLastCalledWith(false)
  expect(options.ask).not.toHaveBeenCalled()
  // Das eigene Beenden ist schon beschlossen, wenn Electron es meldet.
  options.quiet.mockReturnValue(true)
  expect(flow.requestIfQuiet()).toBe(true)
  expect(quitted()).toBe(true)
})
