// Gemeinsame Bedienwege, Aufrufprotokoll und Testprofil für die Feedback-Journeys (release/08).
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { host } from '../../support/driver.mjs'
import { feedbackCalls, removeFeedback } from '../../support/feedback-cli.mjs'
import { byRole, e2eRoot, expect, test } from '../../support/harness.mjs'
import { startTitle } from '../../support/shared.mjs'

const menuLabel = 'Feedback geben …'
export const repository = 'MichaelKayos/Minimap'

const draftsFile = join(e2eRoot, 'profile', 'feedback-drafts.json')

export const dialog = () => byRole('dialog', 'Feedback geben')
export const text = (value) => dialog().getByText(value, { exact: true })
export const button = (label) => byRole('button', label, dialog())
export const title = () => byRole('textbox', 'Titel', dialog())
export const description = () => byRole('textbox', 'Beschreibung', dialog())
export const feedbackPreviewButton = () => button('Vorschau')
export const publish = () => button('Öffentliches Issue erstellen')
export const issuePosts = async () => (await feedbackCalls()).filter(({ args }) => args[4] === 'POST')

/** Prüft, dass nur die erwartete Kontoabfrage beim Ersatz angekommen ist. */
export async function expectFakeAccount() {
  expect(await feedbackCalls()).toEqual([
    { args: ['api', '--hostname', 'github.com', '-X', 'GET', 'user'], input: null }
  ])
}

export async function openFromMenu() {
  await expect(byRole('heading', 'Startseite')).toBeVisible()
  await expect.poll(() => host.menu.enabled('give-feedback')).toBe(true)
  await host.menu.click(['Hilfe', menuLabel], { window: startTitle })
  await expect(dialog()).toBeVisible()
}

export async function openDraft(name) {
  const entry = dialog().getByRole('button', { name })
  await expect(entry).toHaveCount(1)
  await entry.click()
}

export async function readProfile() {
  const data = await readFile(draftsFile, 'utf8').catch((error) => {
    if (error.code === 'ENOENT') return undefined
    throw error
  })
  return data === undefined ? { drafts: [] } : JSON.parse(data)
}

/** Entfernt nur die Rückmeldungen dieses Specs aus dem Fake-Profil, auch wenn ein Fehler den Dialog geschlossen hat. */
async function removeOwnDrafts(titles) {
  const file = await readProfile()
  const drafts = file.drafts.filter(({ fields }) => !titles.has(fields.title))
  if (drafts.length !== file.drafts.length) await writeFile(draftsFile, JSON.stringify({ ...file, drafts }))
}

/** Registriert die Startseite und räumt pro Fall nur die Rückmeldungen des aufrufenden Specs und den CLI-Ersatz auf. */
export function useFeedbackStartState(startPage, ownTitles) {
  const titles = new Set(ownTitles)
  test.beforeEach(async () => {
    await startPage()
    await removeFeedback()
  })
  test.afterEach(async () => {
    await removeOwnDrafts(titles).finally(removeFeedback)
  })
}
