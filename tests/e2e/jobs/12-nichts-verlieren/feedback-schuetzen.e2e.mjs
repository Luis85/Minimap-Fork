// Job 12 „Nichts verlieren“, Use Case 12 (job.md), release/08. Native Dialogtasten, Maus, Fenster und Profilspeicher.
// Der Ersatz für `gh` protokolliert die Kontoabfrage und einen etwaigen Versand.
import { projectName } from '../../fixtures/fixtures.mjs'
import { host } from '../../support/driver.mjs'
import {
  configureFeedback,
  feedbackCalls,
  heldFeedbackIssueCreated,
  releaseFeedbackResponse
} from '../../support/feedback-cli.mjs'
import { Key, byRole, expect, keys, pointer, switchTo, test } from '../../support/harness.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import { expectWindows, showStartPage, startTitle } from '../../support/shared.mjs'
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
const pendingTitle = 'E2E-Rückmeldung mit ausstehender Antwort'
const sharedTitle = 'E2E-Rückmeldung in zwei Fenstern'
const issueUrl = `https://github.com/${repository}/issues/42`

async function savedStatus(draftTitle) {
  return (await readProfile()).drafts.find(({ fields }) => fields.title === draftTitle)?.status
}

function headerStatus(feedbackDialog) {
  // ohne Namen: Der Status im Dialogkopf hat nur seinen sichtbaren Inhalt als Bezeichnung.
  return feedbackDialog.locator('header').getByRole('status')
}

async function expectSendingDraft(feedbackDialog, draftTitle) {
  const entry = feedbackDialog.getByRole('button', { name: draftTitle })
  const post = byRole('region', draftTitle, feedbackDialog)
  await expect(feedbackDialog).toBeVisible()
  await expect(headerStatus(feedbackDialog).filter({ hasText: /^Sendet …$/ })).toBeVisible()
  await expect(entry.getByText('Sendet …', { exact: true })).toBeVisible()
  await expect(byRole('heading', draftTitle, post)).toBeVisible()
  await expect(post.getByText('Sendet …', { exact: true })).toBeVisible()
  await expect(feedbackDialog.getByText('Unklar', { exact: true })).toBeHidden()
  await expect(feedbackDialog.getByText('GitHub hat das Erstellen nicht bestätigt.', { exact: true })).toBeHidden()
  await expect(
    feedbackDialog.getByText('Suche zuerst nach dem Issue. Minimap sendet nichts von selbst erneut.', { exact: true })
  ).toBeHidden()
  await expect(byRole('button', 'Issue auf GitHub suchen', feedbackDialog)).toBeHidden()
  await expect(post.getByRole('link')).toHaveCount(0)
  await expect(byRole('link', 'Issue #42', feedbackDialog)).toBeHidden()
}

async function expectOnePostWithoutSearch() {
  expect((await feedbackCalls()).map(({ args }) => args.slice(4))).toEqual([
    ['GET', 'user'],
    ['GET', 'user', '--include'],
    ['POST', `repos/${repository}/issues`, '--input', '-']
  ])
}

