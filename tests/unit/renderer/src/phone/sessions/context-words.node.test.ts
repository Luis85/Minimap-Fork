/** Der belegte Kontext in Worten (remote-control/241): Knopf, Blatt und Vorlesen nennen denselben Wert. */
import { expect, it } from 'vitest'
import type { RemoteContext } from '@src/shared/remote'
import { contextWords } from '@src/renderer/src/phone/sessions/context-words'
import { remoteText } from '@src/shared/i18n/remote'
import { nativeOptions } from '@src/shared/i18n/de/native-options'

const words = { about: remoteText('de').about, states: nativeOptions.measure.states }
const full: RemoteContext = { used: 1, limit: 4, fraction: 0.25, level: 0, current: true }
const said = (part: Partial<RemoteContext>) => contextWords({ ...full, ...part }, words)

it('nennt einen gemeldeten Wert ohne Zusatz', () => {
  expect(said({})).toEqual({ short: '25\u00a0%', spoken: '25\u00a0%', notes: [] })
  expect(said({ fraction: 0 }).short).toBe('0\u00a0%')
})

it('sagt, dass ein Wert berechnet oder nur zuletzt bekannt ist', () => {
  expect(said({ estimated: true })).toEqual({
    short: '≈\u00a025\u00a0%',
    spoken: 'ca. 25\u00a0%',
    notes: ['Geschätzt']
  })
  expect(said({ estimated: true, current: false }).notes).toEqual(['Geschätzt', 'Zuletzt bekannt'])
})

it.each([
  [1, []],
  [2, ['Wird voll']],
  [3, ['Fast voll']]
] as const)('nennt Stufe %i in Worten', (level, notes) => {
  expect(said({ level }).notes).toEqual(notes)
})
