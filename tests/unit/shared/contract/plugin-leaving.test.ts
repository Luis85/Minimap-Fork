/** Eine Entscheidung vor dem Abschalten geht ausschließlich an den Einstellungsweg des Fensters. */
import * as v from 'valibot'
import { expect, it } from 'vitest'
import { app } from '@src/shared/contract/app'
import { settings } from '@src/shared/contract/settings'

const choice = { key: 'pluginSwitches', value: { probe: 'off' } }
const first = { requestId: 6, plugin: 'probe' }

it('bindet die Folgeschritte an die erste Frage des Fensters', () => {
  expect(app.mayDisablePlugin.reads).toBe(true)
  expect(v.is(app.mayDisablePlugin.output, false)).toBe(true)
  expect(v.is(app.mayDisablePlugin.output, { round: 3 })).toBe(true)
  expect(v.is(app.pluginLeaving.value, { ...first, step: { kind: 'ask' } })).toBe(true)
  for (const kind of ['save', 'finish', 'abort']) {
    const step = { kind, first: 6 }
    expect(v.is(app.pluginLeaving.value, { ...first, requestId: 7, step })).toBe(true)
    expect(v.is(app.pluginLeaving.value, { ...first, step: { kind } })).toBe(false)
    expect(v.is(app.pluginLeaving.value, { ...first, step: { kind, first: 1.5 } })).toBe(false)
  }
  expect(v.is(app.pluginLeaving.value, { ...first, step: { kind: 'unknown' } })).toBe(false)
  const answer = { requestId: 6, allowed: true }
  expect(v.is(app.answerPluginLeaving.input, { ...answer, phase: 'prepared' })).toBe(true)
  expect(v.is(app.answerPluginLeaving.input, { ...answer, allowed: false, phase: 'waiting' })).toBe(true)
  expect(v.is(app.answerPluginLeaving.input, { ...answer, phase: 'unknown' })).toBe(false)
})

it('lässt die Runde allein mit dem Schalter herein und gibt sie nicht weiter', () => {
  const withRound = { ...choice, round: 3 }
  expect(v.parse(settings.set.input, withRound)).toEqual(withRound)
  expect(v.parse(settings.changed.value, withRound)).toEqual(choice)
  const other = { key: 'sidebarWidth', value: 300 }
  expect(v.parse(settings.set.input, { ...other, round: 3 })).toEqual(other)
  expect(v.is(settings.set.input, { key: 'agentApiAccess', value: {}, round: 3 })).toBe(false)
})

it.each([0, -2, 1.5, Number.MAX_SAFE_INTEGER + 1, '1', null, undefined])(
  'weist eine ungültige Runde ab (%s)',
  (round) => {
    expect(v.is(settings.set.input, { ...choice, round })).toBe(false)
    expect(v.is(app.mayDisablePlugin.output, { round })).toBe(false)
  }
)
