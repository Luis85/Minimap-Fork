/** Zwei Ordner teilen die Schalter. Der zweite klickt noch auf dem Stand vor der Meldung an alle Fenster. */
import * as v from 'valibot'
import { expect, it, onTestFinished, vi } from 'vitest'
import { createSwitchOff } from '@src/main/ipc/plugins/switch-off'
import { routeSettings } from '@src/main/ipc/routes/settings'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { absolutePath } from '@src/shared/brands'
import { app } from '@src/shared/contract/app'
import { settings } from '@src/shared/contract/settings'
import { MAX_PLUGIN_SWITCHES, type SettingValue } from '@src/shared/settings'
import { fakePage } from '@tests/fakes/connection'
import { routeHarness } from '@tests/support/route-harness'
import { settingsProfile } from '../../settings/settings-profile.testutil'

const key = 'pluginSwitches'
const initial = { zeichnung: 'on', posteingang: 'off' } as const

function windows(before: SettingValue<typeof key> = initial) {
  const profile = settingsProfile()
  profile.write('setting-values.json', { 'core.pluginSwitches': before })
  const store = profile.start()
  store.all()
  const scopes = createConnectionScopes(vi.fn())
  onTestFinished(() => scopes.dispose())
  const a = fakePage(1)
  const b = fakePage(2)
  const pages = [a, b].map((page) => ({
    page,
    environment: { name: String(page.pageId), path: absolutePath('/ordner-' + page.pageId) }
  }))
  const registry = {
    environmentPages: () => pages,
    environmentOf: ({ id }: { id: typeof a.id }) => pages.find(({ page }) => page.id === id)?.environment ?? null,
    focusPage: vi.fn()
  }
  const control = createSwitchOff({
    settings: store,
    registry,
    scopes,
    dialog: { message: vi.fn() },
    quit: { askSwitchOff: vi.fn() }
  })
  const trace: string[] = []
  for (const { page } of pages) {
    page.send.mockImplementation((channel, payload) => {
      expect(channel).toBe(app.pluginLeaving.channel)
      const { requestId, step } = v.parse(app.pluginLeaving.value, payload)
      if (step?.kind === 'ask') control.panesAnswered(requestId, true, page, 'prepared')
      else if (step?.kind === 'save') control.panesAnswered(requestId, true, page)
      else trace.push(String(step?.kind) + page.pageId)
    })
  }
  const route = routeHarness((router) => routeSettings(router, store, registry, control))
  const read = () => store.get(key)
  const grant = async () => {
    const granted = await control.mayDisable('zeichnung', a)
    if (typeof granted === 'boolean') throw new Error('Freigabe fehlt')
    return { key, value: { ...read(), zeichnung: 'off' }, round: granted.round } as const
  }
  store.onSet((changed) => {
    if (changed === key) trace.push(String(read()['zeichnung']))
  })
  return { profile, store, route, a, b, read, grant, trace }
}

it('Einschalten im zweiten Ordner bewahrt das bestätigte Aus und einen dort noch unbekannten Eintrag', async () => {
  const { profile, route, a, b, read, grant } = windows()
  const old = await route.call(settings.all, undefined, b)
  route.send(settings.set, await grant(), a)
  route.send(settings.set, { key, value: { weitere: 'off' } }, a)
  expect(old.pluginSwitches).toEqual(initial)
  route.send(settings.set, { key, value: { posteingang: 'on' } }, b)
  const expected = { zeichnung: 'off', posteingang: 'on', weitere: 'off' }
  expect(read()).toEqual(expected)
  expect(profile.start().get(key)).toEqual(expected)
  expect(route.log).not.toHaveBeenCalled()
})

it('eine aktive Runde verträgt weder ein Aus ohne Nummer noch das Zurücksetzen oder eine fremde Gesamtwahl', async () => {
  const { route, a, b, grant, read, trace } = windows()
  const choice = await grant()
  route.send(settings.set, { key, value: { zeichnung: 'off' } }, b)
  route.send(settings.set, { key, value: {} }, b)
  route.send(settings.set, { key, value: { zeichnung: 'off', posteingang: 'on' } }, b)
  expect(read()).toEqual(initial)
  expect(trace).toEqual([])
  route.send(settings.set, choice, a)
  expect(trace).toEqual(['finish1', 'finish2', 'off'])
})

it('erst nach den Hörern des bestätigten Aus startet die Erweiterung genau einmal neu', async () => {
  const { route, a, grant, read, trace } = windows()
  const retry = { ...(await grant()), retry: true } as const
  route.send(settings.set, retry, a)
  route.send(settings.set, retry, a)
  expect(trace).toEqual(['finish1', 'finish2', 'off', 'on'])
  expect(read()).toEqual(initial)
})

it('eine leere Wahl mit Nummer bricht nur die Runde ab und gibt den nächsten Versuch frei', async () => {
  const { route, a, grant, read, trace } = windows()
  route.send(settings.set, { ...(await grant()), value: {} }, a)
  expect(trace).toEqual(['abort1', 'abort2'])
  expect(read()).toEqual(initial)
  route.send(settings.set, await grant(), a)
  expect(read()['zeichnung']).toBe('off')
})

it.each(['Fehler', 'Ablehnung'])('kein späteres Ein nach dem Abbruch des Wiederanlaufs (%s)', async (reason) => {
  const { route, a, b, grant, read, trace, store } = windows()
  const retry = { ...(await grant()), retry: true } as const
  const apply = vi.spyOn(store, 'fromWindow').mockImplementationOnce(() => {
    if (reason === 'Fehler') throw new Error('Einstellung fehlt')
  })
  route.send(settings.set, retry, a)
  expect(trace).toEqual(['abort1', 'abort2'])
  expect(apply).toHaveBeenCalledOnce()
  expect(route.messageFailed).toHaveBeenCalledTimes(reason === 'Fehler' ? 1 : 0)
  route.send(settings.set, { key, value: { weitere: 'off' } }, b)
  route.send(settings.set, retry, a)
  expect(read()).toEqual({ ...initial, weitere: 'off' })
  expect(apply).toHaveBeenCalledTimes(2)
})

it('auch eine Einzelwahl überschreitet die Grenze nicht und verändert keine Sammelvorgabe', () => {
  const entries = Array.from({ length: MAX_PLUGIN_SWITCHES - 1 }, (_, i) => ['probe-' + i, 'off'] as const)
  const full = { ...Object.fromEntries(entries), '*': 'off' } as const
  const { route, a, read } = windows(full)
  route.send(settings.set, { key, value: { weitere: 'on' } }, a)
  route.send(settings.set, { key, value: { '*': 'on' } }, a)
  expect(read()).toEqual(full)
  route.send(settings.set, { key, value: { 'probe-1': 'on' } }, a)
  expect(read()).toEqual({ ...full, 'probe-1': 'on' })
})
