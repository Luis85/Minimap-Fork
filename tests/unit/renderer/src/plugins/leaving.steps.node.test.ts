/** Die Nachrichten zum Abschalten gehen nacheinander an alle Fenster (oberflaechen-architektur/23). */
import { a, api, followPlugins, show } from './leaving.views.testutil'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import { useLeaveGuardsStore } from '@src/renderer/src/stores/leave-guards'
import { usePluginRegisterStore } from '@src/renderer/src/stores/plugin-register'
import { useViewStore } from '@src/renderer/src/stores/view'
import { settle, slowSave } from '../frame/leave-probe.testutil'

beforeEach(followPlugins)

const plugin = 'probe'
const ask = (requestId = 3) => api.emit('app.pluginLeaving', { plugin, requestId, step: { kind: 'ask' } })
const save = (first = 3, requestId = 4) =>
  api.emit('app.pluginLeaving', { plugin, requestId, step: { kind: 'save', first } })
const end = (kind: 'finish' | 'abort', first = 3) =>
  api.emit('app.pluginLeaving', { plugin, requestId: first, step: { kind, first } })
const answers = () => api.app.answerPluginLeaving.mock.calls.map(([given]) => given)
const prepared = { requestId: 3, allowed: true, phase: 'prepared' }
const saved = { requestId: 4, allowed: true }
const revoked = { requestId: 3, allowed: false }

async function page() {
  const view = useViewStore()
  await view.navigate({ type: 'page', kind: 'probe.a' as never })
  a.write()
  return view
}

describe('Verwerfen und Speichern warten auf die übrigen Fenster', () => {
  it.each(['abort', 'finish'] as const)('eine Seite bleibt bis zur Entscheidung sichtbar (%s)', async (result) => {
    const view = await page()
    a.respond = async (contents) => contents.map(a.discard)
    ask()
    await settle()
    expect(answers()).toEqual([prepared])
    expect(a.has()).toBe(true)
    save()
    await settle()
    expect(answers()).toEqual([prepared, saved])
    expect(a.has()).toBe(true)
    expect(view.page).toBe('probe.a')
    end(result)
    end('finish')
    await settle()
    expect(a.has()).toBe(result === 'abort')
    expect(a.log).toEqual(result === 'finish' ? ['a:discard'] : [])
    expect(view.page).toBe(result === 'abort' ? 'probe.a' : undefined)
    expect(answers()).toEqual([prepared, saved])
  })

  it('ein Aus und Ein im selben Takt widerruft das letzte Ja dauerhaft', async () => {
    await page()
    a.respond = async (contents) => contents.map(a.discard)
    const register = usePluginRegisterStore()
    ask()
    await settle()
    save()
    await settle()
    expect(answers()).toEqual([prepared, saved])
    register.setEnabled(plugin, false)
    register.setEnabled(plugin, true)
    expect(answers()).toEqual([prepared, saved, revoked])
    end('finish')
    await settle()
    expect(a.has()).toBe(true)
  })

  it('bei Abbruch im nächsten Fenster speichert das bereits gefragte nicht', async () => {
    await page()
    ask()
    await settle()
    expect(answers()).toEqual([prepared])
    end('abort')
    save()
    end('finish')
    await settle()
    expect(answers()).toEqual([prepared, { requestId: 4, allowed: false }])
    expect(a.has()).toBe(true)
    expect(a.log).toEqual([])
  })

  it('eine offene Rückfrage quittiert ihren Empfang, aber noch keine Entscheidung', async () => {
    await page()
    const reply = a.held()
    ask()
    await settle()
    a.hold().asking()
    a.hold().asking()
    expect(answers()).toEqual([{ requestId: 3, allowed: false, phase: 'waiting' }])
    end('abort')
    reply([a.discard({})])
    await settle()
    expect(answers()).toHaveLength(1)
    expect(a.has()).toBe(true)
    ask(5)
    await settle()
    reply('stay')
    await settle()
    expect(answers().at(-1)).toEqual({ requestId: 5, allowed: false })
  })

  it('ein Widerruf trotz laufender Sicherung zählt zur ersten Frage, die späte Antwort wirkt nicht', async () => {
    await page()
    const slow = slowSave(() => a.discard({}).finish!())
    a.respond = async () => [slow.decision]
    ask()
    await settle()
    save()
    await settle()
    expect(answers()).toEqual([prepared])
    a.hold().revoke()
    slow.done()
    await settle()
    expect(answers()).toEqual([prepared, revoked])
    expect(useViewStore().page).toBe('probe.a')
  })

  it('eine erneute Frage während des Schreibens gehört nur zum Schreibauftrag', async () => {
    await page()
    const slow = slowSave(() => a.discard({}).finish!())
    a.respond = async () => [slow.decision]
    ask()
    await settle()
    const hold = a.hold()
    expect(hold.signal?.aborted).toBe(false)
    save()
    await settle()
    hold.asking()
    hold.asking()
    expect(answers()).toEqual([prepared, { requestId: 4, allowed: false, phase: 'save-question' }])
    end('abort')
    expect(hold.signal?.aborted).toBe(true)
    slow.done()
    await settle()
    expect(answers()).toHaveLength(2)
    expect(useViewStore().page).toBe('probe.a')
  })

  it('falsche Nummer, fremde Erweiterung und zweite Runde erben die Antwort nicht', async () => {
    await page()
    a.respond = async (contents) => contents.map(a.discard)
    ask()
    await settle()
    save(2, 6)
    api.emit('app.pluginLeaving', { requestId: 7, plugin: 'andere', step: { kind: 'save', first: 3 } })
    ask(8)
    end('finish', 2)
    expect(answers().slice(1)).toEqual([6, 7, 8].map((requestId) => ({ requestId, allowed: false })))
    expect(a.has()).toBe(true)
    save()
    await settle()
    end('finish')
    await settle()
    expect(a.has()).toBe(false)
  })
})

describe('Der Stand der alten Wächter zählt bis zum Schluss', () => {
  it.each(['Feld', 'Seite'])('eine neue Eingabe nach dem letzten Ja widerruft es sofort (%s)', async (where) => {
    const guards = useLeaveGuardsStore()
    const state = ref('entwurf')
    const protects = () => ({ state: state.value })
    const finish = vi.fn()
    const prepare = async () => ({ finish })
    if (where === 'Seite') {
      await useViewStore().navigate({ type: 'page', kind: 'tafel' as never })
      guards.guardPage(async () => true, protects, prepare)
    } else {
      await show('a.probe')
      guards.registerLeaveGuard(useViewStore().panes[0]!.id, async () => true, protects, prepare)
    }
    ask()
    await settle()
    expect(answers().at(-1)).toEqual(prepared)
    save()
    await settle()
    expect(answers().at(-1)).toEqual(saved)
    state.value = 'Später'
    expect(answers().at(-1)).toEqual(revoked)
    end('finish')
    await settle()
    expect(finish).not.toHaveBeenCalled()
  })

  it('eine beim Warten neu schmutzige Seite bleibt auch ohne frühere Frage stehen', async () => {
    const dirty = ref(false)
    ask()
    await settle()
    expect(answers()).toEqual([prepared])
    await useViewStore().navigate({ type: 'page', kind: 'tafel' as never })
    useLeaveGuardsStore().guardPage(
      async () => true,
      () => dirty.value
    )
    dirty.value = true
    save()
    await settle()
    expect(answers().at(-1)).toEqual({ requestId: 4, allowed: false })
    expect(useViewStore().page).toBe('tafel')
  })
})
