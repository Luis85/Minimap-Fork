/** Eine Zustimmung zum Abschalten gilt für die genannten Aufträge, auch bei gleichem Zähler (oberflaechen-architektur/23). */
import * as v from 'valibot'
import { afterEach, describe, expect, expectTypeOf, it, vi } from 'vitest'
import { createPluginContributions } from '@src/main/ipc/plugins/contributions'
import { lazyContributions } from '@src/main/ipc/plugins/core-activation'
import type { MainPartsById } from '@src/main/ipc/plugins/define'
import { createSwitchOff } from '@src/main/ipc/plugins/switch-off'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { absolutePath } from '@src/shared/brands'
import { app } from '@src/shared/contract/app'
import type { CorePlugins } from '@src/shared/plugins'
import { settingDefaults } from '@src/shared/settings'
import { fakePage } from '@tests/fakes/connection'

const scopes = createConnectionScopes(vi.fn())
afterEach(() => scopes.dispose())

function setup() {
  const page = fakePage(1)
  const contributions = createPluginContributions({ error: vi.fn() })
  const values = settingDefaults()
  const askSwitchOff = vi.fn(async () => true)
  const save = vi.fn()
  const trace: string[] = []
  const { mayDisable, panesAnswered, commit } = createSwitchOff({
    contributions,
    scopes,
    registry: {
      environmentPages: () => [{ page, environment: { name: 'Probe', path: absolutePath('/probe') } }],
      focusPage: vi.fn()
    },
    dialog: { message: vi.fn() },
    quit: { askSwitchOff },
    settings: { get: (key) => values[key] }
  })
  page.send.mockImplementation((_channel, value) => {
    const { requestId, step } = v.parse(app.pluginLeaving.value, value)
    if (!step) throw new Error('Schritt fehlt')
    trace.push(step.kind)
    if (step.kind === 'ask') panesAnswered(requestId, true, page, 'prepared')
    if (step.kind === 'save') {
      save()
      panesAnswered(requestId, true, page)
    }
  })
  const keys = [Symbol()]
  const contribution = lazyContributions(
    {
      running: () => keys.length,
      switchOffKeys: () => keys,
      closing: (_own, count) => `Noch ${count} aktiv.`
    },
    () => ({}),
    () => undefined
  )
  const register = () => contributions.add('probe', contribution)
  const first = register()
  const apply = vi.fn((accepted: () => void) => accepted())
  const ask = () => mayDisable('probe', page)
  async function grant() {
    const answer = await ask()
    if (typeof answer === 'boolean') throw new Error('Freigabe fehlt')
    return () => commit(answer.round, page, { probe: 'off' }, apply)
  }
  return { ask, askSwitchOff, save, trace, grant, apply, keys, first, register }
}

describe('Welche Arbeit darf beim Abschalten enden?', () => {
  it('jede Kern-Erweiterung mit laufender Arbeit muss deren Kennungen liefern', () => {
    type Parts = MainPartsById<CorePlugins>
    type Contribution = NonNullable<Parts[keyof Parts]['contributes']>
    expectTypeOf<{ running(): number; closing(): string }>().not.toExtend<Contribution>()
    expectTypeOf<{ switchOffWork(): number; closing(): string }>().not.toExtend<Contribution>()
    expectTypeOf<{ running(): number; closing(): string; switchOffKeys(): symbol[] }>().toExtend<Contribution>()
  })

  it('das Abfragen der Kennungen nimmt eine Erweiterung nicht in Betrieb', () => {
    const activate = vi.fn()
    const keys = vi.fn(() => [Symbol()])
    const idle = lazyContributions({ switchOffWork: () => 1, switchOffKeys: keys }, () => undefined, activate)
    expect(idle.switchOffWork?.keys?.()).toEqual([])
    expect(keys).not.toHaveBeenCalled()
    expect(activate).not.toHaveBeenCalled()
  })

  it.each(['Rückfrage', 'Speichern', 'Übernahme'])(
    'ein Austausch bei gleicher Anzahl braucht ein neues Ja (%s)',
    async (when) => {
      const { ask, askSwitchOff, save, trace, grant, apply, keys } = setup()
      const replace = () => {
        keys[0] = Symbol()
      }
      if (when === 'Rückfrage') {
        askSwitchOff.mockImplementationOnce(async () => {
          replace()
          return true
        })
      }
      if (when === 'Speichern') save.mockImplementationOnce(replace)
      if (when === 'Übernahme') {
        const commit = await grant()
        replace()
        commit()
      } else await expect(ask()).resolves.toBe(false)
      expect(trace).toEqual(when === 'Rückfrage' ? ['ask', 'abort'] : ['ask', 'save', 'abort'])
      expect(apply).not.toHaveBeenCalled()
      const retry = await grant()
      retry()
      expect(askSwitchOff).toHaveBeenCalledTimes(2)
      expect(apply).toHaveBeenCalledOnce()
      expect(trace.at(-1)).toBe('finish')
    }
  )

  it('eine neue Anmeldung mit denselben Kennungen hat keine alte Zustimmung', async () => {
    const { grant, first, register, apply, trace } = setup()
    const commit = await grant()
    first.dispose()
    register()
    commit()
    expect(apply).not.toHaveBeenCalled()
    expect(trace.at(-1)).toBe('abort')
  })

  it('bei weniger Arbeit gilt das Ja für den verbliebenen Auftrag trotz anderem Satz', async () => {
    const { grant, keys, apply, trace } = setup()
    keys.push(Symbol())
    const commit = await grant()
    keys.shift()
    commit()
    expect(apply).toHaveBeenCalledOnce()
    expect(trace.at(-1)).toBe('finish')
  })

  it('eine zwischenzeitlich entfallene Kennung ist bei Wiederkehr nicht mehr bestätigt', async () => {
    const { grant, save, keys, apply } = setup()
    const returning = Symbol()
    keys.push(returning)
    save.mockImplementationOnce(() => keys.pop())
    const commit = await grant()
    keys.push(returning)
    commit()
    expect(apply).not.toHaveBeenCalled()
  })
})
