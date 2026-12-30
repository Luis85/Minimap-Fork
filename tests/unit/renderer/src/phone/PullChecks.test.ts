// Eigene Checks eines Pull Requests am Handy anlegen, ändern und löschen (checks/21), gegen einen nachgestellten Rechner.
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { setLanguage } from '@src/renderer/src/composables/use-i18n'
import type { ProjectCheckView } from '@src/shared/pull-request-view'
import { remotePaths } from '@src/shared/remote'
import { checkDocumentPath } from '@src/shared/remote/checks'
import type { RemotePullView } from '@src/shared/remote/pulls'
import { grantRequest } from '@tests/support/grant-request'
import { GUARD_MS } from '@src/renderer/src/phone/composables/use-tap-guard'
import { remoteCheck } from './fake-checks'
import { fakeComputer } from './fake-computer'
import { button, click, open, pairedPage, settle } from './phone-page'

const PROJECT = '72735b70-acda-4680-820c-de02ba3f46b4'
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
  computer.pullViews.set('a', {
    row,
    projectId: PROJECT,
    view: { ...rest, tickets: { items: [], total: 0 }, checks: [], ...view }
  })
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
  expect(
    part(page, 'own')
      .findAll('button')
      .map((one) => one.text())
  ).toEqual(['Beurteilen', 'Ändern', 'Löschen', 'Check hinzufügen'])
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

describe('ein eigener Check öffnet sich aus der Arbeit (checks/23)', () => {
  const said = (page: VueWrapper) => page.findAll('.screen').at(-1)!.text()
  const checkOrders = () => computer.sent.filter(({ path }) => path === remotePaths.checks).map(({ body }) => body)
  const mine = (part: Parameters<typeof remoteCheck>[0] = {}) => {
    const check = remoteCheck({ name: 'export-ansehen', title: 'Export ansehen', on: [], events: [], ...part })
    computer.checks.ofPull.set('a', { project: PROJECT, checks: [check] })
    return check
  }

  it('freigeben und starten, ohne Automatik; „Zurück“ führt zu den Prüfungen', async () => {
    const command: ProjectCheckView = { ...look, state: 'approval', does: { kind: 'command', value: 'npm run e2e' } }
    const { workflow } = mine({ approval: 'missing' })
    computer.checks.contents.set('export-ansehen', { content: grantRequest({ workflow }) })
    const page = await checksTab({ projectChecks: [lint, command], checksOpen: true })
    await click(page, 'Freigeben')
    expect(said(page)).toContain('Noch nicht freigegeben')
    expect(page.find('[data-slot=automatic]').exists()).toBe(false)
    expect(said(page)).not.toContain('Mit Agent ändern')

    await click(page, 'Inhalt prüfen')
    await click(page, 'Freigeben')
    await vi.advanceTimersByTimeAsync(GUARD_MS)
    await click(page, 'Ja, freigeben')
    const base = { project: PROJECT, pull: 'a', name: 'export-ansehen', version: '2' }
    expect(checkOrders()).toEqual([{ ...base, order: 'approve', confirmed: true, seen: expect.any(String) }])
    await click(page, 'Jetzt starten')
    expect(checkOrders().at(-1)).toEqual({ ...base, order: 'run' })
    expect(said(page)).toContain('Läuft')

    await click(page, 'Zurück')
    expect(part(page, 'own').text()).toContain('Export ansehen')
  })

  it('beurteilen gilt dem Lauf dieser Arbeit', async () => {
    mine({ confirm: 'Stimmen die Umlaute?', asks: [{ run: 'r1' }] })
    const page = await checksTab({ projectChecks: [look], checksOpen: true })
    await click(page, 'Beurteilen')
    expect(said(page)).toContain('Stimmen die Umlaute?')
    await click(page, 'Bestanden')
    await vi.advanceTimersByTimeAsync(GUARD_MS)
    await click(page, 'Bestanden')
    expect(checkOrders()).toMatchObject([{ pull: 'a', order: 'judge', verdict: { run: 'r1', passed: true } }])
  })

  it('was woanders läuft oder zum Projekt gehört, öffnet sich hier nicht', async () => {
    const remote: ProjectCheckView = { ...look, remote: 'E2E', does: { kind: 'remote', value: 'E2E' } }
    const page = await checksTab({ projectChecks: [lint, remote], checksOpen: true })
    expect(part(page, 'project').findAll('button')).toEqual([])
    expect(() => button(page, 'Öffnen')).toThrow('Kein Knopf')
  })
})

