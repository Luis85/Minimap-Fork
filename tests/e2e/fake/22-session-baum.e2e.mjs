// Seitenleiste mit Session-Baum (sessions/42): Reiter, Baum, `/` für die Suche (suche/07), Ticket-Überschriften,
// „gestartet aus“ und die Breite. Eigene App, eigenes Fenster; die Logik des Baums prüft
// tests/unit/renderer/src/sessions/session-tree.test.ts, hier nur die Wege durch die echte Oberfläche.
import { appendFile, readFile, rm, utimes, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { sessionTitles } from '../fixtures/fixtures.mjs'
import { startTitle, windowTitles } from './support/shared.mjs'
import { host } from '../support/driver.mjs'
import {
  Key,
  ensureClaude,
  expect,
  find,
  inPage,
  innerText,
  keys,
  restartApp,
  test,
  waitUntil
} from '../support/harness.mjs'
import {
  agentsFile,
  aside,
  backToGrid,
  background,
  childId,
  choose,
  explorerRow,
  focusIn,
  goTo,
  labels,
  openProject,
  project,
  root,
  scratch,
  seedTicket,
  sessionId,
  showSessions,
  tab,
  transcriptOf,
  transcripts,
  treeRow
} from './support/session-tree.mjs'

test.describe('Session-Baum (sessions/42)', () => {
  let seededAgents

  test.beforeAll(async () => {
    seededAgents = await readFile(agentsFile, 'utf8')
    await rm(join(root, 'claude-fehlt'), { force: true })
    // Bei gefilterten Läufen kann die vorige Datei eine Umgebung offen lassen (technik/174).
    if (!(await windowTitles()).includes(startTitle)) await restartApp()
    await ensureClaude()
    await openProject()
  })

  test.afterEach(async () => {
    await writeFile(agentsFile, seededAgents)
  })

  test.afterAll(async () => {
    await writeFile(agentsFile, seededAgents)
    await rm(scratch, { recursive: true, force: true })
    await rm(transcriptOf(childId), { force: true })
  })

  test('wechselt per Ribbon, Menü und Tastatur zwischen Dateien und Sessions und merkt den Bereich', async () => {
    await expect(aside()).toHaveAttribute('aria-label', 'Seitenleiste')
    await expect(tab('explorer')).toHaveAttribute('aria-current', 'true')
    await expect(explorerRow('README.md')).toBeVisible()
    await expect(find('#session-tree')).not.toBeVisible()

    await choose('sessions')
    await expect(tab('sessions')).toHaveAttribute('aria-current', 'true')
    await expect(find('#session-tree')).toBeVisible()
    await expect(explorerRow('README.md')).not.toBeVisible()

    // Strg+Umschalt+E: der Explorer, der Fokus in seinem Baum.
    await goTo('go-explorer')
    await expect(tab('explorer')).toHaveAttribute('aria-current', 'true')
    await expect(explorerRow('README.md')).toBeVisible()
    await waitUntil(() => focusIn('explorer'), { timeoutMsg: 'Der Fokus steht nicht im Explorer.' })

    // Strg+Umschalt+S: die Sessions, der Fokus auf einer Zeile; Pfeiltasten gehen weiter.
    await goTo('go-sessions')
    await expect(tab('sessions')).toHaveAttribute('aria-current', 'true')
    await waitUntil(() => focusIn('sessions'), { timeoutMsg: 'Der Fokus steht nicht im Session-Baum.' })
    const focusedLabel = () => inPage(() => document.activeElement?.getAttribute('aria-label'))
    const first = await focusedLabel()
    await keys(Key.ArrowDown)
    await waitUntil(
      async () => {
        const now = await focusedLabel()
        return !!now && now !== first
      },
      { timeoutMsg: 'Pfeil nach unten hat die Zeile nicht gewechselt.' }
    )
    await keys(Key.ArrowUp)
    await waitUntil(async () => (await focusedLabel()) === first, { timeoutMsg: 'Pfeil nach oben kam nicht zurück.' })

    // Der Bereich gilt je Ordner und bleibt über einen Neustart.
    await restartApp()
    await openProject()
    await expect(tab('sessions')).toHaveAttribute('aria-current', 'true')
    await expect(find('#session-tree')).toBeVisible()
    // Der Bereich bleibt im Profil: Dateien wieder einstellen, damit die Fälle danach nicht betroffen sind.
    await choose('explorer')
    await expect(tab('explorer')).toHaveAttribute('aria-current', 'true')
  })

  test('Ribbon: wählt einen Bereich per Tastatur und klappt die Seitenleiste über den gewählten ein und aus (app-rahmen/65)', async () => {
    const focusedId = () => inPage(() => document.activeElement?.id)
    await choose('explorer')
    // Ein Tabstopp im Ribbon; Pfeil runter geht zu Worktrees, Enter wählt.
    await tab('explorer').focus()
    await keys(Key.ArrowDown)
    await waitUntil(async () => (await focusedId()) === 'ribbon-worktrees', {
      timeoutMsg: 'Pfeil nach unten erreicht Worktrees nicht.'
    })
    await keys(Key.Enter)
    await expect(tab('worktrees')).toHaveAttribute('aria-current', 'true')
    await expect(find('#sidebar-panel-worktrees')).toBeVisible()
    // Pos1 und Ende erreichen auch Einstellungen und Ein-/Ausklappen.
    await keys(Key.End)
    await waitUntil(async () => (await focusedId()) === 'ribbon-toggle', {
      timeoutMsg: 'Ende erreicht den Knopf nicht.'
    })
    await keys(Key.ArrowUp)
    await waitUntil(async () => (await focusedId()) === 'ribbon-settings', {
      timeoutMsg: 'Pfeil nach oben erreicht Einstellungen nicht.'
    })
    // Der gewählte Bereich klappt die Seitenleiste ein, Leertaste klappt sie wieder aus.
    await tab('worktrees').focus()
    await keys(Key.Enter)
    await expect(aside()).not.toBeVisible()
    await expect(find('nav.ribbon')).toBeVisible()
    await keys(Key.Space)
    await expect(aside()).toBeVisible()
    await choose('explorer')
  })

  test('schmales Fenster: das Ribbon bleibt, ein Bereich öffnet die Schublade, Escape gibt den Fokus ans Ribbon (app-rahmen/68)', async () => {
    const focusedId = () => inPage(() => document.activeElement?.id)
    await choose('explorer')
    try {
      await host.viewport.set(700, 700)
      await expect(aside()).not.toBeVisible()
      // Eingeklappt und ohne Knopf zum Ausklappen.
      await expect(find('nav.ribbon')).toBeVisible()
      await expect(find('#ribbon-toggle')).not.toBeAttached()
      // Der gewählte Bereich öffnet die Schublade; ein Eintrag darin öffnet sich und schließt sie.
      await tab('explorer').click()
      await expect(aside()).toBeVisible()
      await explorerRow('README.md').click()
      await expect(aside()).not.toBeVisible()
      await expect(find('.file-preview [aria-label="Inhalt der Datei"]')).toBeFocused()
      // Ein anderer Bereich öffnet sie mit seinem Inhalt, Escape schließt sie, der Fokus steht am Ribbon.
      await tab('sessions').click()
      await expect(aside()).toBeVisible()
      await expect(find('#session-tree')).toBeVisible()
      await expect(find('main.workspace')).toHaveAttribute('inert', /.*/)
      await keys(Key.Escape)
      await expect(aside()).not.toBeVisible()
      await waitUntil(async () => (await focusedId()) === 'ribbon-sessions', {
        timeoutMsg: 'Nach Escape steht der Fokus nicht am Bereich im Ribbon.'
      })
      // Der gewählte Bereich öffnet sie wieder und schließt sie.
      await tab('sessions').click()
      await expect(aside()).toBeVisible()
      await tab('sessions').click()
      await expect(aside()).not.toBeVisible()
    } finally {
      await host.viewport.clear()
    }
    await expect(aside()).toBeVisible()
    await choose('explorer')
  })

  test('Rahmen: Die Linie unter der Titelzeile reicht über die ganze Breite, jede senkrechte Linie beginnt an ihr (app-rahmen/67)', async () => {
    // Unterkante der Linie, Fensterbreite, Ränder des Arbeitsbereichs und Oberkante jeder sichtbaren senkrechten Linie.
    const frame = () =>
      inPage(() => {
        const view = document.querySelector('.app-view')
        const line = getComputedStyle(view)
        const workspace = getComputedStyle(document.querySelector('.workspace'))
        const columns = ['nav.ribbon', '#environment-explorer', '#environment-right-sidebar']
          .map((selector) => document.querySelector(selector))
          .filter((column) => column && column.getClientRects().length > 0)
          .map((column) => {
            const style = getComputedStyle(column)
            const width = Math.max(parseFloat(style.borderRightWidth), parseFloat(style.borderLeftWidth))
            return { id: column.id || column.className, top: column.getBoundingClientRect().top, width }
          })
        return {
          lineBottom: view.getBoundingClientRect().top + parseFloat(line.borderTopWidth),
          lineWidth: parseFloat(line.borderTopWidth),
          lineStyle: line.borderTopStyle,
          lineSpan: Math.round(view.getBoundingClientRect().width),
          windowWidth: document.documentElement.clientWidth,
          workspaceTop: parseFloat(workspace.borderTopWidth),
          columns
        }
      })
    const closed = async (expected) => {
      const measured = await frame()
      expect(measured.lineWidth).toBe(1)
      expect(measured.lineStyle).toBe('solid')
      expect(measured.lineSpan).toBe(measured.windowWidth)
      // Über dem Arbeitsbereich steht keine zweite Linie.
      expect(measured.workspaceTop).toBe(0)
      expect(measured.columns.map((column) => column.id).sort()).toEqual([...expected].sort())
      for (const column of measured.columns) {
        // Ohne Lücke und ohne Überstand: Die Spalte beginnt genau unter der Linie und hat ihre eigene.
        expect(column.top, column.id).toBe(measured.lineBottom)
        expect(column.width, column.id).toBe(1)
      }
    }
    const ribbonToggle = () => find('#ribbon-toggle')
    await choose('explorer')
    await expect(aside()).toBeVisible()
    await closed(['environment-ribbon', 'environment-explorer'])
    // Ribbon ausgeklappt.
    await ribbonToggle().click()
    await expect(ribbonToggle()).toHaveAttribute('aria-label', 'Leiste einklappen')
    await closed(['environment-ribbon', 'environment-explorer'])
    // Seitenleiste eingeklappt, rechte Seitenleiste offen.
    await tab('explorer').click()
    await expect(aside()).not.toBeVisible()
    await find('.right-sidebar-toggle').click()
    await expect(find('#environment-right-sidebar')).toBeVisible()
    await closed(['environment-ribbon', 'environment-right-sidebar'])
    await ribbonToggle().click()
    await expect(ribbonToggle()).toHaveAttribute('aria-label', 'Leiste ausklappen')
    await closed(['environment-ribbon', 'environment-right-sidebar'])
    await find('.right-sidebar-toggle').click()
    await expect(find('#environment-right-sidebar')).not.toBeVisible()
    await tab('explorer').click()
    await expect(aside()).toBeVisible()

    // Im hohen Kontrast bleibt die Linie stehen.
    try {
      await host.media.emulate({ forcedColors: 'active' })
      await closed(['environment-ribbon', 'environment-explorer'])
      expect(
        await inPage(() => getComputedStyle(document.querySelector('.app-view')).borderTopColor !== 'rgba(0, 0, 0, 0)')
      ).toBe(true)
    } finally {
      await host.media.emulate({ forcedColors: null })
    }

    // Im schmalen Fenster beginnen das Ribbon (eingeklappt, app-rahmen/68) und die Schublade an der Linie.
    try {
      await host.viewport.set(700, 700)
      await find('.sidebar-toggle').click()
      await expect(aside()).toBeVisible()
      const measured = await frame()
      expect(measured.lineSpan).toBe(measured.windowWidth)
      expect(measured.columns.map((column) => column.id).sort()).toEqual(['environment-explorer', 'environment-ribbon'])
      for (const column of measured.columns) expect(column.top, column.id).toBe(measured.lineBottom)
      await find('.sidebar-toggle').click()
      await expect(aside()).not.toBeVisible()
    } finally {
      await host.viewport.clear()
    }
    await expect(aside()).toBeVisible()
  })

  test('zeigt die Sessions als Baum, fasst Beendete zusammen und öffnet eine Session im Vollbild', async () => {
    await showSessions()
    // Die Vorlage ist älter als eine Woche; ein frischer Eintrag macht die beendete Session „kürzlich“.
    const finished = transcriptOf(sessionId(3))
    await appendFile(
      finished,
      `${JSON.stringify({ type: 'custom-title', sessionId: sessionId(3), customTitle: sessionTitles.finished })}\n`
    )
    await utimes(finished, new Date(), new Date())

    await expect(find('li.kind-loose')).toHaveAttribute('aria-label', /^Ohne Ticket/)
    await expect(find('li.kind-fold')).toHaveAttribute('aria-label', '1 beendete Session')
    await expect(find('li.kind-fold')).toHaveAttribute('aria-expanded', 'false')
    const closed = await labels()
    expect(closed.some((label) => label.startsWith(`${sessionTitles.review}, `))).toBe(true)
    expect(closed.some((label) => label.startsWith(`${sessionTitles.active}, `))).toBe(true)
    // Archivierte fehlen; Beendete stehen erst, wenn die Zeile „1 beendet“ aufgeklappt ist.
    expect(closed.some((label) => label.startsWith(sessionTitles.archived))).toBe(false)
    expect(closed.some((label) => label.startsWith(sessionTitles.finished))).toBe(false)
    await find('li.kind-fold').click()
    await expect(treeRow(sessionTitles.finished)).toBeVisible()
    await expect(treeRow(sessionTitles.finished)).toHaveAttribute('aria-level', '3')

    // Läuft die Session im Hintergrund, steht sie nicht mehr unter „beendet“ und lässt sich öffnen.
    await writeFile(agentsFile, JSON.stringify([...JSON.parse(seededAgents), background(sessionId(3), 'baum42')]))
    await expect(find('li.kind-fold')).not.toBeAttached()
    await expect(treeRow(sessionTitles.finished)).toHaveAttribute('aria-level', '2')
    await treeRow(sessionTitles.finished).click()
    await expect(find('.terminal-frame .xterm-screen')).toBeVisible()
    // Eine Session im Vollbild gehört zu keinem Bereich: Sessions bleibt gewählt (app-rahmen/65).
    await expect(tab('sessions')).toHaveAttribute('aria-current', 'true')
    await expect(treeRow(sessionTitles.finished)).toHaveAttribute('aria-current', 'true')
    await expect(treeRow(sessionTitles.active)).not.toHaveAttribute('aria-current', /.*/)
    await backToGrid()
  })

  test('/ im Baum öffnet die Suche mit „Sessions“: Esc schließt sie, Enter öffnet den Treffer (suche/07)', async () => {
    const appSearch = () => find('dialog.app-search')
    const field = () => find('input[role="combobox"]', appSearch())
    await showSessions()
    // Der Bereich hat kein Suchfeld mehr (Q14).
    await expect(find('#sidebar-panel-sessions input[type="search"]')).not.toBeAttached()
    await goTo('go-sessions')
    await waitUntil(() => focusIn('sessions'), { timeoutMsg: 'Der Fokus steht nicht im Session-Baum.' })
    await keys('/')
    await expect(appSearch()).toBeVisible()
    await expect(find('[role="tab"][aria-selected="true"]', appSearch())).toHaveText('Sessions', innerText)
    await expect(field()).toBeFocused()

    // Esc schließt nur die Suche, der Fokus kommt in den Baum zurück. Der Fall wartet auf diesen
    // Zustand, nicht auf ein Zeitfenster, und hängt so nicht von der Reihenfolge der Dateien ab (technik/174).
    await keys(Key.Escape)
    await expect(appSearch()).not.toBeAttached()
    await waitUntil(() => focusIn('sessions'), { timeoutMsg: 'Nach Esc steht der Fokus nicht im Session-Baum.' })

    // Enter öffnet den Treffer im Vollbild, wie ein Klick im Baum.
    await writeFile(agentsFile, JSON.stringify([...JSON.parse(seededAgents), background(sessionId(3), 'baum42')]))
    await expect(find('li.kind-fold')).not.toBeAttached()
    await keys('/')
    await expect(field()).toBeFocused()
    await keys('startseite')
    await expect(find('[role="option"][aria-selected="true"] .name', appSearch())).toHaveText(
      sessionTitles.finished,
      innerText
    )
    await keys(Key.Enter)
    await expect(appSearch()).not.toBeAttached()
    await expect(find('.terminal-frame .xterm-screen')).toBeVisible()
    await expect(treeRow(sessionTitles.finished)).toHaveAttribute('aria-current', 'true')
    await backToGrid()
  })

  test('hängt Sessions eines Tickets unter dessen Überschrift „Feature › Nr Titel“', async () => {
    await showSessions()
    try {
      await seedTicket()
      const heading = find('#session-tree li.kind-ticket')
      await expect(heading).toBeVisible({ timeout: 20_000 })
      await expect(heading).toContainText('Baum › 01 Ansicht prüfen', innerText)
      await expect(heading).toHaveAttribute('aria-level', '1')
      // Die Überschrift nennt auch, was unter ihr geschieht (671f8f12): Die Session läuft.
      await expect(heading).toHaveAttribute('aria-label', 'Baum, Ticket 01 Ansicht prüfen, 1 läuft')
      // Die Session steht gleich darunter, eine Ebene tiefer.
      const [next, level] = await inPage(() => {
        const row = document.querySelector('#session-tree li.kind-ticket').nextElementSibling
        return [row.getAttribute('aria-label'), row.getAttribute('aria-level')]
      })
      expect(next.startsWith(`${sessionTitles.active}, `)).toBe(true)
      expect(level).toBe('2')
    } finally {
      await rm(scratch, { recursive: true, force: true })
    }
    await expect(find('#session-tree li.kind-ticket')).not.toBeAttached({ timeout: 20_000 })
  })

  test('hängt eine mit „claude --bg“ gestartete Session eine Ebene tiefer unter die startende (gestartet aus)', async () => {
    await showSessions()
    const now = Date.now()
    const line = (entry) => `${JSON.stringify({ sessionId: childId, cwd: project, ...entry })}\n`
    // Erst die gestartete Session, dann der Aufruf mit der Antwort im Transkript der startenden.
    await writeFile(
      join(transcripts, `${childId}.jsonl`),
      line({
        type: 'user',
        timestamp: new Date(now).toISOString(),
        message: { role: 'user', content: 'Prüfe den Baum.' }
      }) + line({ type: 'custom-title', customTitle: 'Baumkind' })
    )
    await writeFile(
      agentsFile,
      JSON.stringify([
        ...JSON.parse(seededAgents),
        { sessionId: childId, kind: 'interactive', status: 'busy', cwd: project, startedAt: now }
      ])
    )
    const parent = sessionId(1)
    await appendFile(
      transcriptOf(parent),
      `${JSON.stringify({
        sessionId: parent,
        cwd: project,
        type: 'assistant',
        timestamp: new Date(now - 2000).toISOString(),
        message: {
          role: 'assistant',
          content: [
            {
              type: 'tool_use',
              id: 'toolu_baum42',
              name: 'Bash',
              input: { command: 'claude --bg --name=baumkind -- "Prüfe den Baum."' }
            }
          ]
        }
      })}\n` +
        `${JSON.stringify({
          sessionId: parent,
          cwd: project,
          type: 'user',
          timestamp: new Date(now).toISOString(),
          message: {
            role: 'user',
            content: [
              {
                type: 'tool_result',
                tool_use_id: 'toolu_baum42',
                content: `backgrounded · ${childId.slice(0, 8)} · baumkind`
              }
            ]
          }
        })}\n`
    )

    await expect(treeRow('Baumkind')).toBeVisible({ timeout: 30_000 })
    // „gestartet aus“ kommt erst mit der nächsten Meldung nach der ersten Liste: Das Kind rückt dann unter die Startende.
    const placement = () =>
      inPage((title) => {
        const rows = [...document.querySelectorAll('#session-tree li[role="treeitem"]')]
        const at = rows.findIndex((row) => row.getAttribute('aria-label')?.startsWith(`${title}, `))
        const child = rows[at + 1]
        return [
          Number(rows[at]?.getAttribute('aria-level')),
          Number(child?.getAttribute('aria-level')),
          !!child?.getAttribute('aria-label')?.startsWith('Baumkind, ')
        ]
      }, sessionTitles.review)
    await waitUntil(
      async () => {
        const [parentLevel, childLevel, followsParent] = await placement()
        return followsParent && childLevel === parentLevel + 1
      },
      { timeout: 30_000, timeoutMsg: 'Die gestartete Session steht nicht unter der startenden.' }
    )
    // Zugeklappt verschwindet das Kind, aufgeklappt kommt es zurück.
    await treeRow(sessionTitles.review).focus()
    await keys(Key.ArrowLeft)
    await expect(treeRow('Baumkind')).not.toBeAttached()
    await keys(Key.ArrowRight)
    await expect(treeRow('Baumkind')).toBeVisible()
  })
})