nordlicht(({ openProject, startPage }) => {
  useFeedbackStartState(startPage, [protectedTitle, oversizedTitle, pendingTitle, sharedTitle])

  test.describe('Nichts verlieren › Feedback beim Bearbeiten schützen', () => {
    let viewportOverridden = false
    let finishHeldFeedback

    // Ein eigener Abbau läuft auch nach einem Testfehler oder nach Ablauf der Testzeit.
    test.afterEach(async () => {
      await finishHeldFeedback?.()
    })

    // Vor der äußeren Startseiten-Bereinigung zurücksetzen, auch wenn ein Schritt abbricht.
    test.afterEach(async () => {
      if (!viewportOverridden) return
      viewportOverridden = false
      await host.viewport.clear()
    })

    async function holdPublishing(draftTitle) {
      await configureFeedback('held')
      const finishPublishing = async () => {
        await releaseFeedbackResponse()
        await expect
          .poll(() => savedStatus(draftTitle))
          .toMatchObject({ kind: 'published', issue: { number: 42, url: issueUrl } })
        finishHeldFeedback = undefined
      }
      finishHeldFeedback = finishPublishing
      return finishPublishing
    }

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
        viewportOverridden = true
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
        viewportOverridden = false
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

    // 1. Im kleinen Fenster eine lange Rückmeldung schreiben → im Profil gespeichert.
    // 2. Vorschau öffnen → Warnung, Konto und Veröffentlichung sind sichtbar, die Knöpfe liegen seitlich versetzt.
    // 3. Einmal veröffentlichen → der Ersatz legt genau ein Issue an und hält die gültige Antwort zurück.
    // 4. Den vollständigen Schließhinweis sehen und Esc drücken → Dialog geschlossen, noch kein bestätigter Link.
    // 5. Vor der Antwort den Dialog und die Rückmeldung öffnen → „Sendet …“ in Kopf, Zeile und Beitrag, keine Suche.
    // 6. Die Antwort freigeben → der Link erscheint im offenen Dialog und ist im Profil gespeichert.
    // 7. Schließen und die Rückmeldung erneut öffnen → derselbe Link, weiterhin genau ein POST.
    test('Im kleinen Fenster bleibt der Issue-Link nach Esc während des Versands erhalten', async () => {
      const details = 'Im kleinen Fenster soll die lange Rückmeldung veröffentlicht werden können.\n'
        .repeat(300)
        .trimEnd()
      const body = `## Problem\n\n${details}`
      const issue = () => byRole('link', 'Issue #42', dialog())
      await configureFeedback('online')

      await test.step('Im kleinen Fenster Feedback öffnen und eine lange Rückmeldung schreiben', async () => {
        viewportOverridden = true
        await host.viewport.set(640, 420)
        await openFromMenu()
        await title().fill(pendingTitle)
        await description().fill(details)
        await byRole('checkbox', 'Version hinzufügen', dialog()).uncheck()
        await byRole('checkbox', 'Betriebssystem hinzufügen', dialog()).uncheck()
        await expect(text('Im Profil gespeichert')).toBeVisible()
        await expect(feedbackPreviewButton()).toBeEnabled()
      })
      await test.step('Die Vorschau öffnen und Warnung, Konto und Veröffentlichungsknopf ohne Scrollen sehen', async () => {
        await expect(publish()).toBeHidden()
        expect(await feedbackCalls()).toEqual([])
        await expect(feedbackPreviewButton()).toBeInViewport({ ratio: 1 })
        const previewBox = await feedbackPreviewButton().boundingBox()
        if (!previewBox) throw new Error('Vorschau fehlt vor dem Klick.')
        await feedbackPreviewButton().click()
        await expect(text('Alle können dieses Issue auf GitHub lesen.')).toBeInViewport({ ratio: 1 })
        await expect(dialog()).toContainText(repository)
        await expect(text(repository)).toBeInViewport({ ratio: 1 })
        await expect(text('@Ada')).toBeInViewport({ ratio: 1 })
        await expect(publish()).toBeEnabled()
        await expect(publish()).toBeInViewport({ ratio: 1 })
        const publishBox = await publish().boundingBox()
        if (!publishBox) throw new Error('Veröffentlichung fehlt nach der Kontoantwort.')
        expect(publishBox.x + publishBox.width).toBeLessThanOrEqual(previewBox.x)
        const heading = byRole('heading', pendingTitle, dialog())
        await expect(heading).toBeVisible()
        expect(await heading.textContent()).toBe(pendingTitle)
        const publicBody = text(body)
        await expect(publicBody).toBeVisible()
        expect(await publicBody.textContent()).toBe(body)
      })
      const finishPublishing =
        await test.step('Einmal veröffentlichen, während der Ersatz die gültige Antwort zurückhält', async () => {
          await expectFakeAccount()
          const finishPublishing = await holdPublishing(pendingTitle)
          await publish().click()
          await expect.poll(heldFeedbackIssueCreated).toBe(true)
          expect(await issuePosts()).toEqual([
            {
              args: ['api', '--hostname', 'github.com', '-X', 'POST', `repos/${repository}/issues`, '--input', '-'],
              input: { title: pendingTitle, body }
            }
          ])
          await expect(issue()).toBeHidden()
          return finishPublishing
        })
      await test.step('Den sendenden Dialog mit Esc vor der Antwort schließen', async () => {
        const warning =
          'Sendet an GitHub … Du kannst dieses Formular schließen. Beendest du Minimap oder schließt sein Fenster, kann die Bestätigung ausbleiben.'
        const closingNotice = dialog().getByRole('status').filter({ hasText: warning })
        await expect(dialog()).toBeVisible()
        await expect(closingNotice).toBeVisible()
        await expect(closingNotice).toHaveText(warning)
        await expect(closingNotice).toBeInViewport({ ratio: 1 })
        await expect(text(warning)).toBeInViewport({ ratio: 1 })
        await keys(Key.Escape)
        await expect(dialog()).toBeHidden()
        expect(await savedStatus(pendingTitle)).toMatchObject({ kind: 'unclear' })
      })
      await test.step('Die Rückmeldung vor der Antwort erneut öffnen und den laufenden Versand sehen', async () => {
        await openFromMenu()
        const entry = dialog().getByRole('button', { name: pendingTitle })
        await expect(entry.getByText('Sendet …', { exact: true })).toBeVisible()
        await openDraft(pendingTitle)
        await expectSendingDraft(dialog(), pendingTitle)
      })
      await test.step('Die Antwort freigeben und den Link im offenen Dialog sehen', async () => {
        await finishPublishing()
        await expect(issue()).toBeVisible()
        await expect(issue()).toHaveAttribute('href', issueUrl)
        await button('Schließen').click()
        await expect(dialog()).toBeHidden()
      })
      await test.step('Die Rückmeldung erneut öffnen und den im Profil gesicherten Link sehen', async () => {
        await openFromMenu()
        await openDraft(pendingTitle)
        await expect(issue()).toBeVisible()
        await expect(issue()).toHaveAttribute('href', issueUrl)
        await expect(publish()).toBeHidden()
        await expectOnePostWithoutSearch()
        await button('Schließen').click()
        await expect(dialog()).toBeHidden()
      })
    })

    // 1. Nordlicht öffnen und die Startseite wieder anzeigen → beide Fenster sind offen.
    // 2. Auf der Startseite Feedback schreiben und Vorschau öffnen → öffentliches Ziel und Konto stehen da.
    // 3. In Nordlicht dieselbe Rückmeldung öffnen und ins Titelfeld klicken → der Entwurf steht da, der Titel hat den Fokus.
    // 4. Auf der Startseite einmal veröffentlichen → Nordlicht zeigt ohne Bedienung „Sendet …“ in Kopf, Zeile und Beitrag.
    // 5. Zu Nordlicht zurückwechseln → im Beitrag hat „Sendet …“ den Fokus.
    // 6. Den Ersatz antworten lassen → derselbe Link in beiden Fenstern, in Nordlicht fokussiert und „Veröffentlicht“.
    // 7. Zur Startseite zurückwechseln und den Dialog schließen → der Ersatz hat genau einen POST und keine Suche gesehen.
    test('Der zweite Feedback-Dialog zeigt den Versand und danach denselben Issue-Link', async () => {
      const details = 'Beide Fenster sollen den Versand derselben Rückmeldung anzeigen.'
      await configureFeedback('online')

      const { projectWindow, startWindow } =
        await test.step('Nordlicht und die Startseite nebeneinander öffnen', async () => {
          const projectWindow = await openProject()
          const startWindow = await showStartPage()
          await expectWindows(startTitle, projectName)
          return { projectWindow, startWindow }
        })
      const projectDialog = byRole('dialog', 'Feedback geben', projectWindow)
      const startDialog = byRole('dialog', 'Feedback geben', startWindow)
      await test.step('Auf der Startseite Feedback schreiben und die Vorschau öffnen', async () => {
        await openFromMenu()
        await title().fill(sharedTitle)
        await description().fill(details)
        await expect(text('Im Profil gespeichert')).toBeVisible()
        await feedbackPreviewButton().click()
        await expect(text('Alle können dieses Issue auf GitHub lesen.')).toBeVisible()
        await expect(startDialog).toContainText(repository)
        await expect(text('@Ada')).toBeVisible()
        await expect(publish()).toBeEnabled()
        await expectFakeAccount()
      })
      await test.step('In Nordlicht denselben Entwurf öffnen und den Titel fokussieren', async () => {
        await switchTo(projectWindow)
        await host.menu.click(['Hilfe', 'Feedback geben …'], { window: projectName })
        await expect(projectDialog).toBeVisible()
        await openDraft(sharedTitle)
        const titleField = byRole('textbox', 'Titel', projectDialog)
        await expect(titleField).toHaveValue(sharedTitle)
        await expect(description()).toHaveValue(details)
        const entry = projectDialog.getByRole('button', { name: sharedTitle })
        await expect(entry).toHaveAttribute('aria-current', 'true')
        await expect(entry.getByText('Entwurf', { exact: true })).toBeVisible()
        await titleField.click()
        await expect(titleField).toBeFocused()
        await switchTo(startWindow)
        await expect(publish()).toBeEnabled()
      })
      const finishPublishing =
        await test.step('Auf der Startseite veröffentlichen und den laufenden Versand in Nordlicht sehen', async () => {
          const finishPublishing = await holdPublishing(sharedTitle)
          await publish().click()
          await expect.poll(heldFeedbackIssueCreated).toBe(true)
          await expectSendingDraft(projectDialog, sharedTitle)
          await expectOnePostWithoutSearch()
          return finishPublishing
        })
      await test.step('Zu Nordlicht zurückwechseln und den Fokus auf der Versandmeldung sehen', async () => {
        await switchTo(projectWindow)
        const post = byRole('region', sharedTitle, projectDialog)
        await expect(post.getByText('Sendet …', { exact: true })).toBeFocused()
      })
      await test.step('Die Antwort freigeben und den Fokus auf dem bestätigten Issue-Link sehen', async () => {
        const issue = byRole('link', 'Issue #42', projectDialog)
        await finishPublishing()
        await expect(issue).toBeVisible()
        await expect(issue).toBeFocused()
        await expect(issue).toHaveAttribute('href', issueUrl)
        await expect(byRole('link', 'Issue #42', startDialog)).toHaveAttribute('href', issueUrl)
        await expect(headerStatus(projectDialog).filter({ hasText: /^Veröffentlicht$/ })).toBeVisible()
        const entry = projectDialog.getByRole('button', { name: sharedTitle })
        await expect(entry.getByText('Veröffentlicht', { exact: true })).toBeVisible()
        await expect(projectDialog.getByText('Sendet …', { exact: true })).toHaveCount(0)
      })
      await test.step('Zur Startseite zurückwechseln und den Dialog schließen', async () => {
        await switchTo(startWindow)
        await expectOnePostWithoutSearch()
        await button('Schließen').click()
        await expect(startDialog).toBeHidden()
      })
    })
  })
})
