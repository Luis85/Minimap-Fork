/** Rückfragen beim Abschalten über alle Fenster, bis zur Annahme der Einstellung (oberflaechen-architektur/23). */
import * as v from 'valibot'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createSwitchOff } from '@src/main/ipc/plugins/switch-off'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { QUESTION_TIMEOUT_MS } from '@src/main/page/window-question'
import { absolutePath } from '@src/shared/brands'
import { app } from '@src/shared/contract/app'
import type { ValueOf } from '@src/shared/contract/define'
import { settingDefaults, type SettingValue } from '@src/shared/settings'
import { fakePage, type FakePage } from '@tests/fakes/connection'
import { deferred } from '@tests/support/deferred'

const scopes = createConnectionScopes(vi.fn())
const plugin = 'probe'
const off: SettingValue<'pluginSwitches'> = { probe: 'off', andere: 'on' }
const tick = () => vi.advanceTimersByTimeAsync(0)
beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  scopes.dispose()
  vi.useRealTimers()
})

function assertEvent(value: unknown): asserts value is ValueOf<typeof app.pluginLeaving> {
  if (!v.is(app.pluginLeaving.value, value)) throw new Error('Ungültige Rückfrage')
}

function last(page: FakePage) {
  const event = page.send.mock.lastCall?.[1]
  assertEvent(event)
  return event
}

function setUp(count = 2) {
  const [a, b, c] = [fakePage(1), fakePage(2), fakePage(3)]
  const pages = [b, c, a].filter(({ pageId }) => pageId <= count)
  const values = settingDefaults()
  values.pluginSwitches = { andere: 'on' }
  const trace: string[] = []
  for (const page of pages) {
    page.send.mockImplementation((channel, value) => {
      expect(channel).toBe(app.pluginLeaving.channel)
      assertEvent(value)
      trace.push(value.step?.kind + String(page.pageId))
    })
  }
  const askSwitchOff = vi.fn(async () => {
    trace.push('Arbeit')
    return true
  })
  const { mayDisable, panesAnswered, commit } = createSwitchOff({
    registry: {
      environmentPages: () =>
        pages.map((page) => ({ page, environment: { name: 'Probe', path: absolutePath('/probe') } })),
      focusPage: vi.fn()
    },
    scopes,
    dialog: { message: vi.fn() },
    contributions: { runningWorkOf: () => ['Ein Auftrag endet.'] },
    quit: { askSwitchOff },
    settings: { get: (key) => values[key] }
  })

  async function prepare(page: FakePage) {
    const { requestId, step } = last(page)
    expect(step).toEqual({ kind: 'ask' })
    panesAnswered(requestId, true, page, 'prepared')
    await tick()
    return requestId
  }

  async function save(page: FakePage, first: number, allowed = true) {
    const { requestId, step } = last(page)
    expect(step).toEqual({ kind: 'save', first })
    expect(requestId).not.toBe(first)
    panesAnswered(requestId, allowed, page)
    await tick()
  }

  async function grant() {
    const result = mayDisable(plugin, a)
    const first = await prepare(a)
    const second = await prepare(b)
    await save(a, first)
    await save(b, second)
    const answer = await result
    if (typeof answer === 'boolean') throw new Error('Freigabe fehlt')
    expect(Number.isSafeInteger(answer.round)).toBe(true)
    expect(answer.round).toBeGreaterThan(0)
    return { round: answer.round, first, second }
  }

  const accept = vi.fn((accepted: () => void) => accepted())
  return {
    a,
    b,
    c,
    pages,
    trace,
    askSwitchOff,
    values,
    mayDisable,
    panesAnswered,
    prepare,
    save,
    grant,
    commit,
    accept
  }
}

