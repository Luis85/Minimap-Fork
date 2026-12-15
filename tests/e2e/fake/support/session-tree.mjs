import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { projectName } from '../../fixtures/fixtures.mjs'
import {
  expect,
  find,
  findAll,
  inPage,
  restartApp,
  switchTo,
  waitUntil,
  windows,
  e2eRoot
} from '../../support/harness.mjs'
import { expectWindows, showStartPage, startTitle, windowTitles } from './shared.mjs'
import { host } from '../../support/driver.mjs'

// Hilfen der Fälle zum Session-Baum (22-session-baum, 22b-session-baum-menue).

export const root = e2eRoot
export const project = join(root, projectName)
export const transcripts = join(root, 'claude', 'projects', project.replace(/[^a-zA-Z0-9]/g, '-'))
export const agentsFile = join(root, 'agents.json')
export const settingsFile = join(root, 'profile', 'settings.json')
export const scratch = join(project, '.scratch', 'baum')
export const sessionId = (number) => `00000000-0000-4000-8000-${String(number).padStart(12, '0')}`
/** Die gestartete Session: Ihre ID beginnt anders als die der Vorlage, denn die kurze ID im Transkript muss sie eindeutig nennen. */
export const childId = 'abcd1234-0000-4000-8000-000000000016'
export const transcriptOf = (id) => join(transcripts, `${id}.jsonl`)

/** Ein Bereich im Ribbon (app-rahmen/65). */
export const tab = (name) => find(`#ribbon-${name}`)
/** Wählt einen Bereich im Ribbon; ein Klick auf den schon gewählten klappte die Seitenleiste ein. */
export async function choose(name) {
  if ((await tab(name).getAttribute('aria-current')) !== 'true') await tab(name).click()
  await expect(tab(name)).toHaveAttribute('aria-current', 'true')
}
export const aside = () => find('aside#environment-explorer')
const treeRows = () => findAll('#session-tree li[role="treeitem"]')
export const treeRow = (title) => find(`#session-tree li[aria-label^="${title}, "]`)
export const separator = () => find('[role="separator"][aria-label="Breite der Seitenleiste"]')
export const explorerRow = (name) => find(`[role="treeitem"]*=${name}`)
export const labels = () => treeRows().evaluateAll((rows) => rows.map((row) => row.getAttribute('aria-label')))
/** Der Fokus steht in diesem Baum (der Baum des Bereichs selbst oder eine Zeile darin). */
export const focusIn = (panel) =>
  inPage((wanted) => !!document.activeElement?.closest(`#sidebar-panel-${wanted} [role="tree"]`), panel)

/** Gehe zu › … über das Menü, im Fenster des Projekts, wie die Kürzel es auslösen. */
export const goTo = (id) => host.menu.clickId(id, { window: { containing: projectName } })

/** Öffnet das Projekt von der Startseite und wartet, bis das Raster da ist. */
export async function openProject() {
  await expect(find('h1=Startseite')).toBeVisible()
  const known = windows()
  await find(`button*=${projectName}`).click()
  const handle = await waitUntil(() => windows().find((candidate) => !known.includes(candidate)), {
    timeoutMsg: 'Es wurde kein neues Fenster geöffnet.'
  })
  await switchTo(handle)
  await expect(find('button*=Beendet (')).toBeVisible()
}

/** Eine Session, die im Hintergrund läuft und sich deshalb im Vollbild öffnen lässt. */
export const background = (id, attachId) => ({
  sessionId: id,
  id: attachId,
  kind: 'background',
  status: 'idle',
  cwd: project,
  startedAt: Date.now()
})

/** Der Session-Baum im Workspace über „Gehe zu › Sessions“ (Strg+Umschalt+S): Die Seite im Hauptbereich bleibt, auch ein Vollbild. */
export async function showSessions() {
  if ((await tab('workspace').getAttribute('aria-current')) !== 'true') await goTo('go-sessions')
  else if (!(await aside().isVisible())) await tab('workspace').click()
  await expect(tab('workspace')).toHaveAttribute('aria-current', 'true')
  await expect(find('#session-tree')).toBeVisible()
}

/** Zurück ins Raster über den Abschnitt Sessions im Workspace, damit der nächste Fall von dort ausgeht. */
export async function backToGrid() {
  await choose('explorer')
  await showSessions()
  const link = find('#sidebar-heading-sessions button.heading-link')
  if ((await link.getAttribute('aria-current')) !== 'page') await link.click()
  await expect(find('h1=Sessions')).toBeVisible()
}

/** Ein Feature „Baum“ mit Ticket 01, an dem eine Session hängt (sonst die aktive). */
export async function seedTicket(linked = sessionId(2)) {
  await mkdir(join(scratch, 'issues'), { recursive: true })
  await writeFile(join(scratch, 'spec.md'), '---\ndescription: "Test des Session-Baums."\n---\n# Baum\n')
  await writeFile(
    join(scratch, 'issues', '01-ansicht.md'),
    `---
sessions: ["${linked}"]
---
# 01: Ansicht prüfen

**What to build:** Die Ansicht.

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] a
`
  )
}

/** Das offene Kontextmenü des Baums und seine Einträge. */
export const treeMenu = () => find('.session-tree-panel [role="menu"]')
export const menuEntries = () =>
  findAll('.session-tree-panel [role="menuitem"]').evaluateAll((items) =>
    items.map((item) => item.querySelector('span').textContent.trim())
  )
export const focusedKey = () => inPage(() => document.activeElement?.getAttribute('data-key'))

/**
 * Die Startseite als einziges Fenster, ohne Neustart (technik/201): Die Datei davor lässt oft das
 * Fenster einer Umgebung offen; Datei → Startseite holt sie, die übrigen Fenster gehen zu. Klappt
 * das nicht, startet die App neu wie früher.
 */
export async function onlyStartPage() {
  try {
    if (!(await windowTitles()).includes(startTitle)) await showStartPage()
    await host.window.closeAllExcept(startTitle)
    await expectWindows(startTitle)
    await switchTo(await waitUntil(() => windows().length === 1 && windows()[0]))
    await expect(find('h1=Startseite')).toBeVisible()
  } catch (error) {
    console.warn(`Startseite ohne Neustart nicht erreicht: ${error instanceof Error ? error.message : error}`)
    await restartApp()
  }
}
