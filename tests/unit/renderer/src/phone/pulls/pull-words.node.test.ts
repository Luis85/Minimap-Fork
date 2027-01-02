import { expect, it } from 'vitest'
import { ciOf, pullStatus, stateWords } from '@src/renderer/src/phone/pulls/pull-words'
import { durationWord } from '@src/renderer/src/costs/format'
import { remote } from '@src/shared/i18n/de/remote'
import { pullRequests } from '@src/shared/i18n/de/pull-requests'

it('nennt im Kopf Schaden und CI als Wort und lässt Unbekanntes weg', () => {
  const words = (pull: Parameters<typeof stateWords>[0]) =>
    stateWords(pull, pullRequests, remote.pulls.ci).map(({ text }) => text)
  expect(words({})).toEqual([])
  expect(words({ ci: 'pending' })).toEqual(['Prüfungen laufen'])
  expect(words({ ci: 'failed', damage: 'unread' })).toEqual([pullRequests.damage.short, 'Prüfung fehlgeschlagen'])
})
it('nennt den Status, auch wenn die Akte unlesbar ist', () => {
  expect(pullStatus({ number: 3, draft: true })).toBe('draft')
  expect(pullStatus({ number: 3, draft: false, damage: 'unread' })).toBe('open')
  expect(pullStatus({ draft: true })).toBe('unpublished')
  expect(pullStatus({ draft: true, damage: 'unread' })).toBe('unknown')
})
it('nennt CI nur grün, wenn keine Prüfung offen, abgebrochen oder unbekannt ist', () => {
  const ci = (...states: ('passed' | 'failed' | 'running' | 'skipped' | 'cancelled' | 'unknown')[]) =>
    ciOf(states.map((state) => ({ name: state, state })))
  expect(ci('passed', 'skipped')).toBe('passed')
  expect(ci('passed', 'running')).toBe('pending')
  expect(ci('running', 'failed')).toBe('failed')
  expect(ci('passed', 'cancelled')).toBeUndefined()
  expect(ci('passed', 'unknown')).toBeUndefined()
  expect(ciOf(undefined)).toBeUndefined()
})
it('schreibt Dauern kurz', () => {
  expect([400, 45_000, 150_000, 120_000, 3_840_000, 3_600_000].map(durationWord)).toEqual([
    '0 s',
    '45 s',
    '2 min 30 s',
    '2 min',
    '1 h 4 min',
    '1 h'
  ])
})