describe('Erst alle Antworten, dann speichern, erst beim Abschalten verwerfen', () => {
  it('fragt drei Fenster nacheinander, wartet auf laufende Arbeit und sendet den Abschluss vor den Hörern', async () => {
    const { a, b, c, trace, mayDisable, prepare, save, commit, askSwitchOff } = setUp(3)
    const work = deferred<boolean>()
    askSwitchOff.mockReturnValueOnce(work.promise)
    const result = mayDisable(plugin, a)
    expect(trace).toEqual(['ask1'])
    const first = await prepare(a)
    expect(trace).toEqual(['ask1', 'ask2'])
    const second = await prepare(b)
    const third = await prepare(c)
    expect(trace).toEqual(['ask1', 'ask2', 'ask3'])
    expect(askSwitchOff).toHaveBeenCalledWith(a, plugin, ['Ein Auftrag endet.'], expect.anything())
    work.resolve(true)
    await tick()
    await save(a, first)
    await save(b, second)
    await save(c, third)
    const answer = await result
    if (typeof answer === 'boolean') throw new Error('Freigabe fehlt')
    expect(trace).toEqual(['ask1', 'ask2', 'ask3', 'save1', 'save2', 'save3'])
    commit(answer.round, a, off, (accepted) => {
      trace.push('aus')
      accepted()
      trace.push('Hörer')
    })
    expect(trace.slice(-5)).toEqual(['aus', 'finish1', 'finish2', 'finish3', 'Hörer'])
    expect(last(b)).toEqual({ requestId: second, plugin, step: { kind: 'finish', first: second } })
  })

  it('Abbrechen im zweiten Fenster lässt den Entwurf im ersten stehen und fragt das dritte nicht', async () => {
    const { a, b, trace, mayDisable, prepare, panesAnswered } = setUp(3)
    const result = mayDisable(plugin, a)
    const first = await prepare(a)
    panesAnswered(last(b).requestId, false, b)
    await expect(result).resolves.toBe(false)
    expect(trace).toEqual(['ask1', 'ask2', 'abort1', 'abort2'])
    expect(last(a)).toEqual({ requestId: first, plugin, step: { kind: 'abort', first } })
  })

  it.each(['Abbrechen', 'Fehler'])('%s bei laufender Arbeit lässt beide Pläne unverändert', async (reason) => {
    const { a, b, trace, mayDisable, prepare, askSwitchOff } = setUp()
    if (reason === 'Fehler') askSwitchOff.mockRejectedValueOnce(new Error('Dialog fehlt'))
    else askSwitchOff.mockResolvedValueOnce(false)
    const result = mayDisable(plugin, a)
    await prepare(a)
    await prepare(b)
    await expect(result).resolves.toBe(false)
    expect(trace).toEqual(['ask1', 'ask2', 'abort1', 'abort2'])
  })

  it('nach einem Schreibfehler im zweiten Fenster verwirft keines, das dritte speichert nicht mehr', async () => {
    const { a, b, c, trace, mayDisable, prepare, save } = setUp(3)
    const result = mayDisable(plugin, a)
    const first = await prepare(a)
    const second = await prepare(b)
    await prepare(c)
    await save(a, first)
    await save(b, second, false)
    await expect(result).resolves.toBe(false)
    expect(trace).toEqual(['ask1', 'ask2', 'ask3', 'Arbeit', 'save1', 'save2', 'abort1', 'abort2', 'abort3'])
  })

  it('der Widerruf im ersten Fenster beendet auch eine bereits gezeigte Frage im zweiten', async () => {
    const { a, b, trace, mayDisable, panesAnswered, prepare } = setUp()
    const result = mayDisable(plugin, a)
    const first = await prepare(a)
    panesAnswered(last(b).requestId, false, b, 'waiting')
    await vi.advanceTimersByTimeAsync(2 * QUESTION_TIMEOUT_MS)
    expect(trace).toEqual(['ask1', 'ask2'])
    panesAnswered(first, false, a)
    await expect(result).resolves.toBe(false)
    expect(trace).toEqual(['ask1', 'ask2', 'abort1', 'abort2'])
    expect(vi.getTimerCount()).toBe(0)
  })

  it('der Widerruf während der Frage nach Arbeit verhindert auch bei späterer Zustimmung das Speichern', async () => {
    const { a, b, trace, mayDisable, panesAnswered, prepare, askSwitchOff } = setUp()
    const work = deferred<boolean>()
    askSwitchOff.mockReturnValueOnce(work.promise)
    const result = mayDisable(plugin, a)
    await prepare(a)
    const second = await prepare(b)
    panesAnswered(second, false, b)
    await expect(result).resolves.toBe(false)
    work.resolve(true)
    await tick()
    expect(trace).toEqual(['ask1', 'ask2', 'abort1', 'abort2'])
  })
})

