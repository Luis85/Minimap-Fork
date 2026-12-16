// Job 02 „Sehen, wo ich gebraucht werde“, Use Case 5 (job.md). Fortsetzen startet den Ersatz für
// Claude Code (`claude --bg --resume`), der die Bestätigung des Ordners verlangt; dass die Session
// danach läuft, meldet `agents.json` wie `claude agents`. Weil die Vorlage schon Sessions im Ordner hat,
// fragt die App vor dem Fortsetzen nach einem zweiten Schreiber.
import { sessionTitles } from '../../fixtures/fixtures.mjs'
import { byRole, expect, find, innerText, page, test } from '../../support/harness.mjs'
import { confirmParallel, writerQuestion } from '../../support/shared.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import { useStartState, background, sessionId } from './ausgangslage.mjs'

const ended = () => byRole('button', /^Beendet \(/)
const failure = () => find('[role="alert"][data-failure-kind]')

nordlicht(({ openProject }) => {
  test.describe('Sehen, wo ich gebraucht werde › Beendete Session fortsetzen', () => {
    const { run } = useStartState()

    test('Fortsetzen nennt den Grund von Claude Code; läuft die Session, steht sie wieder im Raster', async () => {
      await test.step('Umgebung öffnen, „Beendet (1)“: die beendete Session', async () => {
        await openProject()
        await ended().click()
        await expect(byRole('button', new RegExp(`^${sessionTitles.finished}`), page().getByRole('main'))).toBeVisible()
      })

      await test.step('„Fortsetzen“: die App fragt, ob ein zweiter Auftrag in den Ordner schreiben darf', async () => {
        await byRole('button', 'Fortsetzen').click()
        await expect(writerQuestion()).toBeVisible()
      })

      await test.step('„Einmal parallel starten“: Claude Code verlangt die Bestätigung des Ordners', async () => {
        await confirmParallel()
        await expect(failure()).toHaveAttribute('data-failure-kind', 'workspace-trust')
      })

      await test.step('Die Meldung nennt den Grund in Worten, nicht „Das hat nicht geklappt“', async () => {
        await expect(failure()).toHaveText(
          /^(?!.*Das hat nicht geklappt).*Claude Code verlangt eine Bestätigung für diesen Ordner\./s,
          innerText
        )
      })

      await test.step('Die Session läuft im Hintergrund: „Keine beendeten Sessions.“', async () => {
        await run(background(sessionId(3), 'fortgesetzt'))
        await expect(page().getByText('Keine beendeten Sessions.', { exact: true })).toBeVisible()
      })

      await test.step('Zurück: ihre Kachel steht im Raster', async () => {
        await byRole('button', 'Sessions').click()
        await expect(byRole('button', `Session öffnen: ${sessionTitles.finished}`)).toBeVisible()
      })

      await test.step('„Beendet (0)“ ist gesperrt', async () => {
        await expect(ended()).toBeDisabled()
      })
    })
  })
})