describe('ein Dokument lesen und annehmen (checks/24)', () => {
  const COMMIT = 'c'.repeat(40)
  const said = (page: VueWrapper) => page.findAll('.screen').at(-1)!.text()
  const decisions = () => computer.sent.filter(({ path }) => path === remotePaths.checks).map(({ body }) => body)
  const done: ProjectCheckView = {
    ...{ title: 'Definition of Done', required: true, state: 'held', manual: true },
    ...{ does: { kind: 'document', value: 'FERTIG.md' }, document: { name: 'fertig', commit: COMMIT } }
  }
  const content = {
    title: 'Definition of Done',
    path: 'FERTIG.md',
    text: '# Regeln\n\n- Tests sind grün.',
    version: '2'
  }
  const has = (more: object = {}, pull?: string) =>
    computer.checks.documents.set(checkDocumentPath(PROJECT, 'fertig', COMMIT, pull), {
      document: { ...content, ...more }
    })

  it('ein Dokument des Projekts öffnet sich an der Arbeit; am Ende genügt ein Tipp', async () => {
    has()
    const page = await checksTab({ projectChecks: [done, lint], checksOpen: true })
    expect(part(page, 'project').text()).toContain('Wartet auf dich')
    await click(page, 'Lesen')
    expect(page.findAll('.screen').at(-1)!.find('li').text()).toBe('Tests sind grün.')
    expect(said(page)).toContain('Stand ccccccc')
    await page.get('[data-slot=decide] textarea').setValue(' Passt. ')
    await click(page, 'Akzeptieren')
    expect(decisions()).toEqual([
      {
        ...{ project: PROJECT, name: 'fertig', version: '2', order: 'decide' },
        decision: { commit: COMMIT, passed: true, note: 'Passt.' }
      }
    ])
    // Danach stehen wieder die Prüfungen da.
    expect(part(page, 'project').text()).toContain('Definition of Done')
  })

  it('ein eigenes nennt seine Arbeit mit; schon entschieden, lässt es sich neu entscheiden', async () => {
    has({ decided: { passed: true, at: 1 } }, 'a')
    const own: ProjectCheckView = { ...done, own: true, state: 'passed', edit: { name: 'fertig', revision: 'r1' } }
    const page = await checksTab({ projectChecks: [own], checksOpen: true })
    expect(part(page, 'own').text()).toContain('Akzeptiert')
    await click(page, 'Öffnen')
    expect(said(page)).toContain('Für diesen Stand akzeptiert')
    expect(() => button(page, 'Ablehnen')).toThrow('Kein Knopf')
    await click(page, 'Neu entscheiden')
    await click(page, 'Ablehnen')
    expect(decisions()).toMatchObject([{ pull: 'a', order: 'decide', decision: { passed: false } }])
  })

  it('galt es nicht, bleibt das Dokument mit dem Grund offen', async () => {
    has()
    computer.checks.answers.refuse = 'changed'
    const page = await checksTab({ projectChecks: [done], checksOpen: true })
    await click(page, 'Lesen')
    await click(page, 'Akzeptieren')
    expect(said(page)).toContain('Der Check hat sich geändert.')
    expect(said(page)).toContain('Tests sind grün.')
  })

  it('fehlt das Dokument in diesem Stand, steht das da und nichts zum Annehmen', async () => {
    computer.checks.documents.set(checkDocumentPath(PROJECT, 'fertig', COMMIT), { reason: 'missing' })
    const page = await checksTab({ projectChecks: [done], checksOpen: true })
    await click(page, 'Lesen')
    expect(said(page)).toContain('Das Dokument fehlt in diesem Stand')
    expect(() => button(page, 'Akzeptieren')).toThrow('Kein Knopf')
  })

  it('ohne das Recht lässt es sich nur lesen', async () => {
    has()
    computer.state.control = false
    const page = await checksTab({ projectChecks: [done], checksOpen: true })
    await click(page, 'Lesen')
    expect(said(page)).toContain('Tests sind grün.')
    expect(() => button(page, 'Akzeptieren')).toThrow('Kein Knopf')
  })

  it('anlegen: Art „Dokument“ mit dem Pfad', async () => {
    const page = await checksTab({ projectChecks: [], checksOpen: true })
    await click(page, 'Check hinzufügen')
    await page.get('dialog input[value=document]').setValue()
    await field(page, 'Titel').setValue('Freigabeliste')
    await field(page, 'Markdown-Datei im Projekt').setValue('docs/freigabe.md')
    await page.get('dialog form').trigger('submit')
    await settle()
    expect(orders()).toMatchObject([
      { change: { kind: 'add', fields: { does: { kind: 'document', value: 'docs/freigabe.md' } } } }
    ])
  })
})

