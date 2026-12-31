// Ausgangslage für Job 18 „Vom Handy aus weiterarbeiten“ (job.md): Nordlicht mit Chats, die ein Ersatz beantwortet
// (`MINIMAP_E2E_KONTEN=1`, tests/e2e/build/account-chat.ts), und das Bedienfeld „Remote Control“ am Rechner. Server,
// Zertifikat, Kopplung und Handyseite sind echt (tests/e2e/build/remote-host.ts).
import { readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { projectName } from '../../fixtures/fixtures.mjs'
import { byRole, e2eRoot, expect, restartApp, test } from '../../support/harness.mjs'
import { openPhone } from '../../support/phone.mjs'

const profile = join(e2eRoot, 'profile')
/** Zertifikat und Schlüssel der Test-App; die des Nutzers liegen in seinem Heimverzeichnis. */
const certificates = join(e2eRoot, 'remote-control')

/** Was die Fälle im Profil hinterlassen. */
const leftovers = [
  'konten-native-chats',
  'konten-layouts.json',
  'session-accounts.json',
  'open-projects.json',
  'remote-ids.json',
  // Freigaben und Automatik der Checks; mit einer alten Freigabe zeigte der nächste Fall nur noch, was sich änderte.
  'workflow-policy.json',
  'workflow-triggers.json',
  'workflow-grant-requests.json'
]

/** Der Haken „Beim Start von Minimap aktivieren“ gälte sonst auch für die folgenden Fälle. */
async function forgetAutoStart() {
  const file = join(profile, 'settings.json')
  const { remoteControlAutoStart: _, ...others } = JSON.parse(await readFile(file, 'utf8').catch(() => '{}'))
  await writeFile(file, JSON.stringify(others))
}

/** Hängt das Aufräumen des Jobs an den umgebenden `describe`: keine Freigabe, keine Kopplung und kein neuer Chat bleiben. */
export function useStartState() {
  test.afterEach(async () => {
    await restartApp({
      whileClosed: async () => {
        for (const name of leftovers) await rm(join(profile, name), { recursive: true, force: true })
        // Der Fingerabdruck geht mit dem Zertifikat: Allein fragte der nächste Start nach dem Wechsel (agenten-zugriff/63).
        for (const name of ['devices.json', 'remote-certificate.json'])
          await rm(join(profile, 'agent-api', name), { force: true })
        await rm(certificates, { recursive: true, force: true })
        await forgetAutoStart()
      }
    })
  })
}

/** Die gekoppelten Geräte im Profil der Test-App (agenten-zugriff/59). */
export const storedDevices = async () =>
  JSON.parse(await readFile(join(profile, 'agent-api', 'devices.json'), 'utf8')).devices

export const environment = { env: { MINIMAP_E2E_KONTEN: '1' } }

/** Das Bedienfeld am Rechner. */
export const panel = () => byRole('region', 'Remote Control')
export const togglePanel = () => byRole('button', 'Remote Control').click()
/** Die Adresse steht nur da, solange die Freigabe läuft. */
export const sharedAddress = () => panel().getByText(/^https:\/\/[\d.]+:\d+$/)
export const accessCode = () => panel().getByText(/^\d{3} \d{3}$/)

/** Schaltet die Freigabe ein und liest Adresse und Code, wie der Nutzer sie im Bedienfeld sieht. */
export async function shareComputer() {
  await togglePanel()
  await byRole('button', 'Remote Control aktivieren', panel()).click()
  const address = sharedAddress()
  await expect(address).toBeVisible()
  const code = accessCode()
  await expect(code).toBeVisible()
  return { url: await address.innerText(), code: await code.innerText() }
}

/**
 * Die Chats beginnen bei den Agenten. Erneutes Tippen öffnet die Sessionliste mit den laufenden Aufträgen.
 * @param {import('@playwright/test').Page} page
 */
export async function openSessions(page) {
  const chats = page.getByRole('navigation').getByRole('button', { name: /^Chats/ })
  await expect(chats).toHaveAttribute('aria-current', 'page')
  await expect(chats).toHaveAttribute('aria-description', 'Zu Sessions wechseln')
  await chats.click()
  await expect(chats).toHaveAttribute('aria-description', 'Zu Agenten wechseln')
}

/**
 * Öffnet die Adresse auf dem Handy und koppelt es mit dem Code; die Seite beginnt bei den Projekten.
 * @param {{ url: string, code: string }} share
 */
export async function connectPhone({ url, code }) {
  const phone = await openPhone(url)
  await phone.page.getByLabel('Zugangscode').pressSequentially(code)
  await expect(byRole('heading', 'Projekt wählen', phone.page)).toBeVisible()
  return phone
}

/**
 * Koppelt das Handy, wählt das offene Projekt und öffnet die Sessionliste.
 * @param {{ url: string, code: string }} share
 */
export async function pairPhone(share) {
  const phone = await connectPhone(share)
  // An der Zeile steht noch, ob darin etwas auf dich wartet.
  const opened = byRole('region', 'Geöffnet', phone.page)
  await byRole('button', new RegExp(`^${projectName}`), opened).click()
  await openSessions(phone.page)
  return phone
}

/** Erlaubt dem einen gekoppelten Gerät am Rechner, Sessions zu starten. */
export const allowStarts = () => byRole('checkbox', 'Sessions starten erlauben', panel()).click()
/** Erlaubt ihm auch zu steuern: umbenennen, wecken, Verknüpfungen lösen. */
export const allowControl = () => byRole('checkbox', 'Freigaben und Terminaleingaben erlauben', panel()).click()
