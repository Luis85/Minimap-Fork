/**
 * Die Seite „Kosten“ (kosten/06) mit der Fake-API: Kopf, Summe mit Einordnung, Features,
 * „Ohne Ticket“, teuerste Sessions, Aufschlüsselungen, leerer Zeitraum, Preise und CSV.
 */
import { flushPromises, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import CostsPage from '@src/renderer/src/components/costs/CostsPage.vue'
import { TOOL_DETAIL_RETENTION_MS } from '@src/shared/costs/tool-details'
import { contract } from '@src/shared/contract'
import type { CostData } from '@src/shared/costs/cost-data'
import { useDialogsStore } from '@src/renderer/src/stores/dialogs'
import { useSessionsStore } from '@src/renderer/src/stores/sessions'
import { useSessionPanesStore } from '@src/renderer/src/stores/session-panes'
import { useViewStore } from '@src/renderer/src/stores/view'
import { sid } from '@tests/fakes/session-id'
import { folderData, teamFolderData } from '@tests/fakes/cost-folder'
import { session } from '@tests/unit/builders'
import { createFakeApi } from '@tests/unit/fake-api'
import { mountWithApp } from '@tests/unit/mount'

const mounted: VueWrapper[] = []
afterEach(() => {
  for (const wrapper of mounted.splice(0)) wrapper.unmount()
})

const plain = (text: string) =>
  text
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

async function mountPage(data: CostData = folderData(), language: 'de' | 'en' = 'de') {
  const api = createFakeApi()
  api.answer(contract.costs.watch, () => undefined)
  api.answer(contract.costs.snapshot, () => data)
  const result = mountWithApp(CostsPage, { api, attach: true, language })
  mounted.push(result.wrapper)
  await flushPromises()
  return result
}

describe('Seite „Kosten“ (kosten/06)', () => {
  it('zeigt Kopf, Metazeile und Summe mit sichtbarer Einordnung', async () => {
    const { wrapper } = await mountPage()
    expect(wrapper.get('h1').text()).toBe('Kosten')
    expect(document.activeElement).toBe(wrapper.get('h1').element)
    expect(wrapper.get('.back-link').text()).toBe('Sessions')
    expect(wrapper.findAll('.meta > :not([aria-hidden])').map((one) => one.text())).toEqual([
      '.scratch/',
      'letzte 30 Tage',
      'Sessions dieses Rechners'
    ])
    const sum = plain(wrapper.get('.cost-sum').text())
    expect(sum).toContain('10,90 $ + unbekannt geschätzt')
    expect(sum).toContain('12,00 $ gemeldet')
    expect(sum).toContain('14 Werkzeugaufrufe davon 1 fehlgeschlagen')
    expect(sum).toContain('Geschätzt nach API-Preisen')
    expect(sum).toContain('Ohne 500.000 Tokens von claude-neu-1: Preis unbekannt. Preis eintragen')
    expect(sum).not.toContain('0,00 $')
  })

  it('zeigt Features mit Anteil, nach Epic gruppiert, und die teuersten Sessions', async () => {
    const { wrapper } = await mountPage()
    const features = wrapper.findAll('.cost-features .cost-row strong').map((one) => one.text())
    expect(features).toEqual(['Kosten und Analytics', 'Workflow-Board'])
    expect(plain(wrapper.get('.cost-features .cost-row').text())).toContain('100 % des Ordners')
    await wrapper.get('[data-cost-group-epics]').trigger('click')
    expect(wrapper.get('[data-cost-group-epics]').attributes('aria-pressed')).toBe('true')
    expect(wrapper.findAll('.cost-features section.epic').map((one) => one.attributes('aria-label'))).toEqual([
      'Analytics',
      'Ohne Epic'
    ])
    const top = wrapper.findAll('.cost-top tbody tr').map((row) => row.find('td').text())
    expect(top).toEqual(['a', 'b', 'c'])
    const types = wrapper.get('[data-cost-breakdown="ticketType"]')
    expect(plain(types.text())).toContain('Bau-Ticket')
    expect(types.text()).toContain('Eine Session an Tickets mehrerer Typen zählt bei jedem Typ.')
    expect(wrapper.find('[data-cost-breakdown="tool"]').text()).toContain('Read')
  })

  it('zeigt „Ohne Ticket“ abgesetzt, wenn dort Sessions im Zeitraum liegen', async () => {
    const { wrapper } = await mountPage()
    expect(wrapper.find('.cost-features .apart').exists()).toBe(false)
    await wrapper.findAll('.cost-range button').at(2)!.trigger('click')
    expect(wrapper.get('.cost-features .apart strong').text()).toBe('Ohne Ticket')
  })

  it('zeigt einen leeren Zeitraum mit letztem aktiven Tag und „Alles anzeigen“; der Fokus bleibt', async () => {
    const data = folderData()
    data.today = '2027-03-01'
    const { wrapper } = await mountPage(data)
    const week = wrapper.findAll('.cost-range button').at(0)!
    ;(week.element as HTMLElement).focus()
    await week.trigger('click')
    const empty = wrapper.get('.cost-empty')
    expect(empty.get('strong').text()).toBe('Keine Tokens in den letzten 7 Tagen')
    expect(plain(empty.text())).toContain('Zuletzt aktiv am 18. Dezember 2026.')
    expect(empty.get('button').text()).toBe('Alles anzeigen')
    expect(document.activeElement).toBe(week.element)
    expect(wrapper.find('[data-cost-csv]').exists()).toBe(false)
    await wrapper.get('.cost-empty button').trigger('click')
    expect(wrapper.find('.cost-sum').exists()).toBe(true)
  })

  it('behält Fokus und Stand bei einem neuen Stand und meldet sich beim Verlassen ab', async () => {
    const { wrapper, api } = await mountPage()
    const toggle = wrapper.get('[data-cost-group-epics]')
    ;(toggle.element as HTMLElement).focus()
    api.emit('costs.changed', { ...folderData(), revision: 5 })
    await flushPromises()
    expect(document.activeElement).toBe(toggle.element)
    wrapper.unmount()
    mounted.splice(0)
    expect(api.costs.unwatch).toHaveBeenCalledTimes(1)
  })

  it('öffnet den Preisdialog aus 08, mit dem Modell über „Preis eintragen“', async () => {
    const { wrapper } = await mountPage()
    const dialogs = useDialogsStore()
    await wrapper.get('[data-cost-prices]').trigger('click')
    expect(dialogs.open).toEqual({ kind: 'cost-prices' })
    dialogs.close()
    await wrapper.get('.cost-basis .enter-price').trigger('click')
    expect(dialogs.open).toEqual({ kind: 'cost-prices', model: 'claude-neu-1' })
  })

  it('exportiert den Zeitraum als CSV und sagt ruhig, dass es gespeichert ist', async () => {
    const { wrapper, api } = await mountPage()
    api.answer(contract.costs.exportCsv, () => ({ kind: 'saved' }))
    await wrapper.get('[data-cost-csv]').trigger('click')
    await flushPromises()
    const [request] = vi.mocked(api.costs.exportCsv).mock.calls[0]!
    expect(request.suggestedName).toBe('kosten-2026-12-19.csv')
    expect(request.text.split('\r\n')).toHaveLength(5)
    expect(wrapper.get('[data-cost-status="export"]').text()).toBe('CSV gespeichert.')
  })

  it('öffnet eine Session, die die Session-Liste kennt', async () => {
    const { wrapper } = await mountPage()
    useSessionsStore().sessions = [session({ id: 'a', title: 'Kosten bauen' })]
    await flushPromises()
    const open = vi.spyOn(useSessionPanesStore(), 'openSession').mockResolvedValue()
    const buttons = wrapper.findAll('[data-cost-open-session]')
    expect(buttons).toHaveLength(1)
    await buttons[0]!.trigger('click')
    expect(open).toHaveBeenCalledWith(expect.objectContaining({ id: 'a' }))
  })

  it('zeigt ruhige Hinweise zum Kostenbuch und spricht Englisch', async () => {
    const { wrapper } = await mountPage(folderData({ book: { state: 'newer' } }), 'en')
    expect(wrapper.get('h1').text()).toBe('Costs')
    expect(wrapper.get('[data-cost-notice="bookNewer"]').text()).toContain('newer version of Minimap')
    expect(wrapper.get('[data-cost-csv]').text()).toBe('Export CSV')
  })

  it('speichert nur auf Klick für das Team und sagt ruhig, wo; ohne andere Rechner keine Wahl (kosten/09)', async () => {
    const { wrapper, api } = await mountPage()
    expect(wrapper.find('[data-cost-people]').exists()).toBe(false)
    expect(api.costs.saveTeamSnapshot).not.toHaveBeenCalled()
    await wrapper.get('[data-cost-share]').trigger('click')
    await flushPromises()
    expect(api.costs.saveTeamSnapshot).toHaveBeenCalledTimes(1)
    expect(wrapper.get('[data-cost-status="team"]').text()).toBe(
      'Für das Team gespeichert unter .minimap/usage/rechner.json. Mit Git teilen, damit andere es sehen.'
    )
    api.answer(contract.costs.saveTeamSnapshot, () => ({ kind: 'failed', reason: 'denied' }))
    await wrapper.get('[data-cost-share]').trigger('click')
    await flushPromises()
    expect(wrapper.get('[data-cost-status="team"]').text()).toBe('Keine Rechte am Ordner .minimap/usage.')
  })

  it('nennt neben „Für das Team speichern“ die Bezeichnung und öffnet „Bezeichnung ändern“ (kosten/09)', async () => {
    const { wrapper } = await mountPage()
    const button = wrapper.get('[data-cost-machine]')
    expect(button.text()).toBe('Rechner')
    expect(button.attributes('aria-label')).toBe('Bezeichnung ändern, jetzt „Rechner“')
    await button.trigger('click')
    expect(useDialogsStore().open).toEqual({ kind: 'cost-machine' })
  })

  it('führt im Team die Sessions anderer Rechner mit, ohne doppelt zu zählen, auch auf der Ticketseite (kosten/09)', async () => {
    const { wrapper } = await mountPage(teamFolderData())
    const people = wrapper.get('[data-cost-people]')
    expect(people.findAll('button').map((one) => [one.text(), one.attributes('aria-pressed')])).toEqual([
      ['Nur ich', 'true'],
      ['Team', 'false']
    ])
    expect(plain(wrapper.get('.cost-sum').text())).toContain('10,90 $ + unbekannt geschätzt')
    await people.findAll('button')[1]!.trigger('click')
    expect(plain(wrapper.get('.cost-sum').text())).toContain('24,90 $ + unbekannt geschätzt')
    expect(plain(wrapper.get('.cost-sum').text())).toContain('6 geänderte Dateien')
    expect(wrapper.findAll('.cost-top tbody tr').map((row) => row.find('td').text())[0]).toBe('t')
    expect(wrapper.get('.meta').text()).toContain('Sessions des Teams (2 Rechner)')
    await useViewStore().navigate({ type: 'costs', scope: { kind: 'ticket', id: 'kosten/06.md' } })
    await flushPromises()
    expect(wrapper.get('[data-cost-people] [aria-pressed="true"]').text()).toBe('Team')
    expect(plain(wrapper.get('.cost-sum').text())).toContain('3 Sessions')
  })

  it('spricht im Team Englisch (kosten/09)', async () => {
    const { wrapper } = await mountPage(teamFolderData(), 'en')
    expect(wrapper.get('[data-cost-share]').text()).toBe('Save for the team')
    await wrapper.get('[data-cost-people]').findAll('button')[1]!.trigger('click')
    expect(wrapper.get('[data-cost-people]').text()).toContain('Only me')
    expect(wrapper.get('.meta').text()).toContain('Team sessions (2 computers)')
  })
})

describe('Lokale Werkzeuganalyse (kosten/26)', () => {
  const stat = {
    sessionId: sid('native'),
    provider: 'codex',
    day: '2027-03-01',
    name: 'mcp__minimap__read',
    calls: 2,
    failed: 1,
    succeeded: 1,
    timed: 2,
    durationMs: 200
  }
  it('bleibt ohne Tokens erreichbar und filtert Verlauf, Gruppe, Session und Zeitraum', async () => {
    const { wrapper } = await mountPage(
      folderData({
        today: stat.day,
        toolStats: [
          stat,
          { ...stat, sessionId: sid('other'), name: 'Read', day: '2027-02-20' },
          { ...stat, name: 'mcp__docs__read', day: '' }
        ]
      })
    )
    expect(wrapper.find('.cost-empty').exists()).toBe(true)
    const panel = wrapper.get('.tool-analysis')
    await panel.get('h2 button').trigger('click')
    const compare = () => panel.get('table[aria-label="Aufrufe nach Werkzeug"]')
    const trend = () => panel.get('table[aria-label="Tagesverlauf"]')
    expect(compare().text()).toContain('Read')
    expect(compare().text()).not.toContain('mcp__docs')
    expect(trend().text()).toContain('20. Februar')
    await compare().get('button').trigger('click')
    expect(trend().findAll('tbody tr')).toHaveLength(2)
    await panel.get('select').setValue('other')
    expect(compare().text()).not.toContain('minimap')
    expect(trend().text()).toContain('20. Februar')
    await wrapper.findAll('.cost-range button')[0]!.trigger('click')
    expect(plain(trend().text())).toContain('50 %')
    expect(trend().text()).toContain('100 ms')
    await wrapper.get('.cost-empty button').trigger('click')
    await panel.findAll('.segmented button')[2]!.trigger('click')
    expect(compare().text()).toContain('mcp__docs')
    expect(compare().text()).not.toContain('mcp__minimap')
    expect(trend().text()).toContain('Ohne Datum')
  })
  it('benennt fehlende lokale Daten auf Englisch und blendet die Analyse im Team aus', async () => {
    const { wrapper } = await mountPage(teamFolderData(), 'en')
    await wrapper.get('.tool-analysis h2 button').trigger('click')
    expect(wrapper.get('.tool-analysis').text()).toContain('No local tool calls')
    await wrapper.get('[data-cost-people]').findAll('button')[1]!.trigger('click')
    expect(wrapper.find('.tool-analysis').exists()).toBe(false)
  })
})

describe('Lokale Aufrufvorschauen', () => {
  it('fragt erst beim Öffnen, startet nur auf Klick und zeigt den maskierten Text erst nach Auswahl', async () => {
    const at = Date.now()
    const today = new Date(at).toISOString().slice(0, 10)
    const { wrapper, api } = await mountPage(folderData({ today, timeZone: 'UTC' }), 'en')
    const call = {
      sessionId: sid('a'),
      provider: 'codex',
      name: 'Read',
      at,
      id: 'first',
      status: 'succeeded' as const,
      input: '<b>masked</b>',
      result: 'sample output'
    }
    expect(api.costs.toolDetails).not.toHaveBeenCalled()
    const toggle = wrapper.get('.tool-analysis h2 button')
    await toggle.trigger('click')
    await flushPromises()
    expect(api.costs.setToolDetails).not.toHaveBeenCalled()
    const panel = wrapper.get('.tool-details')
    expect(panel.text()).toContain('Recording off')
    expect(panel.text()).toContain('Masking may leave sensitive content visible')
    api.answer(contract.costs.setToolDetails, ({ enabled }) => ({
      enabled,
      calls: enabled ? [call, { ...call, at: at - 8 * 86400000, id: 'expired' }] : []
    }))
    await panel.get('[data-tool-record]').trigger('click')
    await flushPromises()
    expect(api.costs.setToolDetails).toHaveBeenCalledWith({ enabled: true })
    expect(panel.findAll('.call')).toHaveLength(1)
    expect(panel.html()).not.toContain('masked')
    await panel.get('.call').trigger('click')
    expect(panel.get('pre').text()).toBe(call.input)
    expect(panel.find('b').exists()).toBe(false)
    expect(panel.text()).toContain('sample output')
    await wrapper.findAll('.tool-analysis .segmented button')[1]!.trigger('click')
    expect(panel.text()).toContain('No saved calls')
    await wrapper.findAll('.tool-analysis .segmented button')[0]!.trigger('click')
    expect(panel.text()).not.toContain('sample output')
    await panel.get('[data-tool-record]').trigger('click')
    await flushPromises()
    expect(api.costs.setToolDetails).toHaveBeenLastCalledWith({ enabled: false })
    expect(panel.find('.call').exists()).toBe(false)
    await toggle.trigger('click')
    expect(wrapper.find('.tool-details').exists()).toBe(false)
  })

  it('entfernt eine offene Vorschau beim Fristablauf auch ohne Aktualisieren', async () => {
    const { wrapper, api } = await mountPage()
    await wrapper.findAll('.cost-range button')[2]!.trigger('click')
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] })
    try {
      const at = Date.now() - TOOL_DETAIL_RETENTION_MS + 1000
      api.answer(contract.costs.toolDetails, () => ({
        enabled: true,
        calls: [
          {
            sessionId: sid('a'),
            provider: 'codex',
            name: 'Read',
            at,
            id: 'last',
            status: 'open',
            input: 'Vorschauinhalt'
          }
        ]
      }))
      await wrapper.get('.tool-analysis h2 button').trigger('click')
      await flushPromises()
      const panel = wrapper.get('.tool-details')
      await panel.get('.call').trigger('click')
      expect(panel.text()).toContain('Vorschauinhalt')
      await vi.advanceTimersByTimeAsync(1000)
      expect(panel.text()).not.toContain('Vorschauinhalt')
      expect(panel.find('.call').exists()).toBe(false)
    } finally {
      vi.useRealTimers()
    }
  })

  it('meldet Fehler ohne Inhalte und prüft auf erneuten Klick nur den Status', async () => {
    const { wrapper, api } = await mountPage()
    api.answer(contract.costs.toolDetails, () => Promise.reject(new Error('private')))
    await wrapper.get('.tool-analysis h2 button').trigger('click')
    await flushPromises()
    const panel = wrapper.get('.tool-details')
    expect(panel.get('[role="alert"]').text()).toContain('nicht geladen')
    expect(panel.text()).not.toContain('private')
    api.answer(contract.costs.toolDetails, () => ({ enabled: false, calls: [] }))
    await panel.get('button').trigger('click')
    await flushPromises()
    api.answer(contract.costs.setToolDetails, () => Promise.reject(new Error('private')))
    await panel.get('[data-tool-record]').trigger('click')
    await flushPromises()
    expect(panel.get('[role="alert"]').text()).toContain('nicht bestätigt')
    await panel.get('button').trigger('click')
    await flushPromises()
    expect(panel.text()).toContain('Speicherung aus')
    expect(api.costs.setToolDetails).toHaveBeenCalledTimes(1)
  })
})

it('setzt die technische Frist je Umgebung unabhängig von der Vorschaufreigabe', async () => {
  const { wrapper, api } = await mountPage(folderData({ callRetentionDays: 90 }), 'en')
  api.answer(contract.costs.setCallRetention, () => true)
  await wrapper.get('.tool-analysis h2 button').trigger('click')
  await flushPromises()
  const form = wrapper.get('.cost-retention')
  expect(form.get('input[type="number"]').element).toHaveProperty('value', '90')
  await form.get('input[type="checkbox"]').setValue(true)
  await form.trigger('submit')
  await flushPromises()
  expect(api.costs.setCallRetention).toHaveBeenCalledWith({ days: 'all' })
  expect(api.costs.setToolDetails).not.toHaveBeenCalled()
  expect(form.text()).toContain('Saved')
})
