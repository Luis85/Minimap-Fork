// Job 12 „Nichts verlieren“, Use Cases 11 und 12 (job.md), release/08. Electron, Profil, IPC und Zwischenablage sind echt.
// Der Feedback-Adapter startet ausschließlich den nachgebildeten `gh`-Prozess und protokolliert Argumente und stdin.
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { holdClipboard } from '../../support/clipboard.mjs'
import { host } from '../../support/driver.mjs'
import { configureFeedback, feedbackCalls, removeFeedback } from '../../support/feedback-cli.mjs'
import { Key, byRole, e2eRoot, expect, keys, page, pointer, restartApp, test } from '../../support/harness.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import { startTitle } from '../../support/shared.mjs'
import { primaryModifier } from '../../support/system.mjs'

const menuLabel = 'Feedback geben …'
const repository = 'MichaelKayos/Minimap'
const issueUrl = `https://github.com/${repository}/issues/42`
const onlineTitle = 'E2E-Rückmeldung: „Größe“   für @name'
const signedOutTitle = 'E2E-Rückmeldung ohne Anmeldung'
const lostTitle = 'E2E-Rückmeldung ohne Antwort'
const quitTitle = 'E2E-Rückmeldung beim Beenden'
const protectedTitle = 'E2E-Rückmeldung mit Eingabeschutz'
const oversizedTitle = protectedTitle.padEnd(257, 'x')
const titles = new Set([onlineTitle, signedOutTitle, lostTitle, quitTitle, protectedTitle, oversizedTitle])
const draftsFile = join(e2eRoot, 'profile', 'feedback-drafts.json')

const dialog = () => byRole('dialog', 'Feedback geben')
const text = (value) => dialog().getByText(value, { exact: true })
const button = (label) => byRole('button', label, dialog())
const title = () => byRole('textbox', 'Titel', dialog())
const description = () => byRole('textbox', 'Beschreibung', dialog())
const steps = () => byRole('textbox', /^Schritte zum Nachstellen/, dialog())
const preview = () => button('Vorschau')
const publish = () => button('Öffentliches Issue erstellen')
const issue = () => byRole('link', 'Issue #42', dialog())
const issuePosts = async () => (await feedbackCalls()).filter(({ args }) => args[4] === 'POST')
const issueSearches = async () =>
  (await feedbackCalls()).filter(({ args }) => args[4] === 'GET' && args[5]?.startsWith(`repos/${repository}/issues?`))

/** Prüft, dass nur die erwartete Kontoabfrage beim Ersatz angekommen ist. */
async function expectFakeAccount() {
  expect(await feedbackCalls()).toEqual([
    { args: ['api', '--hostname', 'github.com', '-X', 'GET', 'user'], input: null }
  ])
}

/** Erst veröffentlichen, wenn der Ersatz die Kontoabfrage protokolliert hat. */
async function publishWithFake() {
  await expectFakeAccount()
  await publish().click()
}

async function openFromMenu() {
  await expect(byRole('heading', 'Startseite')).toBeVisible()
  await expect.poll(() => host.menu.enabled('give-feedback')).toBe(true)
  await host.menu.click(['Hilfe', menuLabel], { window: startTitle })
  await expect(dialog()).toBeVisible()
}

async function openDraft(name) {
  const entry = dialog().getByRole('button', { name })
  await expect(entry).toHaveCount(1)
  await entry.click()
}

async function omitDetails() {
  await byRole('checkbox', 'Version hinzufügen', dialog()).uncheck()
  await byRole('checkbox', 'Betriebssystem hinzufügen', dialog()).uncheck()
}

async function readProfile() {
  const data = await readFile(draftsFile, 'utf8').catch((error) => {
    if (error.code === 'ENOENT') return undefined
    throw error
  })
  return data === undefined ? { drafts: [] } : JSON.parse(data)
}

/** Ein nur im laufenden Fenster bekannter Link genügt nicht. */
async function expectSavedIssue(name) {
  const rows = (await readProfile()).drafts.filter(({ fields }) => fields.title === name)
  expect(rows).toHaveLength(1)
  expect(rows[0].status.kind).toBe('published')
  expect(rows[0].status.issue).toEqual({ number: 42, url: issueUrl })
}

