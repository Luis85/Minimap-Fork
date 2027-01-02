// Job 12 „Nichts verlieren“, Use Case 11 (job.md), release/08. Electron, Profil, IPC und Zwischenablage sind echt.
// Der Feedback-Adapter startet ausschließlich den nachgebildeten `gh`-Prozess und protokolliert Argumente und stdin.
import { holdClipboard } from '../../support/clipboard.mjs'
import { host } from '../../support/driver.mjs'
import { configureFeedback, feedbackCalls } from '../../support/feedback-cli.mjs'
import { Key, byRole, expect, keys, page, pointer, restartApp, test } from '../../support/harness.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import { startTitle } from '../../support/shared.mjs'
import { primaryModifier } from '../../support/system.mjs'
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

const issueUrl = `https://github.com/${repository}/issues/42`
const onlineTitle = 'E2E-Rückmeldung: „Größe“   für @name'
const signedOutTitle = 'E2E-Rückmeldung ohne Anmeldung'
const lostTitle = 'E2E-Rückmeldung ohne Antwort'
const quitTitle = 'E2E-Rückmeldung beim Beenden'

const steps = () => byRole('textbox', /^Schritte zum Nachstellen/, dialog())
const issue = () => byRole('link', 'Issue #42', dialog())
const issueSearches = async () =>
  (await feedbackCalls()).filter(({ args }) => args[4] === 'GET' && args[5]?.startsWith(`repos/${repository}/issues?`))

/** Erst veröffentlichen, wenn der Ersatz die Kontoabfrage protokolliert hat. */
async function publishWithFake() {
  await expectFakeAccount()
  await publish().click()
}

async function omitDetails() {
  await byRole('checkbox', 'Version hinzufügen', dialog()).uncheck()
  await byRole('checkbox', 'Betriebssystem hinzufügen', dialog()).uncheck()
}

async function savedStatus(name) {
  const rows = (await readProfile()).drafts.filter(({ fields }) => fields.title === name)
  expect(rows).toHaveLength(1)
  return rows[0].status
}

/** Ein nur im laufenden Fenster bekannter Link genügt nicht. */
async function expectSavedIssue(name) {
  const status = await savedStatus(name)
  expect(status.kind).toBe('published')
  expect(status.issue).toEqual({ number: 42, url: issueUrl })
}