describe('offene Gruppen (checks/25)', () => {
  const criteria: ProjectCheckView = { title: 'Kriterien', required: true, state: 'empty', open: 'kriterien' }
  const member: ProjectCheckView = { ...look, required: false, group: 'kriterien' }
  const group = (page: VueWrapper) => page.get('[data-part=kriterien]')

  it('leer steht sie da und sperrt; ein neuer Check kommt gleich in sie, ohne eigene Pflicht', async () => {
    const page = await checksTab({ projectChecks: [criteria, lint], checksOpen: true })
    expect(group(page).text()).toContain('Noch leer')
    expect(page.text()).toContain('1 von 2 Pflicht-Checks bestanden')
    expect(part(page, 'project').text()).not.toContain('Kriterien')
    await click(page, 'Hinzufügen')
    expect(page.get('dialog').text()).toContain('Gehört zu „Kriterien“')
    expect(page.get('dialog').text()).not.toContain('Pflicht vor dem Übernehmen')
    await field(page, 'Titel').setValue('Umlaute')
    await field(page, 'Was soll ein Mensch ansehen?').setValue('Stimmen sie?')
    await page.get('dialog form').trigger('submit')
    await settle()
    expect(orders()).toMatchObject([
      { change: { kind: 'add', fields: { title: 'Umlaute', required: false, group: 'kriterien' } } }
    ])
  })

  it('zeigt ihre Checks in ihr und nicht noch einmal darunter; ändern lässt sie darin', async () => {
    const held: ProjectCheckView = { ...criteria, state: 'held' }
    const done: ProjectCheckView = { ...member, title: 'Leere Felder', state: 'passed' }
    const page = await checksTab({ projectChecks: [held, member, done], checksOpen: true })
    expect(group(page).text()).toContain('1 von 2 bestanden · Pflicht')
    expect(group(page).text()).toContain('Export ansehen')
    expect(part(page, 'own').text()).not.toContain('Export ansehen')
    await click(page, 'Ändern')
    await page.get('dialog form').trigger('submit')
    await settle()
    expect(orders()).toMatchObject([{ change: { kind: 'edit', name: 'export-ansehen' } }])
    expect(JSON.stringify(orders())).not.toContain('"group"')
  })

  it('kennt der Ziel-Branch die Gruppe nicht, steht der Check bei den eigenen', async () => {
    const page = await checksTab({ projectChecks: [member], checksOpen: true })
    expect(part(page, 'own').text()).toContain('Export ansehen')
  })
})
