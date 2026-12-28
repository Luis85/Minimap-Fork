/** Eine geschlossene Datei und ein nur verdecktes Canvas-Feld sind verschiedene Fälle (oberflaechen-architektur/23). */
import { computed } from 'vue'
import { expect, it } from 'vitest'
import { single } from '@src/renderer/src/frame/layout'
import { fakeApi } from '../../../api-module'
import { file, leaveWindow } from './view.leave.testutil'

it('erkennt die gehaltene Datei im hinteren Tab bis zum Schließen', async () => {
  fakeApi()
  const { view, viewTabs, guards } = leaveWindow()
  const path = 'Skizze.canvas'
  await view.navigate({ type: 'open-tab', content: file(path) })
  const tab = viewTabs.frontTab!.id
  const pane = viewTabs.paneOfFile(path)!
  const held = computed(() => guards.heldFilePane(pane, path))
  expect(held.value).toBe(pane)
  expect(guards.heldFilePane(pane, 'andere.canvas')).toBeUndefined()
  await view.navigate({ type: 'open-tab', content: file('andere.canvas') })
  expect(viewTabs.frontTab!.id).not.toBe(tab)
  expect(held.value).toBe(pane)
  expect(await viewTabs.closeTab(tab)).toBe(true)
  expect(held.value).toBeUndefined()
})

it('folgt derselben Datei beim Umzug in einen gespeicherten Workspace mit neuem Feld', async () => {
  fakeApi()
  const { view, viewTabs, guards } = leaveWindow()
  const path = 'Plan.canvas'
  await view.navigate({ type: 'open-tab', content: file(path) })
  const before = viewTabs.paneOfFile(path)!
  const held = computed(() => guards.heldFilePane(before, path))
  expect(held.value).toBe(before)
  await viewTabs.openWorkspaceTab('w1', single('p1', file(path)))
  const after = viewTabs.paneOfFile(path)
  expect(after).toBeDefined()
  expect(after).not.toBe(before)
  expect(held.value).toBe(after)
})
