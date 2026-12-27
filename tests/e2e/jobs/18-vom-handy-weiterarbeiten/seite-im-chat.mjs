// Ein Chat vom Handy, in dem der Agent eine Seite veröffentlicht (Job 18, Use Cases 6 und 7). Den Eintrag schreibt hier die
// Datei des Speichers, dafür startet die App neu; die Handyseite lädt dabei nicht neu.
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { writeDecisions } from '../../support/decisions.mjs'
import { byRole, e2eRoot, expect } from '../../support/harness.mjs'
import { allowStarts, environment, pairPhone, panel, shareComputer } from './ausgangslage.mjs'

export const order = 'Berichte mir den Stand.'
export const answer = 'Antwort aus claude'

/** Freigeben (auch nach einem Neustart), koppeln, Auftrag vom Handy: die Antwort. */
export async function chatWithAgent(restartAndOpenProject) {
  await restartAndOpenProject(environment)
  const share = await shareComputer()
  await byRole('checkbox', 'Beim Start von Minimap aktivieren', panel()).click()
  const { page } = await pairPhone(share)
  await allowStarts()
  await byRole('textbox', 'Auftrag', page).fill(order)
  await byRole('button', 'Senden', page).click()
  await expect(byRole('log', order, page).getByText(answer)).toBeVisible()
  await page.evaluate(() => Object.assign(window, { sameLoad: true }))
  return { page, port: new URL(share.url).port }
}

/** Startet die App neu; dazwischen schreibt `change` mit der Session des einen Chats, was sein Agent geschrieben hätte. */
export async function changeWhileClosed(restartAndOpenProject, port, change) {
  await restartAndOpenProject({
    env: { ...environment.env, MINIMAP_E2E_REMOTE_PORT: port },
    whileClosed: async () => {
      const text = await readFile(join(e2eRoot, 'profile', 'konten-native-sessions.json'), 'utf8')
      await change(/"sessionId":\s*"([^"]+)"/.exec(text)?.[1] ?? '')
    }
  })
}

/**
 * Der Agent des einen Chats veröffentlicht: `records` bekommt seine Session und gibt die Einträge des Speichers. Seiten
 * gibt es nur aus offenen Projekten, und nach dem Neustart ist zunächst keines offen.
 */
export const publishInChat = (restartAndOpenProject, port, records) =>
  changeWhileClosed(restartAndOpenProject, port, async (session) => writeDecisions(await records(session)))
