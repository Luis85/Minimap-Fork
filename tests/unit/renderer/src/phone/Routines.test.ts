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
    return Response.json({ rows })
  })
  const page = await pairedPage()
  await openTab(page, 'Einstellungen')
  await click(page, 'Routinen')
  expect(page.text()).toContain('Noch keine Routinen')
  await click(page, 'Routine anlegen')
  await page.get('dialog input').setValue('Tagescheck')
  await page.get('dialog select').setValue('daily')
  await page.get('dialog input[type="time"]').setValue('08:15')
  await page.get('dialog textarea').setValue('Prüfe den Text')
  await page.get('dialog form').trigger('submit')
  await settle()
  expect(rows[0]?.config).toMatchObject({ name: 'Tagescheck', trigger: 'daily', time: '08:15' })
  await page.get('dialog [data-slot=row]').trigger('click')
  await settle()
  await click(page, 'Jetzt starten')
  expect(page.get('dialog details').text()).toContain('Alles geprüft')
})
