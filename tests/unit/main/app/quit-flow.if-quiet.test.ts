/** Beenden nur, wenn es nichts zu fragen gibt: für den Kern ohne Fenster (agenten-zugriff/32). */
import { expect, it } from 'vitest'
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
