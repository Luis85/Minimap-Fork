/** Die Einstellung ist der letzte Schritt der Rückfrage in allen Fenstern (oberflaechen-architektur/23). */
import * as v from 'valibot'
import { describe, expect, it, onTestFinished, vi } from 'vitest'
import { createSwitchOff } from '@src/main/ipc/plugins/switch-off'
import { routeSettings } from '@src/main/ipc/routes/settings'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { absolutePath } from '@src/shared/brands'
import { app } from '@src/shared/contract/app'
import { settings } from '@src/shared/contract/settings'
import { fakePage } from '@tests/fakes/connection'
import { routeHarness } from '@tests/support/route-harness'
import { settingsProfile } from '../../settings/settings-profile.testutil'

/** Echte Nachrichten über den Router, die Fenster bestätigen die beiden Fragen zunächst. */
async function ready() {
  const profile = settingsProfile()
  const values = profile.start()
  values.all()
  const scopes = createConnectionScopes(vi.fn())
  onTestFinished(() => scopes.dispose())
  const first = fakePage(1)
  const second = fakePage(2)
  const pages = [first, second]
  const trace: string[] = []
  const registry = {
    environmentPages: () =>
      pages.map((page) => ({ page, environment: { name: 'Probe', path: absolutePath('/probe') } })),
    environmentOf: () => null,
    focusPage: vi.fn()
  }
  const control = createSwitchOff({
    registry,
    scopes,
    dialog: { message: vi.fn() },
    quit: { askSwitchOff: vi.fn() },
    settings: values
  })
  for (const page of pages) {
    page.send.mockImplementation((channel, value) => {
      expect(channel).toBe(app.pluginLeaving.channel)
      if (!v.is(app.pluginLeaving.value, value)) throw new Error('Ungültiger Schritt')
      const { requestId, step } = value
      trace.push(step?.kind + String(page.pageId))
      if (step?.kind === 'ask') control.panesAnswered(requestId, true, page, 'prepared')
      if (step?.kind === 'save') control.panesAnswered(requestId, true, page)
    })
  }
  const permission = await control.mayDisable('probe', first)
  if (!permission || permission === true) throw new Error('Keine Runde')
  expect(trace).toEqual(['ask1', 'ask2', 'save1', 'save2'])
  const route = routeHarness((router) => routeSettings(router, values, registry, control))
  const change = {
    key: 'pluginSwitches' as const,
    value: { ...values.get('pluginSwitches'), probe: 'off' as const },
    round: permission.round
  }
  values.onSet((key) => {
    if (key === 'pluginSwitches') trace.push('Hörer')
  })
  trace.length = 0
  return { profile, values, trace, route, change, first, second }
}

describe('settings.set nimmt genau den bestätigten Schalter an', () => {
  it('die Fragen enden vor den Hörern, in der Einstellung steht nur die Wahl und sie übersteht einen Neustart', async () => {
    const { trace, route, change, first, profile, values } = await ready()
    route.send(settings.set, change, first)
    expect(route.log).not.toHaveBeenCalled()
    expect(trace).toEqual(['finish1', 'finish2', 'Hörer'])
    expect(values.get('pluginSwitches')).toEqual(change.value)
    expect(profile.start().get('pluginSwitches')).toEqual(change.value)
    route.send(settings.set, change, first)
    expect(trace).toHaveLength(3)
  })

  it('weder der zweite Absender noch eine andere Nummer kann die Zusage einlösen', async () => {
    const { trace, route, change, first, second, values } = await ready()
    route.send(settings.set, change, second)
    route.send(settings.set, { ...change, round: change.round + 10 }, first)
    expect(trace).toEqual([])
    expect(values.get('pluginSwitches')['probe']).toBeUndefined()
    route.send(settings.set, change, first)
    expect(trace).toEqual(['finish1', 'finish2', 'Hörer'])
  })

  it('die veraltete Wahl lässt den inzwischen gesetzten anderen Schalter und alle Entwürfe stehen', async () => {
    const { trace, route, change, first, second, values } = await ready()
    route.send(settings.set, { key: 'pluginSwitches', value: { andere: 'off' } }, second)
    expect(values.get('pluginSwitches')['andere']).toBe('off')
    route.send(settings.set, change, first)
    expect(trace).toEqual(['Hörer', 'abort1', 'abort2'])
    expect(values.get('pluginSwitches')['probe']).toBeUndefined()
    expect(values.get('pluginSwitches')['andere']).toBe('off')
  })

  it('verweigert die Einstellung die Annahme, verwirft keines der beiden Fenster', async () => {
    const { trace, route, change, first, values } = await ready()
    vi.spyOn(values, 'fromWindow').mockImplementationOnce(() => undefined)
    route.send(settings.set, change, first)
    expect(trace).toEqual(['abort1', 'abort2'])
    expect(values.get('pluginSwitches')['probe']).toBeUndefined()
  })
})
