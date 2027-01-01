import { enableAutoUnmount } from '@vue/test-utils'
import { afterEach, expect, it, vi } from 'vitest'
import type { RoutineOrder, RoutineRow } from '@src/shared/remote/routines'
import { fakeComputer } from './fake-computer'
import { click, narrow, openTab, pairedPage, settle, stubResize } from './phone-page'
enableAutoUnmount(afterEach)
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
  sessionStorage.clear()
})
it('legt im offenen Projekt eine tägliche Routine an und zeigt die gespeicherte Antwort', async () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  narrow()
  stubResize()
  const computer = fakeComputer()
  Object.assign(computer.state, { inbox: true, start: true, control: true })
  const rows: RoutineRow[] = []
  vi.stubGlobal('fetch', async (path: string, init: RequestInit = {}) => {
    if (path !== '/routines') return computer.fetch(path, init)
    const { action }: RoutineOrder = JSON.parse(String(init.body))
    if (action.kind === 'save') rows.push({ id: crypto.randomUUID(), revision: 1, config: action.config, runs: [] })
    if (action.kind === 'run')
      rows[0]!.runs.push({
        id: crypto.randomUUID(),
        source: 'manual',
        agent: '',
        revision: 1,
        started: 1,
        ended: 2,
        status: 'done',
        result: 'Alles geprüft'
      })
    return Response.json({ rows, providers: ['claude-code', 'codex', 'gemini', 'ollama'] })
  })
  const page = await pairedPage()
  await openTab(page, 'Einstellungen')
  await click(page, 'Routinen')
  expect(page.text()).toContain('Noch keine Routinen')
  await click(page, 'Routine anlegen')
  await page.get('dialog input').setValue('Tagescheck')
  await page.get('dialog select').setValue('daily')
  await page.get('dialog input[type="time"]').setValue('08:15')
  const provider = page.findAll('dialog select')[1]!
  await provider.setValue('ollama')
  expect(page.get('dialog input[autocapitalize]').attributes('required')).toBeDefined()
  await page.get('dialog input[autocapitalize]').setValue('demo:1')
  await provider.setValue('codex')
  expect(page.get<HTMLInputElement>('dialog input[autocapitalize]').element.value).toBe('')
  expect(page.text()).toContain('Projektdateien lesen')
  await page.get('dialog textarea').setValue('Prüfe den Text')
  await page.get('dialog form').trigger('submit')
  await settle()
  expect(rows[0]?.config).toMatchObject({ name: 'Tagescheck', provider: 'codex', trigger: 'daily', time: '08:15' })
  await page.get('dialog [data-slot=row]').trigger('click')
  await settle()
  await click(page, 'Jetzt starten')
  expect(page.get('dialog details').text()).toContain('Alles geprüft')
})

it('zeigt den laufenden Auftrag und stoppt genau diesen Lauf', async () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  narrow()
  stubResize()
  const computer = fakeComputer()
  Object.assign(computer.state, { inbox: true, start: true, control: true })
  const run = {
    id: crypto.randomUUID(),
    source: 'daily',
    agent: '',
    revision: 2,
    started: 1,
    status: 'running'
  } as const
  const row: RoutineRow = {
    id: crypto.randomUUID(),
    revision: 2,
    config: {
      name: 'Morgenbericht',
      prompt: 'Fasse zusammen',
      input: 'Offene Punkte',
      enabled: true,
      trigger: 'daily',
      agent: '',
      time: '09:15'
    },
    runs: [run]
  }
  const actions: RoutineOrder['action'][] = []
  vi.stubGlobal('fetch', async (path: string, init: RequestInit = {}) => {
    if (path !== '/routines') return computer.fetch(path, init)
    const { action }: RoutineOrder = JSON.parse(String(init.body))
    if (action.kind === 'stop') {
      actions.push(action)
      row.runs = [{ ...run, status: 'interrupted', ended: 10 }]
    }
    return Response.json({ rows: [row] })
  })
  const page = await pairedPage()
  await openTab(page, 'Einstellungen')
  await click(page, 'Routinen')
  await page.get('dialog [data-slot=row]').trigger('click')
  await settle()
  expect(page.get('dialog [role=status]').text()).toContain('Läuft')
  await click(page, 'Lauf stoppen')
  expect(actions).toEqual([{ kind: 'stop', revision: 2, id: row.id, run: run.id }])
  expect(page.get('dialog [role=status]').text()).toContain('Unterbrochen')
})
