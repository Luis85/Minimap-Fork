/** Die Checks in den Einstellungen am Handy (checks/14): sehen, freigeben, schalten, starten und Zugriff erteilen. */
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { setLanguage } from '@src/renderer/src/composables/use-i18n'
import { GUARD_MS } from '@src/renderer/src/phone/composables/use-tap-guard'
import type { RemoteCheck } from '@src/shared/remote/checks'
import { grantRequest } from '@tests/support/grant-request'
import { remoteCheck } from './fake-checks'
import { fakeComputer } from './fake-computer'
import { button, click, narrow, openTab, pairedPage, settle } from './phone-page'

const PROJECT = '72735b70-acda-4680-820c-de02ba3f46b4'
let computer: ReturnType<typeof fakeComputer>
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  computer = fakeComputer()
  Object.assign(computer.state, { control: true, start: true })
  vi.stubGlobal('fetch', computer.fetch)
  narrow()
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
  setLanguage('de')
})

const has = (...checks: RemoteCheck[]) =>
  computer.checks.projects.splice(0, 1, { id: PROJECT, name: 'minimap', overview: { checks, groups: [], broken: [] } })
const orders = (path = '/checks') => computer.sent.filter((one) => one.path === path).map(({ body }) => body)
const disabled = (page: VueWrapper, text: string) => button(page, text).attributes('disabled') !== undefined
const ran = (state: RemoteCheck['runs'][number]['state'], durationMs = 12_000) => ({
  ...{ run: state, state, durationMs },
  startedAt: Date.now()
})

async function list() {
  const page = await pairedPage()
  await openTab(page, 'Einstellungen')
  await click(page, 'Checks')
  return page
}
async function open(title = 'Lint') {
  const page = await list()
  await row(page, title).trigger('click')
  await settle()
  return page
}
function row(page: VueWrapper, title: string) {
  const found = page.findAll('[data-slot=row]').find((one) => one.text().startsWith(title))
  if (!found) throw new Error(`Keine Zeile „${title}“: ${page.text()}`)
  return found
}
/** Was über den Einstellungen offen ist. */
const view = (page: VueWrapper) => page.findAll('.screen').at(-1)!
const automatic = (page: VueWrapper) => page.get('[data-slot=automatic] [role=switch]')
const start = (page: VueWrapper, text: string) =>
  page.findAll('[data-slot=automatic] [role=group] [role=switch]').find((one) => one.text().includes(text))!
const chosen = (page: VueWrapper) =>
  page.findAll('[role=group] [role=switch][aria-checked=true]').map((one) => one.text())
const OPENED = 'pull-requests.opened' as const
const PUSHED = 'pull-requests.commit-pushed' as const

describe('die Liste', () => {
  it('nennt je Check das letzte Ergebnis und die Laufzeit, zuerst, was auf dich wartet', async () => {
    has(
      remoteCheck({ name: 'links', title: 'Links', runs: [ran('passed')] }),
      remoteCheck({
        name: 'merge',
        title: 'Vor dem Merge',
        required: true,
        automatic: 'on',
        runs: [ran('failed', 280_000)]
      }),
      remoteCheck({ name: 'db', title: 'Datenbank', approval: 'changed', runs: [ran('passed')] })
    )
    const page = await list()
    expect(
      view(page)
        .findAll('h2')
        .map((title) => title.text())
    ).toEqual(['Wartet auf dich', 'Laufen bei Pull Requests', 'Nur von Hand', 'Gruppen zum Füllen'])
    expect(row(page, 'Datenbank').text()).toContain('Geändert, Freigabe fehlt')
    expect(row(page, 'Vor dem Merge').text()).toMatch(/Durchgefallen.*4 min 40 s.*Pflicht/)
    expect(row(page, 'Links').text()).toMatch(/Bestanden.*12 s/)
  })

  it('zeigt eine Bitte um dieselbe Fassung nur einmal; von dort führt der Weg zurück zu den Checks', async () => {
    has(remoteCheck({ approval: 'missing' }))
    computer.grants.push({ projectId: PROJECT, project: 'minimap', request: grantRequest() })
    const page = await list()
    expect(page.findAll('[data-slot=row]').filter((one) => one.text().startsWith('Lint'))).toHaveLength(1)
    await row(page, 'Lint').trigger('click')
    await settle()
    await click(page, 'Nicht freigeben')
    expect(view(page).get('h1').text()).toBe('Checks')
    expect(page.text()).toContain('Nicht freigegeben.')
  })

  it('sagt, wenn sie sich nicht lesen lassen', async () => {
    computer.checks.projects.push({ id: PROJECT, name: 'minimap' })
    expect(
      view(await list())
        .get('[role=status]')
        .text()
    ).toContain('Checks nicht verfügbar.')
  })

  it('„mit Agent entwickeln“ öffnet einen neuen Chat mit einem Vorschlag', async () => {
    has()
    const page = await list()
    expect(page.text()).toContain('Noch keine Checks')
    await click(page, 'Check mit Agent entwickeln')
    expect(page.find('textarea').element.value).toContain('Lass uns einen Check für unsere Pull Requests entwickeln.')
  })
})

