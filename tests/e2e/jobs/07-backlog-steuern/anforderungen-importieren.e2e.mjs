// Job 07 „Backlog steuern“, Use Case 10 (job.md): „Anforderungen importieren“ liest die erfundene Quelle
// fixtures/workflow-board/import/quelle/ (workflow-board/62). Den Ordnerdialog des Systems ersetzt `withDialogs`.
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { byRole, expect, find, test } from '../../support/harness.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import { pick, withDialogs } from '../../support/shared.mjs'
import {
  backlog,
  board,
  cardTitle,
  featureRow,
  sidebarFeature,
  openBacklog,
  readSettings,
  scratch,
  useStartState
} from './ausgangslage.mjs'

const source = fileURLToPath(new URL('../../../../fixtures/workflow-board/import/quelle', import.meta.url))
const dialog = () => byRole('dialog', 'Anforderungen importieren')

nordlicht(({ openProject }) => {
  test.describe('Backlog steuern › Anforderungen importieren', () => {
    useStartState()

    test('Die Anforderungen aus dem gewählten Ordner stehen als Epics, Features und Tickets im Feature Backlog', async () => {
      await withDialogs(async ({ choose }) => {
        await test.step('Umgebung Nordlicht öffnen, im Feature Backlog „⋯“ und „Anforderungen importieren …“', async () => {
          await openProject()
          await openBacklog()
          await byRole('button', 'Weitere Aktionen', backlog()).click()
          await byRole('menuitem', 'Anforderungen importieren …').click()
          await expect(dialog()).toBeVisible()
          await expect(find('button=Importieren', dialog())).toBeDisabled()
        })

        await test.step('„Ordner wählen …“ und im Ordnerdialog die Quelle wählen', async () => {
          await pick(choose, source)
          await find('button*=Ordner wählen', dialog()).click()
          await expect(dialog()).toContainText('34 Dateien gelesen')
          await expect(byRole('rowheader', 'PBI', dialog())).toBeVisible()
        })

        await test.step('„Vorschau“ zählt, was entsteht', async () => {
          await find('button*=Vorschau', dialog()).click()
          await expect(byRole('region', 'Vorschau', dialog())).toContainText('3 Epics')
          await expect(byRole('region', 'Vorschau', dialog())).toContainText('7 Features')
        })

        await test.step('„Importieren“ schreibt und nennt das Ergebnis', async () => {
          await find('button*=Importieren', dialog()).click()
          await expect(dialog()).toContainText(/\d+ Dateien angelegt/)
          await expect(dialog()).toContainText('3 Epics')
        })

        await test.step('„Zum Feature Backlog“ zeigt die neuen Epics ohne Neuladen', async () => {
          await find('button*=Zum Feature Backlog', dialog()).click()
          await expect(dialog()).not.toBeAttached()
          await expect(featureRow('Ausleihe digital')).toBeVisible()
          await expect(featureRow('Veranstaltungen')).toBeVisible()
        })

        await test.step('Feature „Online-Verlängerung“ in der Seitenleiste öffnen: das Board mit dem Ticket', async () => {
          await sidebarFeature('Online-Verlängerung').click()
          await expect(cardTitle('PBI-101 Verlängerung im Konto', 'Online-Verlängerung')).toBeVisible()
          await expect(board('Online-Verlängerung')).toBeVisible()
        })

        await test.step('Dateien und Einstellungen: Herkunft im Ticket, Zuordnung je Ordner gemerkt', async () => {
          const spec = await readFile(join(scratch, 'online-verlaengerung', 'spec.md'), 'utf8')
          expect(spec).toContain('imported_from: "Features/Online-Verlängerung.md"')
          const remembered = Object.values((await readSettings()).requirementsImport ?? {})
          expect(remembered.map((mapping) => mapping.types?.PBI)).toEqual([{ level: 'ticket', ticketType: 'task' }])
        })
      })
    })
  })
})
