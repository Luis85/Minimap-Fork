// Job 18 „Vom Handy aus weiterarbeiten“, Use Case 6 (job.md, remote-control/143): Der Agent legt in seinem Chat einen
// Bericht an, das Handy öffnet ihn und das Ticket darin. Wie er in den
// Speicher kommt: seite-im-chat.mjs. Wer Berichte anlegen darf und was ein Verweis findet, prüfen
// tests/unit/main/remote-control/ und tests/unit/main/adapters/remote-control/pages.test.ts.
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { byRole, expect, test } from '../../support/harness.mjs'
import { removeDecisions, storedQuestion } from '../../support/decisions.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import { project } from '../../support/shared.mjs'
import { useStartState } from './ausgangslage.mjs'
import { answer, chatWithAgent, order, publishInChat } from './seite-im-chat.mjs'

const area = join(project, '.scratch', 'fahrplan')
const ticket = 'fahrplan/01'

/** Der Bericht dieser Session; er nennt ein Ticket des Projekts und eines, das es nicht gibt. */
function report(session) {
  const record = storedQuestion('stand', session, { title: 'Stand der Arbeit', purpose: 'report', state: 'published' })
  const content = {
    ...{ type: 'report', title: 'Stand der Arbeit', revision: 'r1' },
    summary: `${ticket} ist fertig, fremd/9 kennt niemand.`,
    findings: [],
    // Ohne Befund und ohne Tabelle wäre der Bericht leer, und der Speicher nähme ihn nicht an.
    tables: [
      {
        ...{ id: 'arbeit', title: 'In Arbeit' },
        columns: [{ key: 'was', label: 'Was', kind: 'text' }],
        rows: [{ rowId: 'eins', cells: ['Anzeige'] }]
      }
    ]
  }
  const revisions = record.revisions.map((revision) => ({
    ...revision,
    interaction: { ...revision.interaction, level: 'quick', content }
  }))
  return { ...record, revisions }
}

nordlicht(({ restartAndOpenProject }) => {
  test.describe('Vom Handy aus weiterarbeiten › Einen Bericht lesen', () => {
    useStartState()
    test.afterEach(async () => {
      await removeDecisions()
      await rm(area, { recursive: true, force: true })
    })

    // 1. Umgebung öffnen, freigeben, „Beim Start von Minimap aktivieren“, Handy koppeln, Auftrag vom Handy → die Antwort.
    // 2. Der Agent legt einen Bericht an → im selben Chat erscheint seine Karte, ohne dass die Seite neu lädt.
    // 3. Karte antippen → der Bericht; nur das Ticket des Projekts lässt sich antippen.
    // 4. Ticket antippen → sein Text; „Zurück“ → der Bericht; „Zurück“ → der Chat mit der Karte.
    // 5. „Projekte“, „Berichte“ → derselbe Bericht; die Handyseite meldete keinen Fehler.
    test('Die Karte erscheint im Chat, öffnet den Bericht und das Ticket darin, und „Zurück“ führt an dieselbe Stelle', async () => {
      test.setTimeout(120_000)
      const { page, port } = await test.step('Freigeben, koppeln, Auftrag vom Handy: die Antwort', async () => {
        await mkdir(join(area, 'issues'), { recursive: true })
        await writeFile(join(area, 'issues', '01-anzeige.md'), '# 01: Anzeige prüfen\n\nAbfahrten in Echtzeit.\n')
        return chatWithAgent(restartAndOpenProject)
      })
      const card = page.getByRole('button', { name: /^Stand der Arbeit/ })

      await test.step('Der Agent legt den Bericht an: Seine Karte erscheint im Chat', async () => {
        await publishInChat(restartAndOpenProject, port, (session) => ({ stand: report(session) }))
        await expect(card).toBeVisible({ timeout: 30_000 })
        expect(await page.evaluate(() => Reflect.get(window, 'sameLoad'))).toBe(true)
      })

      await test.step('Karte antippen: der Bericht; ein Ziel außerhalb des Projekts bleibt Text', async () => {
        await card.click()
        await expect(byRole('heading', 'Stand der Arbeit', page)).toBeVisible()
        await expect(byRole('button', ticket, page)).toBeVisible()
        await expect(page.getByText('fremd/9')).toBeVisible()
        await expect(byRole('button', 'fremd/9', page)).not.toBeAttached()
      })

      await test.step('Ticket antippen und zweimal „Zurück“: der Bericht, dann der Chat', async () => {
        await byRole('button', ticket, page).click()
        await expect(page.getByText('Abfahrten in Echtzeit.')).toBeVisible()
        await byRole('button', 'Zurück', page).click()
        await expect(byRole('button', ticket, page)).toBeFocused()
        await byRole('button', 'Zurück', page).click()
        await expect(card).toBeFocused()
        await expect(byRole('log', order, page).getByText(answer)).toBeVisible()
      })

      await test.step('„Berichte“ unter den Projekten nennt ihn auch', async () => {
        await byRole('button', 'Zurück', page).click()
        await page
          .getByRole('navigation')
          .getByRole('button', { name: /^Projekte/ })
          .click()
        await byRole('button', 'Berichte', page).click()
        await expect(card).toBeVisible()
      })
    })
  })
})
