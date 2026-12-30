// Eigene Checks eines Pull Requests am Handy anlegen, ändern und löschen (checks/21), gegen einen nachgestellten Rechner.
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { setLanguage } from '@src/renderer/src/composables/use-i18n'
import type { ProjectCheckView } from '@src/shared/pull-request-view'
import { remotePaths } from '@src/shared/remote'
import type { RemotePullView } from '@src/shared/remote/pulls'
import { fakeComputer } from './fake-computer'
import { click, open, pairedPage, settle } from './phone-page'

let computer: ReturnType<typeof fakeComputer>
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  computer = fakeComputer()
  Object.assign(computer.state, { pulls: true, control: true })
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
  setLanguage('de')
})

const lint: ProjectCheckView = {
  ...{ title: 'Lint', required: true, state: 'passed', category: 'Qualität', labels: ['schnell'] },
  ...{ touches: true, does: { kind: 'command', value: 'npm run lint' } }
}
const look: ProjectCheckView = {
  ...{ title: 'Export ansehen', required: true, state: 'held', manual: true, own: true, labels: ['csv'] },
  does: { kind: 'confirm', value: 'Stimmen die Umlaute?' },
  edit: { name: 'export-ansehen', revision: 'r1' }
}
async function checksTab(view: Partial<RemotePullView['view']>, done?: 'merged') {
  const row = computer.addPull({ id: 'a', number: 12, title: 'CSV-Export', ...(done && { done }) })
  const rest = { description: '', author: 'kim', assignees: [], branch: 'csv', base: 'main' }
  computer.pullViews.set('a', { row, view: { ...rest, tickets: { items: [], total: 0 }, checks: [], ...view } })
  const page = await pairedPage()
  await click(page, 'Backlog')
  await open(page)
  await click(page, 'Prüfungen')
  return page
}
const part = (page: VueWrapper, name: 'own' | 'project') => page.get(`[data-part=${name}]`)
const orders = () => computer.sent.filter(({ path }) => path === remotePaths.pullChecks).map(({ body }) => body)
const field = (page: VueWrapper, name: string) =>
  page
    .findAll('dialog label')
    .find((label) => label.text().startsWith(name))!
    .get('input,textarea')

it('trennt eigene Checks von denen des Projekts; nur eigene haben Knöpfe', async () => {
  const page = await checksTab({ projectChecks: [lint, look], checksOpen: true })
  expect(part(page, 'own').text()).toContain('Export ansehen')
  expect(part(page, 'own').text()).toContain('Entscheiden kannst du das am Rechner.')
  expect(
    part(page, 'own')
      .findAll('button')
      .map((one) => one.text())
  ).toEqual(['Ändern', 'Löschen', 'Check hinzufügen'])
  expect(part(page, 'project').text()).toContain('npm run lint')
  expect(part(page, 'project').text()).toContain('Betrifft diese Änderung')
  expect(part(page, 'project').findAll('button')).toEqual([])
})

it('legt einen Check an und sagt, dass er gepusht ist', async () => {
  const page = await checksTab({ projectChecks: [lint], checksOpen: true })
  expect(part(page, 'own').text()).toContain('Noch keine eigenen Checks.')
  await click(page, 'Check hinzufügen')
  await page.get('dialog form').trigger('submit')
  expect(page.get('dialog [role=alert]').text()).toBe('Fehlt noch.')
  expect(orders()).toEqual([])

  await page.get('dialog input[value=remote]').setValue(true)
  await field(page, 'Titel').setValue(' E2E ')
  await field(page, 'Name der Prüfung auf dem Server').setValue('E2E (Linux)')
  await field(page, 'Labels').setValue('langsam, ci, langsam')
  await page.get('dialog input[type=checkbox]').setValue(true)
  await page.get('dialog form').trigger('submit')
  await settle()
  const fields = { title: 'E2E', labels: ['langsam', 'ci'], required: true }
  expect(orders()).toEqual([
    { pull: 'a', change: { kind: 'add', fields: { ...fields, does: { kind: 'remote', value: 'E2E (Linux)' } } } }
  ])
  expect(page.find('dialog').exists()).toBe(false)
  expect(page.text()).toContain('„E2E“ gespeichert und gepusht.')
})

it('ändert mit dem gezeigten Stand; ein Nein lässt das Formular offen', async () => {
  computer.checks.answers.changed = { reason: 'changed' }
  const page = await checksTab({ projectChecks: [look], checksOpen: true })
  await click(page, 'Ändern')
  await field(page, 'Titel').setValue('Anders')
  await page.get('dialog form').trigger('submit')
  await settle()
  expect(orders()).toMatchObject([
    { change: { kind: 'edit', name: 'export-ansehen', revision: 'r1', fields: { title: 'Anders', labels: ['csv'] } } }
  ])
  expect(page.get('dialog [role=alert]').text()).toBe('Der Check wurde inzwischen geändert. Öffne ihn neu.')
  computer.checks.answers.changed = { pushed: false }
  await page.get('dialog form').trigger('submit')
  await settle()
  expect(page.text()).toContain('Committet, aber nicht gepusht')
})

it('löscht erst nach einer Rückfrage', async () => {
  const page = await checksTab({ projectChecks: [look], checksOpen: true })
  await click(page, 'Löschen')
  expect(orders()).toEqual([])
  expect(page.get('dialog').text()).toContain('„Export ansehen“ löschen?')
  await settle(1_000)
  await page.findAll('dialog button').at(-1)!.trigger('click')
  await settle()
  expect(orders()).toEqual([
    { pull: 'a', change: { kind: 'remove', name: 'export-ansehen', revision: 'r1' }, confirmed: true }
  ])
})

it('filtert nach Kategorie und Label', async () => {
  const page = await checksTab({ projectChecks: [lint, look], checksOpen: true })
  const chip = page.get('select[aria-label="Kategorie oder Label"]')
  expect(chip.findAll('option').map((one) => one.text())).toEqual(['Alle', 'csv', 'Qualität', 'schnell'])
  await chip.setValue('Qualität')
  expect(part(page, 'project').text()).toContain('Lint')
  expect(part(page, 'own').text()).toContain('Keine passenden Checks.')
})

it('nur ansehen: ohne das Recht, ohne Ordner mit dem Branch und nach dem Merge', async () => {
  const { edit: _edit, ...seen } = look
  const page = await checksTab({ projectChecks: [seen] }, 'merged')
  expect(part(page, 'own').findAll('button')).toEqual([])
  expect(part(page, 'own').text()).toContain('Abgeschlossen.')
})

it('ohne das Recht bleibt „Check hinzufügen“ fort', async () => {
  computer.state.control = false
  const page = await checksTab({ projectChecks: [lint], checksOpen: true })
  expect(part(page, 'own').findAll('button')).toEqual([])
  expect(part(page, 'own').text()).toContain('Dieses Gerät darf Checks nur ansehen.')
})
