// Pull Requests auf dem Handy gegen einen nachgestellten Rechner (remote-control/12).
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { setLanguage } from '@src/renderer/src/composables/use-i18n'
import { SURE_MS } from '@src/renderer/src/phone/composables/use-sure-gone'
import type { RemotePullView } from '@src/shared/remote/pulls'
import { fakeComputer } from './fake-computer'
import { click, narrow, open, openTab, pairedPage, settle } from './phone-page'

let computer: ReturnType<typeof fakeComputer>
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  computer = fakeComputer()
  computer.state.pulls = true
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
  setLanguage('de')
})

const local: RemotePullView['view'] = {
  description: 'Listen **exportieren**.\n\n[Klick](https://boese.example) <img src=x onerror=alert(1)>',
  author: 'kim',
  assignees: ['kim'],
  branch: 'csv',
  base: 'main',
  tickets: { items: [{ name: 'export/04 CSV schreiben', state: 'Prüfen' }, { name: 'export/05-weg' }], total: 2 }
}
const github: Partial<RemotePullView['view']> = {
  commits: { count: 3, more: false },
  files: {
    items: [
      { path: 'src/export.ts', added: 1, removed: 1, patch: '@@ -1 +1 @@\n-alt\n+neu\n' },
      { path: 'bild.png', added: 0, removed: 0, patch: '', gap: 'none' },
      { path: 'gross.ts', added: 900, removed: 0, patch: '@@ -0,0 +1 @@\n+viel\n', gap: 'cut' },
      { path: 'umbenannt.ts', added: 0, removed: 0, patch: '' }
    ],
    total: 9,
    added: 901,
    removed: 1
  },
  checks: [
    { name: 'Unit-Tests', state: 'passed', ms: 150_000 },
    { name: 'Lint', state: 'failed', ms: 45_000 }
  ],
  comments: {
    items: [{ author: 'alex', body: '<b>Bitte</b> **prüfen**', agoMs: 120_000, place: 'src/export.ts:1', cut: true }],
    total: 101
  }
}
function csv(view: Partial<RemotePullView['view']> = github) {
  const row = computer.addPull({ id: 'a', number: 12, title: 'CSV-Export', ci: 'pending' })
  computer.pullViews.set('a', { row, view: { ...local, ...view } })
}
async function openPull() {
  const page = await pairedPage()
  await click(page, 'Backlog')
  await open(page)
  return page
}
const titles = (page: VueWrapper) => page.findAll('[data-slot=row-title]').map((row) => row.text())

it('zeigt die Checks des Rechners über denen der Plattform, aufgeklappt mit Ausgabe (checks/06)', async () => {
  const part = { title: 'Lint', state: 'failed', output: '2 Fehler', cut: true } as const
  csv({
    ...github,
    projectChecks: [
      { title: 'Lint', required: true, state: 'failed', commit: 'abc1234', ms: 45_000, parts: [part] },
      { title: 'Links', required: false, state: 'stale', because: 'commit', commit: 'def5678' }
    ]
  })
  const page = await openPull()
  await click(page, 'Prüfungen')
  const text = page.text().replace(/\s+/g, ' ')
  expect(text).toContain('0 von 1 Pflicht-Checks bestanden')
  expect(text).toContain('Commit abc1234 · 45 s')
  expect(text).toContain('Commit def5678, nicht der neueste')
  expect(page.get('details pre').text()).toBe('2 Fehler')
  expect(text).toContain('Unit-Tests')
})

it('eine Sichtprüfung sagt, dass sie auf dich wartet, und danach, dass ein Mensch sie entschied', async () => {
  const sight = { required: true, manual: true, commit: 'abc1234', ms: 0 } as const
  csv({
    ...github,
    projectChecks: [
      { ...sight, title: 'Startseite', state: 'held' },
      { ...sight, title: 'Menü', state: 'passed' }
    ]
  })
  const page = await openPull()
  await click(page, 'Prüfungen')
  const text = page.text().replace(/\s+/g, ' ')
  expect(text).toContain('1 von 2 Pflicht-Checks bestanden')
  expect(text).toContain('Wartet auf deine Prüfung')
  expect(text).toContain('Entscheiden kannst du unter „Einstellungen“, „Checks“.')
  expect(text).toContain('Commit abc1234 · Von einem Menschen geprüft')
})

