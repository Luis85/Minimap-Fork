// Job 12 „Nichts verlieren“, Use Case 12 (job.md), release/08. Native Dialogtasten, Maus und Profilspeicher.
// Der Ersatz für `gh` protokolliert die Kontoabfrage und einen etwaigen Versand.
import { host } from '../../support/driver.mjs'
import { configureFeedback, feedbackCalls } from '../../support/feedback-cli.mjs'
import { Key, byRole, expect, keys, pointer, test } from '../../support/harness.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import {
  button,
  description,
  dialog,
  expectFakeAccount,
  issuePosts,
  openDraft,
  openFromMenu,
  feedbackPreviewButton,
  publish,
  readProfile,
  repository,
  text,
  title,
  useFeedbackStartState
} from './feedback-test.mjs'

const protectedTitle = 'E2E-Rückmeldung mit Eingabeschutz'
const oversizedTitle = protectedTitle.padEnd(257, 'x')

nordlicht(({ startPage }) => {
  useFeedbackStartState(startPage, [protectedTitle, oversizedTitle])

  test.describe('Nichts verlieren › Feedback beim Bearbeiten schützen', () => {
    // 1. Im kleinen Fenster Feedback öffnen und 257 Zeichen eingeben → Kopieren bleibt sichtbar, Vorschau gesperrt.
    // 2. Esc drücken und mit Umschalt+Tab und Tab durch die Rückfrage gehen → der Fokus bleibt bei den Antworten.
    // 3. Noch einmal Esc drücken → nur die Rückfrage verschwindet, der ganze Titel bleibt.
    // 4. Titel kürzen und Beschreibung schreiben → im Profil gespeichert, Vorschau bedienbar.
    // 5. Auf „Vorschau“ klicken → öffentliches Ziel und Konto, genau eine Kontoabfrage beim Ersatz.
    // 6. Nach der Antwort an derselben Stelle klicken → weiterhin Entwurf, kein Versand ausgelöst.
    // 7. Schließen und den Entwurf erneut öffnen → Eingaben wieder da, auch im Profil weiterhin Entwurf und kein POST.
    test('Esc erhält den zu langen Titel und der zweite Klick lässt die Rückmeldung im Entwurf', async () => {
      const details = 'Die korrigierte Rückmeldung soll als Entwurf erhalten bleiben.'
      const overLimit = () => text('Deine Eingabe ist zu lang zum Speichern. Kürze sie oder kopiere den Text.')
      const discardQuestion = () => byRole('alertdialog', 'Ungesicherte Änderungen wirklich verwerfen?', dialog())
      const entry = () => dialog().getByRole('button', { name: protectedTitle })
      await configureFeedback('online')

      await test.step('Im kleinen Fenster Feedback öffnen und einen Titel mit 257 Zeichen eingeben', async () => {
        await host.viewport.set(640, 420)
        await openFromMenu()
        await title().fill(oversizedTitle)
        await expect(overLimit()).toBeVisible()
        await expect(feedbackPreviewButton()).toBeDisabled()
        await expect(button('Text kopieren')).toBeInViewport({ ratio: 1 })
      })
      await test.step('Esc drücken und mit der Tastatur in der Rückfrage bleiben', async () => {
        await keys(Key.Escape)
        await expect(discardQuestion()).toBeVisible()
        const cancel = byRole('button', 'Abbrechen', discardQuestion())
        await expect(cancel).toBeFocused()
        await keys(Key.Shift, Key.Tab)
        await expect(byRole('button', 'Änderungen verwerfen', discardQuestion())).toBeFocused()
        await keys(Key.Tab)
        await expect(cancel).toBeFocused()
      })
      await test.step('Noch einmal Esc drücken und den vollständigen Titel wiedersehen', async () => {
        await keys(Key.Escape)
        await expect(discardQuestion()).toBeHidden()
        await expect(title()).toBeVisible()
        await expect(title()).toHaveValue(oversizedTitle)
        await expect(overLimit()).toBeVisible()
        await host.viewport.clear()
      })
      await test.step('Den Titel kürzen und die Beschreibung eingeben', async () => {
        await title().fill(protectedTitle)
        await expect(text('Im Profil gespeichert')).toBeVisible()
        await description().fill(details)
        await expect(overLimit()).toBeHidden()
        await expect(feedbackPreviewButton()).toBeEnabled()
      })
      const previewPoint =
        await test.step('Vorschau anklicken und das öffentliche Ziel mit dem GitHub-Konto sehen', async () => {
          await expect(publish()).toBeHidden()
          expect(await feedbackCalls()).toEqual([])
          // Die beiden Klicks müssen dieselbe Fensterposition treffen, auch wenn dort ein anderer Knopf erscheint.
          await feedbackPreviewButton().scrollIntoViewIfNeeded()
          const box = await feedbackPreviewButton().boundingBox()
          if (!box) throw new Error('Vorschau fehlt vor dem Klick.')
          const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
          await pointer.move(point.x, point.y)
          await pointer.down()
          await pointer.up()
          await expect(text('Alle können dieses Issue auf GitHub lesen.')).toBeVisible()
          await expect(dialog()).toContainText(repository)
          await expect(text('@Ada')).toBeVisible()
          await expect(publish()).toBeEnabled()
          await expectFakeAccount()
          return point
        })
      await test.step('Nach der Antwort an derselben Stelle erneut klicken', async () => {
        await pointer.move(previewPoint.x, previewPoint.y)
        await expectFakeAccount()
        await pointer.down()
        await pointer.up()
        await expect(feedbackPreviewButton().or(publish())).toBeEnabled()
        await expect(entry().getByText('Entwurf', { exact: true })).toBeVisible()
        await expectFakeAccount()
      })
      await test.step('Schließen und den unveröffentlichten Entwurf erneut öffnen', async () => {
        await button('Schließen').click()
        await expect(dialog()).toBeHidden()
        await openFromMenu()
        await openDraft(protectedTitle)
        await expect(title()).toHaveValue(protectedTitle)
        await expect(description()).toHaveValue(details)
        await expect(feedbackPreviewButton()).toBeEnabled()
        await expect(entry().getByText('Entwurf', { exact: true })).toBeVisible()
        await button('Schließen').click()
        await expect(dialog()).toBeHidden()
        const rows = (await readProfile()).drafts.filter(({ fields }) => fields.title === protectedTitle)
        expect(rows).toHaveLength(1)
        expect(rows[0].fields.description).toBe(details)
        expect(rows[0].status.kind).toBe('draft')
        await expectFakeAccount()
        expect(await issuePosts()).toEqual([])
      })
    })
  })
})
