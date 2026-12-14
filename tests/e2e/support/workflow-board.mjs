import { mkdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { exists, expect, find, test } from './harness.mjs'
import { project } from './shared.mjs'

// Hilfen und Tickets für das, was von 04-workflow-board blieb (technik/212), und für 32b-suche-quellen.

export const scratch = join(project, '.scratch')
// Die geteilte Workflow-Konfiguration liegt in `.minimap/`, unabhängig vom Basisordner.
export const minimapDir = join(project, '.minimap')
const ticket = (name) => join(scratch, 'alpha', 'issues', name)
export const card = (number) =>
  find(`//article[contains(@class, "card")][.//span[@class="ticket-id" and normalize-space(.)="#${number}"]]`)
export const details = () => find('aside.ticket-details')
/**
 * In einem schmalen Fenster (Windows in CI) liegen offene Ticket-Details
 * über dem Board: vor Klicks ins Board erst schließen.
 */
export const closeDetails = async () => {
  const close = find('aside.ticket-details button[aria-label="Details ausblenden (Esc)"]')
  if (await exists(close)) {
    await close.click()
    await expect(find('aside.ticket-details')).not.toBeAttached()
  }
}
/** Frische Tickets vor jedem Fall, aufgeräumt nach der Datei; im `test.describe` der Datei aufrufen. */
export function useBoardTickets() {
  test.beforeEach(async () => {
    await rm(scratch, { recursive: true, force: true })
    await rm(minimapDir, { recursive: true, force: true })
    await mkdir(join(scratch, 'alpha', 'issues'), { recursive: true })
    // Alte Tracker-Dateien ohne Frontmatter, wie im Repo.
    // Die Beschreibung eines Features steht nur im Frontmatter.
    await writeFile(join(scratch, 'alpha', 'spec.md'), '---\ndescription: "Erstes Feature."\n---\n# Alpha\n')
    await writeFile(
      ticket('01-eins.md'),
      '# 01: Eins\n\n**What to build:** Grundlage.\n\n**Status:** resolved\n\n- [x] fertig\n'
    )
    await writeFile(
      ticket('02-zwei.md'),
      '# 02: Zwei\n\n**What to build:** Baut auf Eins auf.\n\n**Blocked by:** 01\n\n' +
        '**Status:** ready-for-agent — mit Kommentar\n\n## Abnahmekriterien\n\n- [ ] a\n- [ ] b\n\n## Comments\n'
    )
    // Ein langer Titel mit einem langen Wort für die Prüfung im schmalen Fenster.
    await writeFile(
      ticket('03-drei.md'),
      '# 03: Drei mit einem langen Titel und der ' +
        'Donaudampfschifffahrtsgesellschaftskapitänsmützenhalterungsvorschrift\n\n' +
        // Eine lange Beschreibung: In der Liste darf sie die Tabelle nicht verbreitern (workflow-board/46).
        `**What to build:** ${'Eine Beschreibung, die über viele Zeilen ginge, wenn sie nicht umbräche. '.repeat(6)}\n\n` +
        '**Blocked by:** 09\n\n**Status:** needs-info\n'
    )
  })

  test.afterAll(async () => {
    await rm(scratch, { recursive: true, force: true })
    await rm(minimapDir, { recursive: true, force: true })
    await rm(join(project, 'docs', 'features'), { recursive: true, force: true })
  })
}