describe('ein Check', () => {
  it('schaltet die Automatik erst nach der Rückfrage ein und ohne sie wieder aus', async () => {
    has(remoteCheck())
    const page = await open()
    await automatic(page).trigger('click')
    expect(orders()).toEqual([])
    expect(page.text()).toContain('Von selbst starten bei: Neuer Pull Request?')
    await settle(GUARD_MS)
    await click(page, 'Ja, einschalten')
    const mine = { project: PROJECT, name: 'lint', version: '2' }
    expect(orders()).toEqual([{ ...mine, order: 'switch-on', events: [OPENED], confirmed: true }])
    expect(automatic(page).attributes('aria-checked')).toBe('true')
    await automatic(page).trigger('click')
    await settle()
    expect(orders()[1]).toEqual({ ...mine, order: 'switch-off' })
    expect(automatic(page).attributes('aria-checked')).toBe('false')
  })

  it.each([
    [{ on: [], events: [] }, 'Wähle, wann er startet.'],
    [{ approval: 'missing' as const }, 'Gib zuerst seinen Inhalt frei.']
  ])('sagt, warum die Automatik nicht geht: %o', async (part, hint) => {
    has(remoteCheck(part))
    const page = await open()
    expect(automatic(page).attributes('disabled')).toBeDefined()
    expect(page.get('[data-slot=automatic]').text()).toContain(hint)
  })

  it('lässt vor dem Einschalten wählen, bei welchen Ereignissen er startet, auch wenn seine Datei keines nennt', async () => {
    has(remoteCheck({ on: [], events: [] }))
    const page = await open()
    await start(page, 'Neuer Commit').trigger('click')
    expect(orders()).toEqual([])
    await automatic(page).trigger('click')
    await settle(GUARD_MS)
    await click(page, 'Ja, einschalten')
    expect(orders()).toMatchObject([{ order: 'switch-on', events: [PUSHED], confirmed: true }])
    expect(chosen(page)).toEqual(['Neuer Commit'])
  })

  it('fragt eingeschaltet bei jedem weiteren Ereignis nach, bei einem weniger nicht; ohne eines ist er aus', async () => {
    has(remoteCheck({ automatic: 'on' }))
    const page = await open()
    await start(page, 'Neuer Commit').trigger('click')
    expect(orders()).toEqual([])
    expect(chosen(page)).toEqual(['Neuer Pull Request'])
    expect(page.text()).toContain('Von selbst starten bei: Neuer Pull Request, Neuer Commit?')
    await settle(GUARD_MS)
    await click(page, 'Ja, einschalten')
    expect(chosen(page)).toEqual(['Neuer Pull Request', 'Neuer Commit'])
    await start(page, 'Neuer Pull Request').trigger('click')
    await settle()
    await start(page, 'Neuer Commit').trigger('click')
    await settle()
    expect(orders()).toMatchObject([
      { order: 'switch-on', events: [OPENED, PUSHED], confirmed: true },
      { order: 'narrow', events: [PUSHED] },
      { order: 'switch-off' }
    ])
    expect(orders()[1]).not.toHaveProperty('confirmed')
    expect(automatic(page).attributes('aria-checked')).toBe('false')
  })

  it('startet, fragt dann alle drei Sekunden nach und zeigt das Ergebnis', async () => {
    has(remoteCheck({ typicalMs: 11_000 }))
    const page = await open()
    expect(page.text()).toContain('Meist 11 s in den letzten 30 Tagen')
    await click(page, 'Jetzt starten')
    expect(orders()).toMatchObject([{ order: 'run' }])
    expect(page.get('[data-slot=runs]').text()).toContain('Läuft')
    expect(disabled(page, 'Jetzt starten')).toBe(true)
    has(remoteCheck({ runs: [ran('passed')] }))
    await settle(3000)
    expect(page.get('[data-slot=runs]').text()).toContain('Bestanden')
  })

  it('gibt genau den gezeigten Inhalt frei, nach einer zweiten Bestätigung', async () => {
    has(remoteCheck({ approval: 'changed' }))
    computer.checks.contents.set('lint', { content: grantRequest({ askers: [], reason: '' }) })
    const page = await open()
    await click(page, 'Inhalt prüfen')
    expect(page.get('[data-source]').text()).toMatch(/alt[\s\S]*neu/)
    await click(page, 'Freigeben')
    expect(orders()).toEqual([])
    await settle(GUARD_MS)
    await click(page, 'Ja, freigeben')
    expect(orders()).toMatchObject([{ order: 'approve', version: '2', seen: 'stand-1', confirmed: true }])
    expect(page.text()).toContain('Für diesen Inhalt freigegeben')
    await click(page, 'Entziehen')
    expect(orders()[1]).toMatchObject({ order: 'revoke' })
    expect(page.text()).toContain('Noch nicht freigegeben')
  })

  it('gibt nichts frei, wenn sich der Inhalt inzwischen änderte oder hier fehlt', async () => {
    has(remoteCheck({ approval: 'missing' }))
    computer.checks.contents.set('lint', { content: grantRequest() })
    const page = await open()
    await click(page, 'Inhalt prüfen')
    has(remoteCheck({ approval: 'missing', workflow: { id: 'checks:lint', version: '3', file: 'x' } }))
    const hidden = grantRequest({ sources: [{ path: 'geheim.mjs', withheld: true }] })
    hidden.workflow = { ...hidden.workflow, version: '3' }
    computer.checks.contents.set('lint', { content: hidden })
    await settle(20_000)
    expect(page.get('[role=alert]').text()).toContain('Der Inhalt hat sich geändert.')
    expect(disabled(page, 'Freigeben')).toBe(true)
    await click(page, 'Neuen Stand zeigen')
    expect(page.get('[role=alert]').text()).toContain('Gib am Rechner frei.')
    expect(disabled(page, 'Freigeben')).toBe(true)
  })

  it('sagt, warum ein Auftrag nicht galt', async () => {
    has(remoteCheck())
    computer.checks.answers.refuse = 'changed'
    const page = await open()
    await click(page, 'Jetzt starten')
    expect(page.get('[role=alert]').text()).toContain('Der Check hat sich geändert.')
  })
})

