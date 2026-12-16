import { flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import SystemMonitorPage from '@src/renderer/src/components/system-monitor/SystemMonitorPage.vue'
import { mountWithApp } from '@tests/unit/mount'
import { sampleAppProcesses } from '@tests/fakes/process-metrics'
import { tid } from '@tests/fakes/terminal-id'
import type { MonitoredTerminal } from '@src/shared/system-monitor/snapshot'

const none = { state: 'none' } as const

let unmount: (() => void) | undefined
afterEach(() => {
  unmount?.()
  unmount = undefined
  setVisibility('visible')
})

function setVisibility(state: DocumentVisibilityState): void {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state })
  document.dispatchEvent(new Event('visibilitychange'))
}

function mountPage(props: { hidden?: boolean } = {}, language: 'de' | 'en' = 'de') {
  const mounted = mountWithApp(SystemMonitorPage, { props, language })
  unmount = () => mounted.wrapper.unmount()
  return mounted
}

const cellsOf = (row: { findAll(selector: string): { text(): string }[] }) =>
  row.findAll('th, td').map((cell) => cell.text())

describe('Seite „Systemmonitor“ (systemmonitor/01)', () => {
  it('misst erst nach dem Abo und zeigt bis zum ersten Stand „Messe …“', async () => {
    const { wrapper, api } = mountPage()
    await flushPromises()
    expect(api.monitor.watch).toHaveBeenCalledTimes(1)
    expect(wrapper.get('[role="status"]').text()).toBe('Messe …')
    expect(wrapper.find('table').exists()).toBe(false)
  })

  it('zeigt eine echte Tabelle mit Spaltenköpfen, je Prozess eine Zeile mit Art und Werten als Wort', async () => {
    const { wrapper, api } = mountPage()
    api.emit('monitor.snapshot', { app: sampleAppProcesses(), terminals: [], claudeCode: none })
    await flushPromises()
    const heads = wrapper.findAll('thead th')
    expect(heads.map((head) => head.attributes('scope'))).toEqual(Array(6).fill('col'))
    expect(heads.map((head) => head.text())).toEqual(['Prozess', 'Art', 'PID', 'CPU', 'Speicher', 'Verlauf 60 s'])
    expect(wrapper.get('caption').text()).toBe('Prozesse von Minimap')
    const rows = wrapper.findAll('tbody tr')
    expect(rows.map((row) => row.get('th').attributes('scope'))).toEqual(['row', 'row', 'row'])
    expect(cellsOf(rows[1]!)).toEqual(['nordlicht', 'Fenster', '101', '3,3 %', '240 MB', ''])
    expect(rows[0]!.get('svg').attributes('aria-label')).toBe('CPU in den letzten 60 s, höchstens 1,5 %')
    expect(wrapper.get('.total').text()).toBe('Zusammen: 5,3 % CPU, 510 MB Speicher')
  })

  it('bewertet nichts mit Farbe: keine Klasse und kein Stil für Status an Zeilen oder Zellen', async () => {
    const { wrapper, api } = mountPage()
    api.emit('monitor.snapshot', { app: sampleAppProcesses(), terminals: [], claudeCode: none })
    await flushPromises()
    for (const cell of wrapper.findAll('tbody tr, tbody th, tbody td')) {
      expect(cell.attributes('style')).toBeUndefined()
      expect(cell.classes().filter((name) => /amber|red|green|blue|warn|high|status/.test(name))).toEqual([])
    }
  })

  it('die Tabelle ist mit der Tastatur erreichbar und benannt, damit sie ohne Maus rollt', async () => {
    const { wrapper } = mountPage()
    const region = wrapper.get('[role="region"]')
    expect(region.attributes('tabindex')).toBe('0')
    expect(region.attributes('aria-label')).toBe('Tabelle der Prozesse')
  })

  it('verborgenes Fenster: abmelden; wieder sichtbar: neu abonnieren', async () => {
    const { api } = mountPage()
    await flushPromises()
    setVisibility('hidden')
    expect(api.monitor.unwatch).toHaveBeenCalledTimes(1)
    setVisibility('visible')
    expect(api.monitor.watch).toHaveBeenCalledTimes(2)
  })

  it('verdeckt unter einem Vollbild: kein Abo; Seite zu: abmelden', async () => {
    const { wrapper, api } = mountPage({ hidden: true })
    await flushPromises()
    expect(api.monitor.watch).not.toHaveBeenCalled()
    await wrapper.setProps({ hidden: false })
    expect(api.monitor.watch).toHaveBeenCalledTimes(1)
    wrapper.unmount()
    unmount = undefined
    expect(api.monitor.unwatch).toHaveBeenCalledTimes(1)
  })

  it('Englisch', async () => {
    const { wrapper, api } = mountPage({}, 'en')
    api.emit('monitor.snapshot', { app: sampleAppProcesses(), terminals: [], claudeCode: none })
    await flushPromises()
    expect(wrapper.get('h1').text()).toBe('System monitor')
    expect(cellsOf(wrapper.findAll('tbody tr')[0]!).slice(0, 4)).toEqual([
      'Main process',
      'Main process',
      '100',
      '1.5%'
    ])
  })
})

describe('Seite „Systemmonitor“: Terminals (systemmonitor/02)', () => {
  const terminals: MonitoredTerminal[] = [
    {
      terminalId: tid(1),
      kind: 'shell',
      folder: { name: 'repo', path: '/p/repo' },
      label: 'zsh',
      processes: [{ pid: 300, command: 'npm run dev', cpuPercent: 2, memoryBytes: 60 * 1024 * 1024 }]
    },
    // Windows ohne terminal/75.
    {
      terminalId: tid(2),
      kind: 'direct',
      folder: { name: 'repo', path: '/p/repo' },
      processes: [{ pid: 301, command: 'node.exe' }]
    }
  ]

  it('je Ordner die Terminals und ihre Prozesse; Werte, die fehlen, als „nicht verfügbar“', async () => {
    const { wrapper, api } = mountPage()
    api.emit('monitor.snapshot', { app: [], terminals, claudeCode: none })
    await flushPromises()
    const table = wrapper.get('.terminals-table')
    expect(table.get('tbody th[scope="rowgroup"]').text()).toBe('repo')
    const rows = table.findAll('tbody tr').map(cellsOf)
    expect(rows).toContainEqual(['npm run dev', 'Shell', '300', '2,0\u00a0%', '60 MB', ''])
    expect(rows).toContainEqual(['node.exe', 'Agent direkt', '301', 'nicht verfügbar', 'nicht verfügbar', ''])
  })

  it('„Zeigen“ fragt den Hauptprozess nach dem Terminal; kein Knopf beendet etwas', async () => {
    const { wrapper, api } = mountPage()
    api.emit('monitor.snapshot', { app: [], terminals, claudeCode: none })
    await flushPromises()
    const buttons = wrapper.findAll('.terminals-table button')
    expect(buttons.map((button) => button.text())).toEqual(['Zeigen', 'Zeigen'])
    expect(buttons[0]!.attributes('aria-label')).toBe('zsh zeigen')
    await buttons[1]!.trigger('click')
    expect(api.monitor.show).toHaveBeenCalledWith({ terminalId: tid(2) })
  })

  it('ohne Terminal ein ruhiger Satz statt einer leeren Tabelle', async () => {
    const { wrapper, api } = mountPage()
    api.emit('monitor.snapshot', { app: sampleAppProcesses(), terminals: [], claudeCode: none })
    await flushPromises()
    expect(wrapper.find('.terminals-table').exists()).toBe(false)
    expect(wrapper.get('.terminals-none').text()).toBe('Kein Terminal offen.')
  })
})