nordlicht(({ startPage }) => {
  useFeedbackStartState(startPage, [onlineTitle, signedOutTitle, lostTitle, quitTitle])

  test.describe('Nichts verlieren › Feedback geben', () => {
    // 1. Auf der Startseite das Hilfemenü wählen → leerer Editor.
    // 2. Problem beschreiben und Zusatzangaben abwählen → vollständige Eingabe im Profil gesichert.
    // 3. App abstürzen lassen, neu starten, Rückmeldung per Tastatur aus der Suche öffnen → Eingaben sind wieder da.
    // 4. Vorschau öffnen → öffentliches Ziel, Konto und genauer Text. Noch kein POST.
    // 5. Öffentliches Issue erstellen → Link; beim nächsten Öffnen bleibt es bei diesem einen POST.
    test('Nach einem Absturz steht derselbe Entwurf zur Vorschau und wird genau einmal veröffentlicht', async () => {
      const sample = 'Erste Zeile mit Umlauten: äöü.\nZweite Zeile mit "Zitat" und @name.\n'
      const details = sample + 'x'.repeat(20_000 - sample.length)
      const instructions = '„Öffnen“ wählen\nDanach den Dialog schließen.'
      const body = `## Problem\n\n${details}\n\n## Schritte zum Nachstellen\n\n${instructions}`
      await configureFeedback('online')

      await test.step('Auf der Startseite Hilfe › Feedback geben öffnen', async () => {
        await openFromMenu()
        await expect(title()).toHaveValue('')
        await expect(byRole('radio', 'Problem', dialog())).toBeChecked()
      })
      await test.step('Titel, lange Beschreibung und Schritte eingeben und Zusatzangaben abwählen', async () => {
        await title().fill(onlineTitle)
        await description().fill(details)
        await steps().fill(instructions)
        await omitDetails()
        await expect(text('Im Profil gespeichert')).toBeVisible()
        await expect(await issuePosts()).toEqual([])
      })
      await test.step('Nach einem Absturz die gespeicherte Rückmeldung per Befehlssuche öffnen', async () => {
        const previous = page()
        await host.process.crashMain()
        await restartApp({ afterCrash: 'abrupt' })
        expect(previous.isClosed()).toBe(true)
        await expect(byRole('heading', 'Startseite')).toBeVisible()
        await host.window.pressKey(startTitle, 'K', [primaryModifier])
        const search = byRole('dialog', 'Suche')
        await byRole('combobox', 'Suchen', search).fill('Feedback geben')
        await expect(search.getByRole('option', { name: /^Feedback geben/, selected: true })).toBeVisible()
        await keys(Key.Enter)
        await expect(dialog()).toBeVisible()
        await openDraft(onlineTitle)
        await expect(title()).toHaveValue(onlineTitle)
        await expect(description()).toHaveValue(details)
        await expect(steps()).toHaveValue(instructions)
        await expect(byRole('checkbox', 'Version hinzufügen', dialog())).not.toBeChecked()
        await expect(byRole('checkbox', 'Betriebssystem hinzufügen', dialog())).not.toBeChecked()
      })
      await test.step('Die Vorschau mit öffentlichem Ziel, Konto und genauem Text lesen', async () => {
        await feedbackPreviewButton().click()
        await expect(text('Alle können dieses Issue auf GitHub lesen.')).toBeVisible()
        await expect(dialog()).toContainText(repository)
        await expect(text('@Ada')).toBeVisible()
        const heading = byRole('heading', /^E2E-Rückmeldung/, dialog())
        await expect(heading).toBeVisible()
        expect(await heading.innerText()).toBe(onlineTitle)
        const publicBody = text(body)
        await expect(publicBody).toBeVisible()
        expect(await publicBody.textContent()).toBe(body)
        expect(await issuePosts()).toEqual([])
      })
      await test.step('Veröffentlichen und die Rückmeldung mit demselben Link erneut öffnen', async () => {
        await publishWithFake()
        await expect(issue()).toHaveAttribute('href', issueUrl)
        await expectSavedIssue(onlineTitle)
        await button('Schließen').click()
        await expect(dialog()).toBeHidden()
        await openFromMenu()
        await openDraft(onlineTitle)
        await expect(issue()).toHaveAttribute('href', issueUrl)
        await expect(publish()).toBeHidden()
        expect(await issuePosts()).toEqual([
          {
            args: ['api', '--hostname', 'github.com', '-X', 'POST', `repos/${repository}/issues`, '--input', '-'],
            input: { title: onlineTitle, body }
          }
        ])
        await button('Schließen').click()
        await expect(dialog()).toBeHidden()
      })
    })

    // 1. Eingaben sichern → die Rückmeldung ist bereit für eine Vorschau.
    // 2. Vorschau anfordern → Hinweis zur fehlenden Anmeldung; kein POST.
    // 3. Text kopieren → bestätigte Kopie mit dem vollständigen Text; der Entwurf bleibt unverändert.
    // 4. Löschen und bestätigen → beim erneuten Öffnen ist der Entwurf fort.
    test('Ohne Anmeldung bleibt die Rückmeldung erhalten und ihr Text lässt sich kopieren', async () => {
      const details = '„Kopieren“ ist auch ohne Anmeldung möglich.\nZweite Zeile für @Ada.'
      await configureFeedback('signed-out')
      await holdClipboard()

      await test.step('Auf der Startseite eine Rückmeldung eingeben und sichern', async () => {
        await openFromMenu()
        await title().fill(signedOutTitle)
        await description().fill(details)
        await omitDetails()
        await expect(text('Im Profil gespeichert')).toBeVisible()
      })
      await test.step('Vorschau anfordern und den Hinweis zur fehlenden Anmeldung lesen', async () => {
        await feedbackPreviewButton().click()
        await expect(text('Es ist kein GitHub-Konto angemeldet.')).toBeVisible()
        await expect(dialog()).toContainText('gh auth login')
        await expect(publish()).toBeHidden()
        expect(await feedbackCalls()).toContainEqual({
          args: ['api', '--hostname', 'github.com', '-X', 'GET', 'user'],
          input: null
        })
        expect(await issuePosts()).toEqual([])
      })
      await test.step('Den Entwurf kopieren und den unveränderten Text wieder öffnen', async () => {
        await host.clipboard.clear()
        await button('Text kopieren').click()
        await expect(text('Text kopiert')).toBeVisible()
        const expected = `${signedOutTitle}\n\n## Problem\n\n${details}`
        await expect.poll(async () => (await host.clipboard.read()) === expected).toBe(true)
        await button('Schließen').click()
        await expect(dialog()).toBeHidden()
        await openFromMenu()
        await openDraft(signedOutTitle)
        await expect(title()).toHaveValue(signedOutTitle)
        await expect(description()).toHaveValue(details)
        expect(await issuePosts()).toEqual([])
      })
      await test.step('Den Entwurf ausdrücklich löschen und den leeren Editor wieder öffnen', async () => {
        const present = async () => (await readProfile()).drafts.some(({ fields }) => fields.title === signedOutTitle)
        expect(await present()).toBe(true)
        await button('Löschen').click()
        const confirm = byRole('button', 'Löschen bestätigen')
        await expect(confirm).toBeVisible()
        await confirm.click()
        await expect(dialog().getByRole('button', { name: signedOutTitle })).toHaveCount(0)
        if (await dialog().isVisible()) await button('Schließen').click()
        await expect(dialog()).toBeHidden()
        await openFromMenu()
        await expect(title()).toHaveValue('')
        await expect(dialog().getByRole('button', { name: signedOutTitle })).toHaveCount(0)
        expect(await present()).toBe(false)
        await button('Schließen').click()
        await expect(dialog()).toBeHidden()
      })
    })

    // 1. Eingaben sichern und Vorschau öffnen → der bestätigbare öffentliche Text steht da.
    // 2. Veröffentlichen → GitHub bestätigt das Erstellen nicht; einmaliger POST.
    // 3. App neu starten und Rückmeldung öffnen → unklar, noch kein weiterer POST und keine Suche.
    // 4. Auf GitHub suchen → das wortgleiche Issue steht als Vorschlag da, der Entwurf bleibt unklar.
    // 5. Nach der Antwort an derselben Stelle klicken → weiterhin unklar und nur ein POST.
    // 6. Schließen und die Rückmeldung erneut öffnen → kein bestätigter Link, keine automatische Suche.
    // 7. Erneut suchen → der wortgleiche Vorschlag steht wieder zur Auswahl.
    // 8. „Das ist meine Meldung“ klicken → Minimap sucht erneut und speichert den bestätigten Link.
    // 9. Die Rückmeldung erneut öffnen → der Link steht am Entwurf, weiterhin genau ein POST.
    test('Nach einer verlorenen Antwort bleibt der zugeordnete Issue-Link am Entwurf', async () => {
      await configureFeedback('lost')
      const unclear = () => text('GitHub hat das Erstellen nicht bestätigt.')
      const search = () => button('Issue auf GitHub suchen')
      const assign = () => byRole('button', /Das ist meine Meldung/, dialog())

      async function expectCandidate() {
        await expect(issue()).toBeVisible()
        await expect(issue()).toHaveAttribute('href', issueUrl)
        await expect(text('Wortgleicher Text')).toBeVisible()
        await expect(assign()).toBeEnabled()
        await expect(unclear()).toBeVisible()
      }

      async function expectUnclearDraft() {
        await expect(button('Link im Profil sichern')).toBeHidden()
        const status = await savedStatus(lostTitle)
        expect(status.kind).toBe('unclear')
        expect(status).not.toHaveProperty('issue')
        expect(await issuePosts()).toHaveLength(1)
      }

      await test.step('Die Rückmeldung schreiben, sichern und die Vorschau öffnen', async () => {
        await openFromMenu()
        await title().fill(lostTitle)
        await description().fill('Das Issue wurde angelegt, aber die Bestätigung ging verloren.')
        await expect(text('Im Profil gespeichert')).toBeVisible()
        await expect(feedbackPreviewButton()).toBeEnabled()
        const before = await feedbackPreviewButton().boundingBox()
        if (!before) throw new Error('Vorschau fehlt vor dem Klick.')
        await feedbackPreviewButton().click()
        await expect(publish()).toBeEnabled()
        // Selbst bei einer schnellen Antwort darf der zweite Klick am selben Ort nicht veröffentlichen.
        const samePlace = await publish().evaluate((button, box) => {
          const target = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)
          return target !== null && button.contains(target)
        }, before)
        expect(samePlace).toBe(false)
      })
      await test.step('Einmal veröffentlichen und die fehlende Bestätigung sehen', async () => {
        await publishWithFake()
        await expect(unclear()).toBeVisible()
        expect(await issuePosts()).toHaveLength(1)
      })
      await test.step('Neu starten und die weiterhin unklare Rückmeldung öffnen', async () => {
        await restartApp()
        await openFromMenu()
        await openDraft(lostTitle)
        await expect(unclear()).toBeVisible()
        await expect(search()).toBeEnabled()
        await expect(publish()).toBeHidden()
        await expectUnclearDraft()
        expect(await issueSearches()).toEqual([])
      })
      const searchPoint =
        await test.step('Auf GitHub suchen und das wortgleiche Issue als Vorschlag sehen', async () => {
          await search().scrollIntoViewIfNeeded()
          const box = await search().boundingBox()
          if (!box) throw new Error('Der Suchknopf fehlt vor dem Klick.')
          const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
          await pointer.move(point.x, point.y)
          await pointer.down()
          await pointer.up()
          await expectCandidate()
          await expectUnclearDraft()
          expect(await issueSearches()).toHaveLength(2)
          return point
        })
      const searches = await test.step('Nach der Antwort an derselben Stelle erneut klicken', async () => {
        await pointer.move(searchPoint.x, searchPoint.y)
        const hitsCandidate = await assign()
          .or(issue())
          .evaluateAll((elements, { x, y }) => {
            const target = document.elementFromPoint(x, y)
            return elements.some((element) => element.contains(target))
          }, searchPoint)
        expect(hitsCandidate).toBe(false)
        await pointer.down()
        await pointer.up()
        await expectCandidate()
        await expectUnclearDraft()
        // An der alten Position darf erneut gesucht werden. Jede Suche liest beide Seiten.
        const count = (await issueSearches()).length
        expect([2, 4]).toContain(count)
        return count
      })
      await test.step('Schließen und die Rückmeldung ohne bestätigten Link erneut öffnen', async () => {
        await button('Schließen').click()
        await expect(dialog()).toBeHidden()
        await openFromMenu()
        await openDraft(lostTitle)
        await expect(unclear()).toBeVisible()
        await expect(search()).toBeEnabled()
        await expect(issue()).toBeHidden()
        await expectUnclearDraft()
        expect(await issueSearches()).toHaveLength(searches)
      })
      await test.step('Erneut suchen und den wortgleichen Vorschlag wiedersehen', async () => {
        await search().click()
        await expectCandidate()
        await expectUnclearDraft()
        expect(await issueSearches()).toHaveLength(searches + 2)
      })
      await test.step('Das Issue ausdrücklich zuordnen und den bestätigten Link sehen', async () => {
        await assign().click()
        await expect(unclear()).toBeHidden()
        await expect(assign()).toBeHidden()
        await expect(issue()).toBeVisible()
        await expect(issue()).toHaveAttribute('href', issueUrl)
        await expectSavedIssue(lostTitle)
        expect(await issueSearches()).toHaveLength(searches + 4)
        expect(await issuePosts()).toHaveLength(1)
      })
      await test.step('Die Rückmeldung erneut öffnen und den gespeicherten Link nachlesen', async () => {
        await button('Schließen').click()
        await expect(dialog()).toBeHidden()
        await openFromMenu()
        await openDraft(lostTitle)
        await expect(issue()).toBeVisible()
        await expect(issue()).toHaveAttribute('href', issueUrl)
        await expect(search()).toBeHidden()
        await expectSavedIssue(lostTitle)
        expect(await issueSearches()).toHaveLength(searches + 4)
        expect(await issuePosts()).toHaveLength(1)
        await button('Schließen').click()
        await expect(dialog()).toBeHidden()
      })
    })

    // 1. Eine unvollständige Rückmeldung tippen und den Editor offen lassen → Vorschau gesperrt.
    // 2. Minimap beenden, neu starten und die Rückmeldung öffnen → die Eingaben stehen im Profil, ohne Veröffentlichung.
    test('Beim freiwilligen Beenden bleibt die letzte Eingabe im noch offenen Editor erhalten', async () => {
      await configureFeedback('online')
      await test.step('Eine unvollständige Rückmeldung tippen und den Editor offen lassen', async () => {
        await openFromMenu()
        await expect(feedbackPreviewButton()).toBeDisabled()
        await title().fill(quitTitle)
        await expect(title()).toHaveValue(quitTitle)
      })
      await test.step('Minimap beenden, neu starten und den gesicherten Entwurf öffnen', async () => {
        const previous = page()
        await host.quit()
        await restartApp({ afterExit: 'clean' })
        expect(previous.isClosed()).toBe(true)
        await openFromMenu()
        await openDraft(quitTitle)
        await expect(title()).toHaveValue(quitTitle)
        await expect(description()).toHaveValue('')
        await expect(feedbackPreviewButton()).toBeDisabled()
        expect(await issuePosts()).toEqual([])
        await button('Schließen').click()
        await expect(dialog()).toBeHidden()
      })
    })
  })
})