it('zeigt ohne das Recht zu Freigaben die Checks, ändert aber nichts', async () => {
  computer.state.control = false
  has(remoteCheck({ automatic: 'on', runs: [ran('passed')] }))
  const page = await open()
  expect(page.text()).toContain('Bestanden')
  expect(automatic(page).attributes('disabled')).toBeDefined()
  expect(disabled(page, 'Entziehen')).toBe(true)
  expect(page.text()).toContain('Gerät nicht freigeschaltet')
  expect(page.text()).not.toContain('Jetzt starten')
  await automatic(page).trigger('click')
  expect(orders()).toEqual([])
  expect(computer.reads).not.toContain('/access')
})

describe('die Bitte um Zugriff', () => {
  const asked = {
    ...{ projectId: PROJECT, project: 'minimap' },
    request: {
      holder: { kind: 'client' as const, clientId: 'codex-1' as never },
      ...{ name: 'Codex', level: 'control' as const, since: 5 }
    }
  }
  async function asks() {
    has()
    computer.checks.access.push(asked)
    const page = await list()
    await row(page, 'Codex möchte Checks bearbeiten').trigger('click')
    await settle()
    return page
  }

  it('sagt, was der Agent darf, und erteilt sie erst nach der Rückfrage', async () => {
    const page = await asks()
    expect(page.text()).toContain('Danach darf Codex')
    expect(page.text()).toContain('endet nach einer Stunde')
    await click(page, 'Zugriff erteilen')
    expect(orders('/access')).toEqual([])
    await settle(GUARD_MS)
    await click(page, 'Ja, erteilen')
    const { holder, since } = asked.request
    expect(orders('/access')).toEqual([{ project: PROJECT, holder, since, decision: 'grant', confirmed: true }])
    expect(page.text()).toContain('Zugriff erteilt.')
    expect(page.text()).not.toContain('Wartet auf dich')
  })

  it('lehnt ohne Nachfrage ab und sagt, wenn die Bitte nicht mehr offen ist', async () => {
    const page = await asks()
    computer.checks.access.splice(0)
    await settle(20_000)
    expect(page.get('[role=alert]').text()).toContain('nicht mehr offen')
    expect(disabled(page, 'Ablehnen')).toBe(true)
    computer.checks.access.push(asked)
    await settle(20_000)
    await click(page, 'Ablehnen')
    expect(orders('/access')).toMatchObject([{ decision: 'decline' }])
    expect(page.text()).toContain('Zugriff abgelehnt.')
  })
})