/** Entfernt nur die Rückmeldungen dieses Specs aus dem Fake-Profil, auch wenn ein Fehler den Dialog geschlossen hat. */
async function removeOwnDrafts() {
  const file = await readProfile()
  const drafts = file.drafts.filter(({ fields }) => !titles.has(fields.title))
  if (drafts.length !== file.drafts.length) await writeFile(draftsFile, JSON.stringify({ ...file, drafts }))
}

nordlicht(({ startPage }) => {
  test.beforeEach(async () => {
    await startPage()
    await removeFeedback()
  })
  test.afterEach(async () => {
    await removeOwnDrafts().finally(removeFeedback)
  })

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
        await restartApp({ afterCrash: true })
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
        await preview().click()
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
        await preview().click()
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
    // 4. Explizit auf GitHub suchen → Link zum schon angelegten Issue; weiterhin nur ein POST.
    test('Nach einer verlorenen Antwort findet der Abgleich das vorhandene Issue ohne erneutes Senden', async () => {
      await configureFeedback('lost')
      const unclear = () => text('GitHub hat das Erstellen nicht bestätigt.')

      await test.step('Die Rückmeldung schreiben, sichern und die Vorschau öffnen', async () => {
        await openFromMenu()
        await title().fill(lostTitle)
        await description().fill('Das Issue wurde angelegt, aber die Bestätigung ging verloren.')
        await expect(text('Im Profil gespeichert')).toBeVisible()
        await expect(preview()).toBeEnabled()
        const before = await preview().boundingBox()
        if (!before) throw new Error('Vorschau fehlt vor dem Klick.')
        await preview().click()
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
        await expect(button('Issue auf GitHub suchen')).toBeEnabled()
        await expect(publish()).toBeHidden()
        expect(await issuePosts()).toHaveLength(1)
        expect(await issueSearches()).toEqual([])
      })
      await test.step('Auf GitHub suchen und den Link des bereits angelegten Issues sehen', async () => {
        await button('Issue auf GitHub suchen').click()
        await expect(issue()).toHaveAttribute('href', issueUrl)
        await expectSavedIssue(lostTitle)
        expect((await issueSearches()).length).toBeGreaterThan(0)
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
        await expect(preview()).toBeDisabled()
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
        await expect(preview()).toBeDisabled()
        expect(await issuePosts()).toEqual([])
        await button('Schließen').click()
        await expect(dialog()).toBeHidden()
      })
    })
  })

  test.describe('Nichts verlieren › Feedback beim Bearbeiten schützen', () => {
    // 1. Auf der Startseite Feedback öffnen und 257 Zeichen in den Titel eingeben → Überlänge, Vorschau gesperrt.
    // 2. Esc drücken → Rückfrage zum Verwerfen, „Abbrechen“ hat den Fokus.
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

      await test.step('Auf der Startseite Feedback öffnen und einen Titel mit 257 Zeichen eingeben', async () => {
        await openFromMenu()
        await title().fill(oversizedTitle)
        await expect(overLimit()).toBeVisible()
        await expect(preview()).toBeDisabled()
      })
      await test.step('Esc drücken und die Rückfrage zum Verwerfen sehen', async () => {
        await keys(Key.Escape)
        await expect(discardQuestion()).toBeVisible()
        await expect(byRole('button', 'Abbrechen', discardQuestion())).toBeFocused()
      })
      await test.step('Noch einmal Esc drücken und den vollständigen Titel wiedersehen', async () => {
        await keys(Key.Escape)
        await expect(discardQuestion()).toBeHidden()
        await expect(title()).toBeVisible()
        await expect(title()).toHaveValue(oversizedTitle)
        await expect(overLimit()).toBeVisible()
      })
      await test.step('Den Titel kürzen und die Beschreibung eingeben', async () => {
        await title().fill(protectedTitle)
        await expect(text('Im Profil gespeichert')).toBeVisible()
        await description().fill(details)
        await expect(overLimit()).toBeHidden()
        await expect(preview()).toBeEnabled()
      })
      const previewPoint =
        await test.step('Vorschau anklicken und das öffentliche Ziel mit dem GitHub-Konto sehen', async () => {
          await expect(publish()).toBeHidden()
          expect(await feedbackCalls()).toEqual([])
          // Die beiden Klicks müssen dieselbe Fensterposition treffen, auch wenn dort ein anderer Knopf erscheint.
          await preview().scrollIntoViewIfNeeded()
          const box = await preview().boundingBox()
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
        await expect(preview().or(publish())).toBeEnabled()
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
        await expect(preview()).toBeEnabled()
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
