/** Die Rückfrage gilt der Arbeit aller mitendenden Erweiterungen bis zur Übernahme (oberflaechen-architektur/23). */
import * as v from 'valibot'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createPluginContributions } from '@src/main/ipc/plugins/contributions'
import { createSwitchOff } from '@src/main/ipc/plugins/switch-off'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { absolutePath } from '@src/shared/brands'
import { app } from '@src/shared/contract/app'
import { settingDefaults } from '@src/shared/settings'
import { fakePage } from '@tests/fakes/connection'

// Die Abhängigkeit der Assistenten vom Studio mit einer weiteren Stufe, auch ohne die echten Erweiterungen.
vi.mock('@src/shared/plugins', () => {
  const part = { settings: {}, menuCommands: {}, pages: {}, events: [] }
  return {
    corePlugins: [
      { ...part, id: 'studio', title: () => 'Studio' },
      { ...part, id: 'assistants', title: () => 'Assistenten', uses: ['studio'] },
      { ...part, id: 'research', title: () => 'Recherche', uses: ['assistants'] },
      { ...part, id: 'fixed', switch: 'fixed' }
    ]
  }
})

const scopes = createConnectionScopes(vi.fn())
afterEach(() => scopes.dispose())

function setUp(count = 1) {
  const sender = fakePage(1)
  const pages = count === 1 ? [sender] : [sender, fakePage(2)]
  const trace: string[] = []
  const contributions = createPluginContributions({ error: vi.fn() })
  const values = settingDefaults()
  const askSwitchOff = vi.fn(async () => true)
  const save = vi.fn()
  const { mayDisable, panesAnswered, commit } = createSwitchOff({
    contributions,
    scopes,
    registry: {
      environmentPages: () =>
        pages.map((page) => ({ page, environment: { name: 'Probe', path: absolutePath('/probe') } })),
      focusPage: vi.fn()
    },
    dialog: { message: vi.fn() },
    quit: { askSwitchOff },
    settings: { get: (key) => values[key] }
  })
  for (const page of pages) {
    page.send.mockImplementation((_channel, value) => {
      const { requestId, step } = v.parse(app.pluginLeaving.value, value)
      trace.push(step?.kind + String(page.pageId))
      if (step?.kind === 'ask') panesAnswered(requestId, true, page, 'prepared')
      if (step?.kind === 'save') {
        save()
        panesAnswered(requestId, true, page)
      }
    })
  }
  const apply = vi.fn((accepted: () => void, plugin: string) => {
    trace.push('aus ' + plugin)
    accepted()
  })
  const start = (id: string, text = 'Ein Interview endet.') =>
    contributions.add(id, { running: () => 1, closing: () => text })
  async function grant() {
    const answer = await mayDisable('studio', sender)
    if (typeof answer === 'boolean') throw new Error('Freigabe fehlt')
    return () => commit(answer.round, sender, { studio: 'off' }, apply)
  }
  return { start, contributions, trace, askSwitchOff, sender, save, mayDisable, grant, apply }
}

describe('Abschalten bei laufender Arbeit', () => {
  it.each([1, 2])('Abbrechen wegen des Interviews lässt Studio und Assistenten laufen (%i Fenster)', async (count) => {
    const { start, contributions, trace, askSwitchOff, sender, mayDisable } = setUp(count)
    start('assistants')
    askSwitchOff.mockResolvedValueOnce(false)
    await expect(mayDisable('studio', sender)).resolves.toBe(false)
    expect(askSwitchOff).toHaveBeenCalledExactlyOnceWith(
      sender,
      'Studio',
      ['Assistenten · Ein Interview endet.'],
      expect.anything()
    )
    expect(trace).toEqual(count === 1 ? ['ask1', 'abort1'] : ['ask1', 'ask2', 'abort1', 'abort2'])
    expect(contributions.runningWorkOf('assistants')).toEqual(['Ein Interview endet.'])
  })

  it('fragt einmal in der Reihenfolge des Beendens und übernimmt nur den gewählten Schalter', async () => {
    const { start, trace, askSwitchOff, sender, grant } = setUp(2)
    start('studio', 'Ein Entwurf endet.')
    start('assistants')
    start('research', 'Eine Suche endet.')
    start('fixed')
    const commit = await grant()
    expect(askSwitchOff).toHaveBeenCalledExactlyOnceWith(
      sender,
      'Studio',
      ['Recherche · Eine Suche endet.', 'Assistenten · Ein Interview endet.', 'Ein Entwurf endet.'],
      expect.anything()
    )
    commit()
    expect(trace).toEqual(['ask1', 'ask2', 'save1', 'save2', 'aus studio', 'finish1', 'finish2'])
  })

  it('neue Arbeit während der Rückfrage verhindert schon das erste Speichern', async () => {
    const { start, trace, askSwitchOff, mayDisable, sender } = setUp()
    start('studio')
    askSwitchOff.mockImplementationOnce(async () => {
      start('assistants')
      return true
    })
    await expect(mayDisable('studio', sender)).resolves.toBe(false)
    expect(trace).toEqual(['ask1', 'abort1'])
  })

  it('beginnt das Interview beim ersten Speichern, speichert das zweite Fenster nicht mehr', async () => {
    const { start, trace, save, askSwitchOff, mayDisable, sender } = setUp(2)
    save.mockImplementationOnce(() => start('assistants'))
    await expect(mayDisable('studio', sender)).resolves.toBe(false)
    expect(askSwitchOff).not.toHaveBeenCalled()
    expect(trace).toEqual(['ask1', 'ask2', 'save1', 'abort1', 'abort2'])
  })

  it.each(['erste Arbeit', 'gleicher Satz zweimal', 'anderer Beitrag', 'anderer Satz'])(
    'prüft unmittelbar vor der Übernahme noch einmal (%s)',
    async (change) => {
      const { start, grant, apply, trace } = setUp()
      const initial = change === 'erste Arbeit' ? undefined : start('assistants')
      const commit = await grant()
      if (change !== 'gleicher Satz zweimal') initial?.dispose()
      if (change === 'anderer Beitrag') start('studio')
      else start('assistants', change === 'anderer Satz' ? 'Zwei Interviews enden.' : undefined)
      commit()
      expect(apply).not.toHaveBeenCalled()
      expect(trace).toEqual(['ask1', 'save1', 'abort1'])
    }
  )

  it('entfallene Arbeit steht der Übernahme nicht im Weg', async () => {
    const { start, grant, trace } = setUp()
    const interview = start('assistants')
    start('research')
    const commit = await grant()
    interview.dispose()
    commit()
    expect(trace).toEqual(['ask1', 'save1', 'aus studio', 'finish1'])
  })

  it('eine feste Erweiterung lässt sich auch bei laufender Arbeit nicht abschalten', async () => {
    const { start, sender, mayDisable, askSwitchOff, trace } = setUp()
    start('fixed')
    await expect(mayDisable('fixed', sender)).resolves.toBe(false)
    expect(trace).toEqual([])
    expect(askSwitchOff).not.toHaveBeenCalled()
  })
})