describe('Sichtprüfung', () => {
  const ask = { run: 'r1', pull: '7', commit: 'abcdef1234567' }
  const seen = (part: Partial<RemoteCheck> = {}) =>
    remoteCheck({ confirm: 'Passt das Bild?', runs: [ran('held')], asks: [ask], ...part })
  const judgeText = (page: VueWrapper) => page.get('[data-slot=to-judge]').text()

  it('zeigt, was zu prüfen ist und an welchem Stand, und trägt das Urteil erst nach der Rückfrage ein', async () => {
    has(seen())
    const page = await list()
    expect(row(page, 'Lint').text()).toContain('Wartet auf deine Prüfung')
    await row(page, 'Lint').trigger('click')
    await settle()
    expect(judgeText(page)).toContain('Passt das Bild?')
    expect(judgeText(page)).toContain('Pull Request #7 · Commit abcdef1')
    await view(page).get('textarea').setValue(' Knopf abgeschnitten ')
    await click(page, 'Durchgefallen')
    expect(orders()).toEqual([])
    expect(view(page).text()).toContain('Als „Durchgefallen“ eintragen?')
    vi.advanceTimersByTime(GUARD_MS)
    await settle()
    await click(page, 'Durchgefallen')
    const verdict = { run: 'r1', passed: false, note: 'Knopf abgeschnitten' }
    expect(orders()).toMatchObject([{ name: 'lint', order: 'judge', confirmed: true, verdict }])
    expect(view(page).text()).not.toContain('Wartet auf deine Prüfung')
    expect(button(page, 'Jetzt starten').exists()).toBe(true)
    // Der Lauf endet kurz danach; das Ergebnis steht da, ohne auf das nächste Lesen zu warten.
    computer.checks.projects[0]!.overview!.checks[0]!.runs = [ran('failed', 0)]
    vi.advanceTimersByTime(1500)
    await settle()
    expect(view(page).text()).toContain('Durchgefallen')
    expect(view(page).text()).not.toContain('0 s')
    expect(disabled(page, 'Jetzt starten')).toBe(false)
  })

  it('ohne das Recht, Freigaben zu erteilen, entscheidet das Handy nichts', async () => {
    computer.state.control = false
    has(seen())
    const page = await open()
    expect(judgeText(page)).toContain('Passt das Bild?')
    expect(
      view(page)
        .findAll('button')
        .some((one) => one.text() === 'Bestanden')
    ).toBe(false)
  })
})

it('ein Dokument steht hier nur zum Nachsehen: keine Freigabe, keine Automatik, kein Start', async () => {
  has(remoteCheck({ name: 'fertig', title: 'Fertig', document: 'FERTIG.md', on: [], events: [] }))
  const page = await open('Fertig')
  const shown = view(page)
  expect(shown.get('[data-slot=document]').text()).toContain('FERTIG.md')
  expect(shown.text()).toContain('an jeder Arbeit')
  expect(shown.text()).not.toContain('Freigabe')
  expect(shown.text()).not.toContain('Jetzt starten')
})

describe('offene Gruppen (checks/25)', () => {
  const field = (page: VueWrapper) => page.get('dialog input[type=text]')
  const submit = async (page: VueWrapper) => {
    await page.get('dialog form').trigger('submit')
    await settle()
  }

  it('legt eine an und ändert sie danach mit ihrem Stand', async () => {
    has()
    const page = await list()
    await click(page, 'Gruppe anlegen')
    await submit(page)
    expect(page.get('dialog').text()).toContain('Der Titel fehlt.')
    await field(page).setValue(' Kriterien ')
    await submit(page)
    expect(orders('/check-groups')).toEqual([{ project: PROJECT, title: 'Kriterien', required: true }])
    expect(view(page).text()).toContain('„Kriterien“ gespeichert.')

    await row(page, 'Kriterien').trigger('click')
    await page.get('dialog input[type=checkbox]').setValue(false)
    await submit(page)
    expect(orders('/check-groups').at(-1)).toEqual({
      ...{ project: PROJECT, name: 'kriterien', revision: 'r1' },
      ...{ title: 'Kriterien', required: false }
    })
  })

  it('nennt den Grund und behält, was dasteht', async () => {
    has()
    computer.checks.answers.refuse = 'exists'
    const page = await list()
    await click(page, 'Gruppe anlegen')
    await field(page).setValue('Lint')
    await submit(page)
    expect(page.get('dialog').text()).toContain('So heißt schon ein Check.')
    expect(field(page).element).toHaveProperty('value', 'Lint')
  })

  it('ohne das Recht sieht man sie nur', async () => {
    has()
    computer.checks.projects[0]!.overview!.groups.push({ name: 'k', title: 'Kriterien', required: true, revision: 'r' })
    computer.state.control = false
    const page = await list()
    expect(view(page).text()).toContain('Kriterien')
    expect(() => button(page, 'Gruppe anlegen')).toThrow('Kein Knopf')
  })
})