describe('Liste', () => {
  it('fehlt ohne die Erweiterung und verschwindet, wenn sie am Rechner ausgeht', async () => {
    csv()
    const page = await openPull()
    expect(page.get('.master header').text()).toContain('Backlog')
    computer.state.pulls = false
    computer.drop()
    await settle(5_000)
    expect(page.get('nav').text()).not.toContain('Backlog')
    expect(page.text()).not.toContain('CSV-Export')
    expect(page.get('nav.tabs [aria-current]').text()).toBe('Chats')
  })

  it('zeigt Zustände als Wort, das Alter des Abgleichs und lädt keine Einzelheiten', async () => {
    csv()
    computer.addPull({ id: 'b', title: 'Neu', blocked: true, blockers: ['#9'], quietMs: 60_000 })
    const page = await pairedPage()
    expect(computer.reads).not.toContain('/pulls')
    await click(page, 'Backlog')
    expect(titles(page)).toEqual(['Neu', 'CSV-Export'])
    const [first, second] = page.findAll('[data-slot=row]').map((row) => row.text())
    expect(first).toMatch(/Neu.*vor 1 Min.*Blockiert durch #9/s)
    expect(second).toMatch(/^CSV-Export\s*#12\s*Design\s*Prüfungen laufen$/)
    expect(page.get('[data-slot=sync]').text()).toBe('Abgeglichen vor 5 Min.')
    expect(computer.reads.filter((path) => path.startsWith('/pull/'))).toEqual([])
  })

  it('zeigt alle in einer Liste, ohne Gruppen, und behält das Projekt auf dem Weg in einen und zurück', async () => {
    csv()
    computer.addPull({ id: 'b', title: 'Import', handover: 'running', progress: { built: 2, total: 5 }, quietMs: 9 })
    computer.addPull({ id: 'c', title: 'Suche', handover: 'question', quietMs: 90 })
    computer.addPull({ id: 'f', title: 'Kasse', project: 'shop' })
    const page = await pairedPage()
    await openTab(page, 'Backlog')
    expect(page.find('.master h2').exists()).toBe(false)
    expect(titles(page)).toEqual(['Import', 'Suche', 'CSV-Export'])
    expect(page.get('.master').text()).not.toContain('Tickets')
    computer.pullViews.set('a', { row: computer.pulls.rows[0]!, view: local })
    await page.findAll('[data-slot=row]').at(-1)!.trigger('click')
    await settle()
    await page.get('.back').trigger('click')
    await settle()
    expect(titles(page)).toEqual(['Import', 'Suche', 'CSV-Export'])
  })

  it('sortiert nach Aktivität oder eigener Reihenfolge und bietet nur Stufen an, die vorkommen', async () => {
    csv()
    computer.addPull({ id: 'b', title: 'Import', place: 1, quietMs: 9 })
    computer.addPull({ id: 'c', title: 'Suche', place: 0, quietMs: 90 })
    const page = await pairedPage()
    await openTab(page, 'Backlog')
    const options = (name: string) =>
      page
        .get(`.master select[aria-label="${name}"]`)
        .findAll('option')
        .map((item) => item.text())
    expect(options('Sortierung')).toEqual(['Letzte Aktivität', 'Meine Reihenfolge', 'Nach Aufbau'])
    expect(options('Stufe')).toEqual(['Alle', 'Design', 'Erledigt'])
    const chips = page.findAll('.master .chips > *')
    expect(chips.map((chip) => chip.find('svg').exists())).toEqual(chips.map(() => true))
    expect(chips[1]!.get('span').text()).toBe('Letzte Aktivität')
    // Davor steht der Wechsel zwischen „Arbeit“ und „Features“ (325).
    expect(page.findAll('.master select')).toHaveLength(3)
    expect(titles(page)).toEqual(['Import', 'Suche', 'CSV-Export'])
    await page.get('.master select[aria-label="Sortierung"]').setValue('own')
    expect(titles(page)).toEqual(['CSV-Export', 'Suche', 'Import'])
    await openTab(page, 'Chats')
    await openTab(page, 'Backlog')
    expect(titles(page)).toEqual(['CSV-Export', 'Suche', 'Import'])
  })

  it('beginnt im Kopf eine Idee und führt zurück in die Liste', async () => {
    computer.state.start = true
    csv()
    const page = await pairedPage()
    await openTab(page, 'Backlog')
    await click(page, 'Neue Idee')
    expect(page.find('.view textarea').exists()).toBe(true)
    await page.get('.view .back').trigger('click')
    await settle()
    expect(page.find('.view').exists()).toBe(false)
    expect(titles(page)).toEqual(['CSV-Export'])
  })

  it.each([
    ['offline', 'Plattform nicht erreichbar'],
    ['limited', 'GitHub-Limit erreicht'],
    ['signed-out', 'Nicht angemeldet'],
    ['unavailable', 'Nicht verfügbar']
  ] as const)('nennt bei „%s“ den Grund neben dem Alter des letzten Abgleichs', async (problem, word) => {
    csv()
    computer.pulls.projects[0] = { name: 'minimap', syncedMs: 5 * 60_000, problem }
    const page = await pairedPage()
    await click(page, 'Backlog')
    expect(page.get('[data-slot=sync-problems]').text()).toBe(word)
    expect(page.get('[data-slot=sync-age]').text()).toMatch(/Abgeglichen vor 5 Min/)
    expect(titles(page)).toEqual(['CSV-Export'])
  })

  it('zeigt nach dem Laden der Einzelheiten deren CI, bis der Rechner wieder abgleicht', async () => {
    csv()
    const page = await openPull()
    const lists = () => computer.reads.filter((path) => path === '/pulls').length
    const before = lists()
    await page.get('.back').trigger('click')
    expect(page.get('[data-slot=row-note]').text()).toBe('Prüfung fehlgeschlagen')
    expect(lists()).toBe(before)
    // Der Rechner nennt weiter seinen älteren Stand.
    await settle(61_000)
    expect(lists()).toBeGreaterThan(before)
    expect(page.get('[data-slot=row-note]').text()).toBe('Prüfung fehlgeschlagen')
    computer.pulls.projects[0] = { name: 'minimap', syncedMs: 0 }
    await settle(61_000)
    expect(page.find('[data-slot=row-note]').exists()).toBe(false)
    expect(computer.reads.filter((path) => path === '/pull/a')).toHaveLength(1)
  })

  it('sagt, wenn nichts da ist oder sich nichts lesen ließ, und versucht es erneut', async () => {
    computer.pulls.projects.push({ name: 'minimap', problem: 'busy' })
    const page = await pairedPage()
    await click(page, 'Backlog')
    expect(page.text()).toContain('Eine andere Aktion läuft')
    expect(page.text()).not.toContain('Keine Arbeit')
    computer.pulls.projects[0] = { name: 'minimap', syncedMs: 0 }
    await settle(16_000)
    expect(page.text()).toContain('Keine Arbeit in den offenen Projekten')
  })

  it('gleicht auf Knopfdruck ab und zeigt danach den neuen Stand', async () => {
    csv()
    const page = await pairedPage()
    await click(page, 'Backlog')
    expect(page.get('[data-slot=sync]').text()).toContain('vor 5 Min')
    expect(page.find('[data-slot=sync-problems]').exists()).toBe(false)
    computer.addPull({ id: 'neu', title: 'Druck' })
    await click(page, 'Abgleichen')
    expect(computer.sent.at(-1)).toEqual({ path: '/sync', body: {} })
    expect(titles(page)).toContain('Druck')
    expect(page.get('[data-slot=sync]').text()).not.toContain('vor 5 Min')
    expect(page.get('[aria-label="Abgleichen"]').attributes('disabled')).toBeUndefined()
  })

  it.each([
    [{ problem: 'unsupported', fetchedMs: 5 * 60_000 }, 'Abgeglichen vor 5 Min.'],
    [{ problem: 'unsupported' }, 'Nur auf diesem Rechner'],
    [{ problem: 'unsupported', fetchFailed: true }, 'Git-Server nicht erreichbar'],
    [{ syncedMs: 0, fetchFailed: true }, 'Git-Server nicht erreichbar']
  ] as const)('gleicht auch ohne GitHub ab und sagt, wie es Git geht: %j', async (state, words) => {
    computer.pulls.projects.push({ name: 'minimap', ...state })
    const page = await pairedPage()
    await click(page, 'Backlog')
    expect(page.get('fetchedMs' in state ? '[data-slot=sync-age]' : '[data-slot=sync-problems]').text()).toBe(words)
    expect(page.find('[aria-label="Abgleichen"]').exists()).toBe(true)
    expect(page.text()).toContain('Keine Arbeit')
  })

  it('sieht mehrmals je Minute selbst nach, aber nur solange der Reiter offen ist', async () => {
    const page = await pairedPage()
    const reads = () => computer.reads.filter((path) => path === '/pulls').length
    await click(page, 'Backlog')
    await settle(31_000)
    expect(reads()).toBe(3)
    await click(page, 'Chats')
    await settle(180_000)
    expect(reads()).toBe(3)
  })
})

describe('Pull Request', () => {
  it('zeigt Beschreibung ohne wirksame Verweise und Details', async () => {
    csv()
    const page = await openPull()
    const text = page.get('[role="tabpanel"]').text()
    expect(text).toContain('Listen exportieren.')
    expect(text).toMatch(/csv → main.*3 Commits, 9 Dateien/)
    expect(page.find('[role="tabpanel"] a[href]').exists()).toBe(false)
    expect(page.find('[role="tabpanel"] img').exists()).toBe(false)
    // Frisch gelesene Prüfungen gehen dem Stand der Liste vor.
    expect(page.get('[data-slot=pull-state]').text()).toContain('Prüfung fehlgeschlagen')
  })

  it('zeigt Dateien mit Diff und nennt fehlende und gekürzte', async () => {
    csv()
    const page = await openPull()
    await click(page, 'Änderungen')
    const files = page.findAll('[data-slot=file]').map((file) => file.text())
    expect(files[0]).toContain('neu')
    expect(files[1]).toContain('Ohne Diff')
    expect(files.map((file) => /[+−]\d/.test(file))).toEqual([true, false, true, false])
    expect(files[2]).toContain('Diff gekürzt')
    expect(files[2]).not.toContain('viel')
    expect(files[3]).toContain('Ohne geänderte Zeilen')
    await page.findAll('[data-slot=file] button')[1]!.trigger('click')
    expect(page.findAll('[data-slot=file]')[2]!.text()).toContain('viel')
    expect(page.text()).toContain('Die ersten 4 von 9')
  })

  it('zeigt Prüfungen mit Dauer und die Diskussion als reinen Text', async () => {
    csv()
    const page = await openPull()
    await click(page, 'Prüfungen')
    expect(page.findAll('[data-slot=check]').at(-1)!.text()).toMatch(/Unit-Tests\s*Bestanden\s*2 min 30 s/)
    await click(page, 'Diskussion')
    const panel = page.get('[role="tabpanel"]')
    expect(panel.get('[data-slot=comment-text]').text()).toBe('<b>Bitte</b> **prüfen**')
    expect(panel.text()).toMatch(/Die jüngsten 1 von 101.*alex.*vor 2 Min.*src\/export\.ts:1.*Gekürzt/s)
  })

  it.each([
    ['offline', 'Plattform nicht erreichbar'],
    ['signed-out', 'Nicht angemeldet'],
    ['unavailable', 'Nicht verfügbar'],
    ['stale', 'Stand veraltet']
  ] as const)('nennt bei „%s“ den Grund, zeigt Lokales und versucht es erneut', async (problem, word) => {
    csv({ problem })
    const page = await openPull()
    expect(page.get('[data-slot=part-state]').text()).toContain(word)
    expect(page.get('[role="tabpanel"]').text()).toContain('Listen exportieren.')
    expect(page.get('[data-slot=progress]').text()).toContain('von 2 gebaut')
    await click(page, 'Prüfungen')
    expect(page.get('[role="tabpanel"]').text()).toMatch(new RegExp('^' + word))
    csv()
    await click(page, 'Erneut')
    expect(page.get('[data-slot=part-state]').text()).toBe('Aktualisiert')
    expect(page.get('[role="tabpanel"]').text()).toContain('Unit-Tests')
  })

  it('sagt nur im betroffenen Reiter, dass ein Teil fehlt, und holt ihn nach', async () => {
    const { comments: _comments, ...rest } = github
    csv({ ...rest, problem: 'unavailable' })
    const page = await openPull()
    await click(page, 'Prüfungen')
    expect(page.get('[role="tabpanel"]').text()).toMatch(/^(?!Nicht verfügbar).*Unit-Tests/s)
    await click(page, 'Diskussion')
    expect(page.get('[role="tabpanel"]').text()).toMatch(/^Nicht verfügbar/)
    csv()
    await click(page, 'Erneut')
    expect(page.find('[role="tabpanel"] [data-slot=comment-text]').exists()).toBe(true)
  })

  it('wartet, solange der Rechner liest, und fragt nach dem Verlassen nicht weiter', async () => {
    csv()
    computer.pullViews.set('a', 'pending')
    const page = await openPull()
    expect(page.get('[data-slot=part-state]').text()).toBe('Angaben kommen vom Rechner')
    // Was die Liste schon weiß, steht da.
    expect(page.get('[data-slot=details] dl').text()).toContain('minimap')
    const reads = () => computer.reads.filter((path) => path === '/pull/a').length
    await settle(3_000)
    expect(reads()).toBeGreaterThan(1)
    await page.get('.back').trigger('click')
    await settle()
    const before = reads()
    await settle(20_000)
    expect(reads()).toBe(before)
    expect(page.text()).not.toContain('Verbindung unterbrochen')
  })

  it('kehrt zur Liste zurück, wenn es ihn nicht mehr gibt', async () => {
    computer.addPull({ id: 'a', title: 'Weg' })
    const page = await openPull()
    await settle(SURE_MS)
    expect(page.find('[data-slot=pull-tabs]').exists()).toBe(false)
    expect(page.text()).toContain('Diese Arbeit ist nicht mehr verfügbar.')
  })

  it('lädt nach einem Verbindungsabriss auf schmalem Schirm von selbst weiter', async () => {
    narrow()
    csv()
    const page = await pairedPage()
    await click(page, 'Backlog')
    computer.state.online = false
    await open(page)
    await settle(4_000)
    expect(page.find('[data-slot=offline]').exists()).toBe(true)
    computer.state.online = true
    await settle(15_000)
    expect(page.find('[data-slot=offline]').exists()).toBe(false)
    expect(page.get('.view').text()).toContain('exportieren')
  })

  it('schickt dem Rechner beim Lesen nichts', async () => {
    csv()
    const page = await openPull()
    for (const tab of ['Änderungen', 'Prüfungen', 'Diskussion', 'Übersicht']) await click(page, tab)
    expect(computer.sent).toEqual([])
  })
})

describe('Navigation über alle Bereiche', () => {
  const foreign = { provider: 'claude', place: 'external', kind: 'terminal' } as const
  function shared() {
    computer.state.start = true
    computer.projects.push({ id: 'p', name: 'minimap' })
    computer.offers.set('p', { worktree: true, providers: [] })
    computer.add({ id: 's', title: 'Suchindex', ...foreign }, { continueIn: 'p' })
    csv()
  }
  const back = async (page: Awaited<ReturnType<typeof pairedPage>>) => {
    await page.get('.view .back').trigger('click')
    await settle()
  }

  it('führt aus Fortsetzen über die Session zur Liste und aus dem Pull Request zu seiner', async () => {
    shared()
    const page = await pairedPage()
    await open(page)
    await click(page, 'In neuem Chat fortsetzen')
    expect(page.find('.view form textarea').exists()).toBe(true)
    await back(page)
    expect(page.find('.view form textarea').exists()).toBe(false)
    expect(page.get('.view h1').text()).toBe('Suchindex')
    await back(page)
    expect(page.find('.view').exists()).toBe(false)
    await click(page, 'Backlog')
    await open(page)
    expect(page.get('.view h1').text()).toBe('CSV-Export')
    await back(page)
    expect(page.find('.view').exists()).toBe(false)
    expect(page.get('.master header').text()).toContain('Backlog')
    await click(page, 'Einstellungen')
    expect(page.get('.master h1').text()).toBe('Einstellungen')
    await click(page, 'Chats')
    expect(titles(page)).toEqual(['Suchindex'])
  })

  it('behält den Auftrag des Formulars auf dem Weg über einen Pull Request', async () => {
    shared()
    const page = await pairedPage()
    await page.get('textarea').setValue('Bau den Export')
    await click(page, 'Backlog')
    await open(page)
    await back(page)
    await click(page, 'Chats')
    expect(page.get('textarea').element.value).toBe('Bau den Export')
  })

  it('nennt über der Liste der Pull Requests, warum ein Start scheiterte, und springt nicht weg', async () => {
    shared()
    computer.offers.set('p', {
      worktree: true,
      providers: [
        {
          id: 'claude',
          state: 'ready',
          models: [{ id: 'opus', efforts: ['high'], defaultEffort: 'high' }],
          profiles: ['read-only']
        }
      ]
    })
    computer.starts.push({ reason: 'setup' })
    // Der Start dauert, bis das Formular zu ist.
    vi.stubGlobal('fetch', async (path: string, init?: RequestInit) => {
      if (path === '/start') await new Promise((resolve) => setTimeout(resolve, 1_000))
      return computer.fetch(path, init)
    })
    const page = await pairedPage()
    await page.get('textarea').setValue('Bau den Export')
    await page.get('form').trigger('submit')
    await settle()
    await click(page, 'Backlog')
    expect(page.find('.master [role="alert"]').exists()).toBe(false)
    await settle(2_000)
    expect(page.get('.master header').text()).toContain('Backlog')
    expect(page.find('.master [role="alert"]').exists()).toBe(true)
  })

  it('wechselt den Abschnitt mit den Pfeiltasten reihum, nur der gewählte steht in der Tab-Reihenfolge', async () => {
    csv()
    const page = await openPull()
    const list = page.get('[role="tablist"]')
    const stops = () => list.findAll('[tabindex="0"]').map((tab) => tab.text())
    expect(list.attributes('aria-label')).toBe('Arbeit')
    expect(stops()).toEqual(['Übersicht'])
    await list.trigger('keydown', { key: 'ArrowRight' })
    expect(stops()).toEqual(['Änderungen'])
    expect(document.activeElement?.textContent.trim()).toBe('Änderungen')
    expect(page.get('[role="tabpanel"]').attributes('aria-label')).toBe('Änderungen')
    await list.trigger('keydown', { key: 'ArrowLeft' })
    await list.trigger('keydown', { key: 'ArrowLeft' })
    expect(stops()).toEqual(['Diskussion'])
  })
})
