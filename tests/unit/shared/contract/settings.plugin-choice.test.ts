/** Die Bitte um einen neuen Start gehört nur zur Freigabe, nie zum gespeicherten Schalter. */
import * as v from 'valibot'
import { expect, it } from 'vitest'
import { settings } from '@src/shared/contract/settings'

const choice = { key: 'pluginSwitches', value: { probe: 'off', andere: 'on' } }
const restart = { ...choice, round: 7, retry: true }

it('nur die ausdrücklich leere Wahl ist ein Zurücksetzen', () => {
  expect(v.is(settings.set.input, { key: choice.key, value: {} })).toBe(true)
  expect(v.is(settings.set.input, { key: choice.key })).toBe(false)
  expect(v.is(settings.set.input, { key: choice.key, value: [] })).toBe(false)
  expect(v.is(settings.set.input, { key: choice.key, value: { constructor: 'on' } })).toBe(false)
})

it('bindet den Wiederanlauf an eine gültige Runde und gibt nur den Stand an die Fenster', () => {
  expect(v.parse(settings.set.input, restart)).toEqual(restart)
  expect(v.parse(settings.changed.value, restart)).toEqual(choice)
  expect(v.is(settings.set.input, { ...choice, retry: true })).toBe(false)
  expect(v.is(settings.set.input, { ...restart, round: 0 })).toBe(false)
  expect(v.is(settings.set.input, { ...restart, retry: 'probe' })).toBe(false)
  const other = { key: 'sidebarWidth', value: 300 }
  expect(v.parse(settings.set.input, { ...other, round: 7, retry: true })).toEqual(other)
})
