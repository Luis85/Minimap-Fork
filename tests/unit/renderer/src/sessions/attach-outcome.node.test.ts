import { expect, it } from 'vitest'
import { attachFollowUp, exitFollowUp, failureWithScreen } from '@src/renderer/src/sessions/attach-outcome'

it('folgt dem Ergebnis des Anhängens, solange das Terminal noch da ist', () => {
  expect(attachFollowUp('attached', false)).toBe('fit')
  expect(attachFollowUp('elsewhere', false)).toBe('leave')
  expect(attachFollowUp('failed', false)).toBe('fail')
})

it('räumt nach dem Abbau nur sein eigenes zugesagtes Anhängen auf', () => {
  expect(attachFollowUp('elsewhere', true)).toBe('nothing')
  expect(attachFollowUp('failed', true)).toBe('nothing')
  expect(attachFollowUp('attached', true)).toBe('detach')
})

it('beim Ende der Session: sauber heißt still, der Verlust der Verbindung ist keine Fehlermeldung, alles andere ein Fehler', () => {
  expect(exitFollowUp({ kind: 'exited', code: 0, beforeOutput: false, killed: false })).toBe('quiet')
  expect(exitFollowUp({ kind: 'host-lost' })).toBe('connection-lost')
  expect(exitFollowUp({ kind: 'exited', code: 255, beforeOutput: false, killed: false })).toBe('failed')
  expect(exitFollowUp({ kind: 'start-timeout' })).toBe('failed')
})

it('wartet der abgestürzte Helfer auf „Neu verbinden“, ist das ein eigener Schritt, kein Verlust der Verbindung', () => {
  expect(exitFollowUp({ kind: 'host-lost', restartBlocked: true })).toBe('restart-blocked')
})

it('nennt vor dem ersten Bild die Zeilen des Bildschirms ohne Platzhalter und dann die Meldung (T8)', () => {
  expect(failureWithScreen(['Attaching…', 'Fehler: kein Login'], 'Beendet mit 1')).toBe(
    'Fehler: kein Login\nBeendet mit 1'
  )
  expect(failureWithScreen([], 'Beendet mit 1')).toBe('Beendet mit 1')
})
