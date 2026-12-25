// Die Urteile über den Kern ohne Anzeige aus dem Linux-Paket (agenten-zugriff/36), ohne Paket und ohne Prozess.
import { describe, expect, it } from 'vitest'
import { endProblem, startProblem, statusProblem } from '../../../scripts/lib/serve-verdict.mjs'

const answer = (window: string, ok = true) => JSON.stringify({ ok, result: { window } })

describe('startProblem', () => {
  it('nimmt eine laufende CLI mit Meldung als bereit', () => {
    expect(startProblem({ running: true, stdout: 'bereit' })).toBeUndefined()
  })

  it.each([
    ['nichts gemeldet', true, ''],
    ['nach der Meldung beendet', false, 'bereit'],
    ['ohne Meldung beendet', false, '']
  ])('nennt den Fehler: %s', (_fall, running, stdout) => {
    expect(startProblem({ running, stdout })).toBe('Der Kern wurde nicht bereit.')
  })
})

describe('statusProblem', () => {
  it('nimmt eine gelungene Antwort ohne Fenster an', () => {
    expect(statusProblem({ code: 0, stdout: answer('none') })).toBeUndefined()
  })

  it('nennt den Exitcode, auch das Signal nach der Zeitgrenze', () => {
    expect(statusProblem({ code: 3, stdout: answer('none') })).toBe('core.status endete mit 3.')
    expect(statusProblem({ code: 'SIGTERM', stdout: '' })).toBe('core.status endete mit SIGTERM.')
  })

  it.each([
    ['ein Fenster', answer('open')],
    ['abgelehnt', answer('none', false)],
    ['ohne Ergebnis', '{"ok":true}'],
    ['kein JSON', 'Fehler'],
    ['leer', ''],
    ['null', 'null']
  ])('weist eine andere Antwort ab: %s', (_fall, stdout) => {
    expect(statusProblem({ code: 0, stdout })).toBe('core.status nennt nicht „kein Fenster“.')
  })
})

describe('endProblem', () => {
  const clean = { exitCode: 0, signalCode: null, core: 42, coreLeft: false }

  it('nimmt Exitcode 0 ohne übrigen Kern an', () => {
    expect(endProblem(clean)).toBeUndefined()
  })

  it('nennt Exitcode oder Signal der CLI', () => {
    expect(endProblem({ ...clean, exitCode: 1 })).toBe('minimap serve endete nach Strg+C mit 1.')
    expect(endProblem({ ...clean, exitCode: null, signalCode: 'SIGKILL' })).toContain('mit SIGKILL.')
    expect(endProblem({ ...clean, exitCode: null })).toContain('mit null.')
  })

  it('nennt den Kern, der übrig bleibt', () => {
    expect(endProblem({ ...clean, coreLeft: true })).toBe('Der Kern (PID 42) läuft nach dem Ende der CLI weiter.')
  })
})
