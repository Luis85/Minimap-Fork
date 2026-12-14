// Ausgangslage für Job 07 „Backlog steuern“ (job.md): Nordlicht und dazu das Feature Alpha unter `.scratch/`
// mit drei Tickets im alten Format, frisch vor jeder Journey. Was eine Journey an Einstellungen, Konfiguration
// oder Dateien außerhalb von `.scratch/` ändert, stellt `afterEach` zurück.
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { byRole, e2eRoot, expect, find, inPage, keys, test, waitUntil } from '../../support/harness.mjs'
import { host } from '../../support/driver.mjs'
import { project } from '../../support/shared.mjs'

export const scratch = join(project, '.scratch')
/** Die geteilte Workflow-Konfiguration des Ordners. */
const minimapDir = join(project, '.minimap')
/** Der Basisordner, den Use Case 7 einstellt. */
export const featuresDir = join(project, 'docs', 'features')
/** Die lokale Workflow-Konfiguration im Profil. */
export const localConfig = join(e2eRoot, 'profile', 'workflow.json')
export const agentsFile = join(e2eRoot, 'agents.json')
export const ticket = (name) => join(scratch, 'alpha', 'issues', name)
export const readTicket = (name) => readFile(ticket(name), 'utf8')
/** Die Einstellungen der App auf der Platte. */
export const readSettings = async () =>
  JSON.parse(await readFile(join(await host.paths.userData(), 'settings.json'), 'utf8'))

/** Was die Journeys an Einstellungen ändern; `afterEach` setzt sie zurück. */
const settingKeys = ['workflowOpenOnly', 'workflowLayout', 'workflowTicketSession', 'workflowBugSession']
export const zwei =
  '# 02: Zwei\n\n**What to build:** Baut auf Eins auf.\n\n**Blocked by:** 01\n\n' +
  '**Status:** ready-for-agent — mit Kommentar\n\n## Abnahmekriterien\n\n- [ ] a\n- [ ] b\n\n## Comments\n'

async function seedAlpha() {
  await rm(scratch, { recursive: true, force: true })
  await rm(minimapDir, { recursive: true, force: true })
  await mkdir(join(scratch, 'alpha', 'issues'), { recursive: true })
  // Die Beschreibung eines Features steht nur im Frontmatter; die Tickets ohne Frontmatter, wie im Repo.
  await writeFile(join(scratch, 'alpha', 'spec.md'), '---\ndescription: "Erstes Feature."\n---\n# Alpha\n')
  await writeFile(
    ticket('01-eins.md'),
    '# 01: Eins\n\n**What to build:** Grundlage.\n\n**Status:** resolved\n\n- [x] fertig\n'
  )
  await writeFile(ticket('02-zwei.md'), zwei)
  await writeFile(ticket('03-drei.md'), '# 03: Drei\n\n**Blocked by:** 09\n\n**Status:** needs-info\n')
}

/** Über die App wie ein Klick: Der Hauptprozess liest `settings.json` nur einmal (app-rahmen/50). */
function setSettings(values) {
  return inPage(
    (changes) =>
      Promise.all(Object.entries(changes).map(([key, value]) => window.minimap.settings.set({ key, value }))),
    values
  )
}

/**
 * Der erste Auftrag einer Session aus dem Board, in `.minimap/workflow.json`. Mit „langsamer Start“ gelingt
 * `claude --bg` ohne Terminal und Rückfrage (tests/fakes/platform.ts); vor `openProject()` aufrufen.
 */
export async function startsWithoutQuestion() {
  await mkdir(minimapDir, { recursive: true })
  await writeFile(join(minimapDir, 'workflow.json'), JSON.stringify({ version: 1, prompt: 'langsamer Start' }))
}

/** Hängt die Hooks des Jobs an den umgebenden `describe`. */
export function ausgangslage() {
  let settingsBefore
  test.beforeEach(async () => {
    await seedAlpha()
    // Die Einstellungen gelten für alle Fenster; ein Fall davor kann Liste oder „Nur offene“ gewählt haben.
    settingsBefore = await inPage(() => window.minimap.settings.all())
    await setSettings({ workflowOpenOnly: false, workflowLayout: 'board' })
  })
  test.afterEach(async () => {
    await setSettings(Object.fromEntries(settingKeys.map((key) => [key, settingsBefore[key]])))
    await rm(featuresDir, { recursive: true, force: true })
    await rm(localConfig, { force: true })
  })
  test.afterAll(async () => {
    await rm(scratch, { recursive: true, force: true })
    await rm(minimapDir, { recursive: true, force: true })
  })
}

export const backlog = () => byRole('region', 'Feature Backlog')
/** Die Zeile eines Features im Feature Backlog. */
export const featureRow = (title) => find(`button*=${title}`, backlog())
/** Das Board eines Features, benannt nach seinem Titel. */
export const board = (title = 'Alpha') => byRole('region', title)
/** Eine Spalte des Boards, benannt nach ihrer Überschrift. */
export const column = (title, feature = 'Alpha') => byRole('region', title, board(feature))
/** Die Karte eines Tickets, über den Knopf mit seinem Titel. */
export const cardTitle = (title, feature = 'Alpha') => byRole('button', title, board(feature))
export const details = () => byRole('complementary', 'Ticket-Details')
/** Kopf der Session im Vollbild: der Chip ihres Tickets. */
export const ticketChip = (number, feature = 'Alpha') =>
  byRole('button', `Ticket #${number} aus ${feature} im Board öffnen`)

/** Das Feature Backlog über die Seitenleiste; die Ansichten stehen im Reiter „Work“. */
export async function openBacklog() {
  await byRole('tab', 'Work').click()
  await find('button*=Feature Backlog', byRole('navigation', 'Ansichten')).click()
  await expect(backlog()).toBeVisible()
}

/** Feature Backlog, dann das Board des Features. */
export async function openBoard(title = 'Alpha') {
  await openBacklog()
  await featureRow(title).click()
  await expect(board(title)).toBeVisible()
}

/** Ob die Datei so ist, wie `check` es will; liest nach, bis `expect` aufgibt, und nennt dann ihren Inhalt. */
export async function fileMatches(path, check) {
  let text = ''
  await expect
    .poll(async () => {
      text = await readFile(path, 'utf8').catch(() => '')
      return check(text)
    })
    .toBe(true)
    .catch((error) => {
      throw new Error(`${path} ist nicht wie erwartet:\n${JSON.stringify(text)}`, { cause: error })
    })
}

/** Das nachgebaute `claude --bg` im Terminal fragt nach dem Vertrauen (tests/e2e/fixtures/fake-claude-bg.cjs). */
export async function answerTrust(key) {
  await waitUntil(
    async () =>
      // ohne Namen: Das Terminal des Starts hat keinen zugänglichen Namen; der Text steht nur in den Zeilen von xterm.
      (await inPage(() => document.querySelector('.start-terminal .xterm-rows')?.textContent ?? '')).includes(
        'Vertraust du diesem Ordner?'
      ),
    { timeoutMsg: 'Das nachgebaute claude fragt nicht nach dem Vertrauen.' }
  )
  await keys(key)
}

/** Temporäre Dateien, die neben den Tickets liegen blieben. */
export const leftovers = async () =>
  (await readdir(dirname(ticket('02-zwei.md')))).filter((name) => name.endsWith('.tmp'))
