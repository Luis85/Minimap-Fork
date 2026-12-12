import { rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, find, restartApp, test } from '../support/harness.mjs'
import { openInbox } from './support/inbox-fixture.mjs'
import { nordlicht } from './support/nordlicht.mjs'
import { project, projectCard } from './support/shared.mjs'

const agents = join(project, '.minimap', 'agents')
const profile = (id) => join(agents, `${id}.md`)
const dialog = () => find('.profile-dialog')

async function openProfiles() {
  await openInbox()
  await find('.inbox')
    .getByRole('button', { name: /^Agenten \(\d+\)$/ })
    .click()
  await expect(find('h1=Agenten', dialog())).toBeVisible()
}

async function createProfile(name, id) {
  await find('button=Agent anlegen', dialog()).click()
  await dialog().getByLabel('Name', { exact: true }).fill(name)
  await expect(dialog().getByLabel('ID', { exact: true })).toHaveValue(id)
  await find('button=Speichern', dialog()).click()
  await expect(find('h1=Agenten', dialog())).toBeVisible()
  await expect(find(`li.agent-row*=${name}`, dialog())).toBeVisible()
}

nordlicht(({ openProject }) => {
  test('legt zwei Inbox-Agenten an und behält die Profil-ID beim Bearbeiten nach dem Neustart', async () => {
    // Der Fall beendet Electron und startet es neu, wie der Neustart-Fall für Zustellungen.
    test.setTimeout(75_000)
    try {
      const previousWindow = await openProject()
      await openProfiles()
      await createProfile('E2E Prüfer', 'e2e-pruefer')
      await createProfile('E2E Autor', 'e2e-autor')
      await writeFile(profile('e2e-ungueltig'), '---\nschema_version: 99\n---\n')
      await expect(find('li.agent-row*=e2e-ungueltig', dialog())).toContainText('Unbekannte Profilversion')
      await dialog().getByRole('button', { name: 'Schließen', exact: true }).first().click()

      await restartApp()
      expect(previousWindow.isClosed()).toBe(true)
      // Die neue App öffnet die Startseite selbst. Erst von dort einmal Nordlicht öffnen.
      await expect(find('h1=Startseite')).toBeVisible()
      await expect(projectCard()).toBeEnabled()
      await openProject()
      await openProfiles()
      const reviewer = find('li.agent-row*=E2E Prüfer', dialog())
      await expect(reviewer).toContainText('bei Adressierung')
      await expect(reviewer).toContainText('nur lesen')
      await expect(find('li.agent-row*=E2E Autor', dialog())).toBeVisible()
      await find('button=Bearbeiten', reviewer).click()
      await expect(dialog().getByLabel('ID', { exact: true })).toHaveValue('e2e-pruefer')
      await dialog().getByLabel('Name', { exact: true }).fill('E2E Redaktion')
      await dialog().getByRole('radio', { name: 'manuell', exact: true }).check()
      await dialog().getByRole('checkbox', { name: 'E2E Autor', exact: true }).check()
      await find('button=Speichern', dialog()).click()
      const renamed = find('li.agent-row*=E2E Redaktion', dialog())
      await expect(renamed).toContainText('e2e-pruefer')
      await expect(renamed).toContainText('manuell')
      await find('button=Bearbeiten', renamed).click()
      await expect(dialog().getByRole('checkbox', { name: 'E2E Autor', exact: true })).toBeChecked()
      await dialog().getByRole('button', { name: 'Schließen', exact: true }).first().click()
    } finally {
      for (const id of ['e2e-pruefer', 'e2e-autor', 'e2e-ungueltig']) await rm(profile(id), { force: true })
    }
  })
})