describe('Eine veraltete oder fremde Antwort schaltet nichts ab', () => {
  it('nur der Gefragte kann eine Rückfrage zum laufenden Schreiben offenhalten', async () => {
    const { a, b, trace, mayDisable, panesAnswered, prepare, save } = setUp()
    const result = mayDisable(plugin, a)
    const first = await prepare(a)
    const second = await prepare(b)
    const requestId = last(a).requestId
    const prompt = { requestId, allowed: false, phase: 'save-question' } as const
    expect(v.parse(app.answerPluginLeaving.input, prompt)).toEqual(prompt)
    panesAnswered(requestId, false, a, prompt.phase)
    await vi.advanceTimersByTimeAsync(2 * QUESTION_TIMEOUT_MS)
    expect(trace).toEqual(['ask1', 'ask2', 'Arbeit', 'save1'])
    await save(a, first)
    expect(last(b).step).toEqual({ kind: 'save', first: second })
    panesAnswered(last(b).requestId, false, a, prompt.phase)
    await vi.advanceTimersByTimeAsync(QUESTION_TIMEOUT_MS)
    await expect(result).resolves.toBe(false)
    expect(trace.slice(-2)).toEqual(['abort1', 'abort2'])
    expect(vi.getTimerCount()).toBe(0)
  })

  it('nur der Gefragte darf den Dialog quittieren, ohne Antwort geht der Abbruch auch an ihn', async () => {
    const { a, b, trace, mayDisable, panesAnswered, prepare } = setUp()
    const result = mayDisable(plugin, a)
    await prepare(a)
    const request = last(b).requestId
    panesAnswered(request, false, a, 'waiting')
    panesAnswered(request, true, a, 'prepared')
    await vi.advanceTimersByTimeAsync(QUESTION_TIMEOUT_MS)
    await expect(result).resolves.toBe(false)
    expect(trace).toEqual(['ask1', 'ask2', 'abort1', 'abort2'])
    panesAnswered(request, true, b, 'prepared')
    expect(trace).toHaveLength(4)
  })

  it('eine Quittung oder das frühere Ja ersetzt keine Antwort beim Speichern', async () => {
    const { a, b, trace, mayDisable, panesAnswered, prepare } = setUp()
    const result = mayDisable(plugin, a)
    const first = await prepare(a)
    await prepare(b)
    panesAnswered(first, true, a, 'prepared')
    panesAnswered(last(a).requestId, false, a, 'waiting')
    await vi.advanceTimersByTimeAsync(QUESTION_TIMEOUT_MS)
    await expect(result).resolves.toBe(false)
    expect(trace).toEqual(['ask1', 'ask2', 'Arbeit', 'save1', 'abort1', 'abort2'])
  })

  it('ein neuer Bereich desselben Fensters erhält keine alte Frage, die anderen brechen sofort ab', async () => {
    const { a, b, trace, mayDisable, panesAnswered, prepare } = setUp()
    const result = mayDisable(plugin, a)
    const first = await prepare(a)
    panesAnswered(last(b).requestId, false, b, 'waiting')
    scopes.endScopeOf(a, 'reload')
    scopes.scopeOf(a)
    await expect(result).resolves.toBe(false)
    expect(trace).toEqual(['ask1', 'ask2', 'abort2'])
    const next = mayDisable(plugin, a)
    panesAnswered(first, true, a, 'prepared')
    panesAnswered(first, false, a)
    await tick()
    expect(trace.slice(3)).toEqual(['ask1'])
    panesAnswered(last(a).requestId, false, a)
    await expect(next).resolves.toBe(false)
  })

  it('auch der Verlust eines noch nicht gefragten Fensters hält die Runde an', async () => {
    const { a, b, c, trace, mayDisable, panesAnswered, prepare } = setUp(3)
    const result = mayDisable(plugin, a)
    await prepare(a)
    panesAnswered(last(b).requestId, false, b, 'waiting')
    scopes.endScopeOf(c)
    await expect(result).resolves.toBe(false)
    expect(trace).toEqual(['ask1', 'ask2', 'abort1', 'abort2'])
  })

  it('endet der Bereich vor der allerersten Quittung, gilt auch ein späteres Ja im zweiten Fenster nicht', async () => {
    const { a, b, trace, mayDisable, prepare } = setUp()
    const result = mayDisable(plugin, a)
    scopes.endScopeOf(a)
    await tick()
    await prepare(b)
    await expect(result).resolves.toBe(false)
    expect(trace).toEqual(['ask1', 'ask2', 'abort2'])
  })

  it('der Initiator auf der Startseite hat keinen Zuhörer, bleibt aber an seinen Bereich gebunden', async () => {
    const { b, c, trace, mayDisable, prepare } = setUp()
    const result = mayDisable(plugin, c)
    expect(c.send).not.toHaveBeenCalled()
    await prepare(b)
    scopes.endScopeOf(c)
    await expect(result).resolves.toBe(false)
    expect(trace).toEqual(['ask2', 'ask1', 'abort2', 'abort1'])
  })

  it.each([true, false])('eine Mischung aus einfachem und vorbereitetem Ja ist keine Freigabe (%s)', async (marked) => {
    const { a, b, trace, mayDisable, panesAnswered } = setUp()
    const result = mayDisable(plugin, a)
    panesAnswered(last(a).requestId, true, a, marked ? 'prepared' : undefined)
    await tick()
    panesAnswered(last(b).requestId, true, b, marked ? undefined : 'prepared')
    await expect(result).resolves.toBe(false)
    expect(trace).toContain(marked ? 'abort1' : 'abort2')
    expect(trace).not.toContain('Arbeit')
  })

  it('ein Widerruf während des Sicherns beendet den Versuch auch ohne weitere Antwort', async () => {
    const { a, b, trace, mayDisable, panesAnswered, prepare, save } = setUp()
    const result = mayDisable(plugin, a)
    const first = await prepare(a)
    await prepare(b)
    await save(a, first)
    const request = last(b).requestId
    panesAnswered(first, false, a)
    await expect(result).resolves.toBe(false)
    panesAnswered(request, true, b)
    expect(trace.slice(-3)).toEqual(['save2', 'abort1', 'abort2'])
    expect(vi.getTimerCount()).toBe(0)
  })

  it('ein fehlgeschlagener Versand hält den Abbau in den anderen Fenstern nicht auf', async () => {
    const { a, b, trace, mayDisable, prepare } = setUp()
    const result = mayDisable(plugin, a)
    b.send.mockImplementation(() => {
      throw new Error('Verbindung weg')
    })
    await prepare(a)
    await expect(result).resolves.toBe(false)
    expect(trace).toEqual(['ask1', 'abort1'])
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('Die Freigabe gilt genau einmal für den bestätigten Schalter', () => {
  it('weder ein zweiter Versuch noch eine fremde oder falsche Nummer verbraucht die Freigabe', async () => {
    const { a, b, trace, grant, commit, accept, mayDisable, panesAnswered } = setUp()
    const { round, first } = await grant()
    await expect(mayDisable(plugin, b)).resolves.toBe(false)
    panesAnswered(first, false, b)
    commit(round, b, off, accept)
    commit(round + 1, a, off, accept)
    expect(accept).not.toHaveBeenCalled()
    commit(round, a, off, accept)
    commit(round, a, off, accept)
    expect(accept).toHaveBeenCalledTimes(1)
    expect(trace.slice(-2)).toEqual(['finish1', 'finish2'])
  })

  it('wenn niemand die Freigabe einlöst, werden alle Pläne frei und ein neuer Versuch ist möglich', async () => {
    const { a, trace, grant, commit, accept } = setUp()
    const old = await grant()
    await vi.advanceTimersByTimeAsync(QUESTION_TIMEOUT_MS)
    expect(trace.slice(-2)).toEqual(['abort1', 'abort2'])
    const next = await grant()
    commit(old.round, a, off, accept)
    expect(accept).not.toHaveBeenCalled()
    commit(next.round, a, off, accept)
    expect(accept).toHaveBeenCalledTimes(1)
  })

  it('auch nach der letzten Sicherung kann das andere Fenster seine Zustimmung zurücknehmen', async () => {
    const { a, b, trace, grant, commit, accept, panesAnswered } = setUp()
    const { round, second } = await grant()
    panesAnswered(second, false, b)
    commit(round, a, off, accept)
    expect(accept).not.toHaveBeenCalled()
    expect(trace.slice(-2)).toEqual(['abort1', 'abort2'])
  })

  it.each(['Neuladen', 'Schließen', 'neues Fenster', 'anderer Schalter', 'schon aus'])(
    'Änderung vor der Annahme blockiert die Freigabe (%s)',
    async (change) => {
      const { a, b, c, pages, values, trace, grant, commit, accept } = setUp()
      const { round } = await grant()
      if (change === 'Neuladen') scopes.endScopeOf(b, 'reload')
      if (change === 'Schließen') b.close()
      if (change === 'neues Fenster') pages.push(c)
      if (change === 'anderer Schalter') values.pluginSwitches = { andere: 'off' }
      if (change === 'schon aus') values.pluginSwitches = off
      commit(round, a, off, accept)
      expect(accept).not.toHaveBeenCalled()
      expect(trace).toContain('abort1')
      expect(trace).not.toContain('finish2')
    }
  )

  const wrong: SettingValue<'pluginSwitches'>[] = [
    { probe: 'on', andere: 'on' },
    { probe: 'off' },
    { probe: 'off', andere: 'off' },
    { probe: 'off', andere: 'on', dazu: 'on' }
  ]
  it.each(wrong)('ein abweichender Wert %j entwertet den Versuch', async (value) => {
    const { a, trace, grant, commit, accept } = setUp()
    const { round } = await grant()
    commit(round, a, value, accept)
    commit(round, a, off, accept)
    expect(accept).not.toHaveBeenCalled()
    expect(trace.slice(-2)).toEqual(['abort1', 'abort2'])
  })

  it('ein Fehler beim Setzen beendet alle Pläne vor der Rückgabe des Fehlers', async () => {
    const { a, trace, grant, commit } = setUp()
    const { round } = await grant()
    expect(() =>
      commit(round, a, off, () => {
        throw new Error('Einstellung fehlt')
      })
    ).toThrow('Einstellung fehlt')
    expect(trace.slice(-2)).toEqual(['abort1', 'abort2'])
  })

  it('eine abgelehnte Einstellung und ihre verspätete Bestätigung verwerfen nichts', async () => {
    const { a, trace, grant, commit } = setUp()
    const { round } = await grant()
    const apply = vi.fn<(accepted: () => void) => void>()
    commit(round, a, off, apply)
    apply.mock.calls[0]![0]()
    expect(trace.slice(-2)).toEqual(['abort1', 'abort2'])
  })
})
