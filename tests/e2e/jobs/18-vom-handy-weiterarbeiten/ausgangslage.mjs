// Ausgangslage für Job 18 „Vom Handy aus weiterarbeiten“ (job.md): Nordlicht mit Chats, die ein Ersatz beantwortet
// (`MINIMAP_E2E_KONTEN=1`, tests/e2e/build/account-chat.ts), und das Bedienfeld „Remote Control“ am Rechner. Server,
// Zertifikat, Kopplung und Handyseite sind echt (tests/e2e/build/remote-host.ts).
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { projectName } from '../../fixtures/fixtures.mjs'
import { byRole, e2eRoot, expect, restartApp, test } from '../../support/harness.mjs'
import { openPhone } from '../../support/phone.mjs'
import { project } from '../../support/shared.mjs'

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

const pullFiles = {
  record: join(project, '.minimap', 'pull-requests', 'pr-export.md'),
  area: join(project, '.scratch', 'export'),
  // Antworten von git im Testprofil (tests/fakes/platform.ts) und woran Minimap den Git-Ordner dazu erkennt.
  answers: join(e2eRoot, 'git-antworten.json'),
  head: join(project, 'HEAD')
}
/** Der Pfad des Tickets `number` von `bigPullRequest`, wie die Akte ihn nennt. */
export const exportTicket = (number) => `.scratch/export/issues/${String(number).padStart(2, '0')}-schritt.md`
export const pullRecord = () => readFile(pullFiles.record, 'utf8')
/** Legt `text` als Ticket ab, wie ein Agent, der in der Arbeitskopie schreibt. */
export const writeExportTicket = (number, status) =>
  writeFile(
    join(project, exportTicket(number)),
    `# ${number}: Schritt ${number}\n\n**Status:** ${status}\n\nWas zu tun ist.\n`
  )

/**
 * Ein Pull Request „CSV-Export“ mit `count` verknüpften Tickets, davon `built` erledigt; sein Branch ist in Nordlicht
 * ausgecheckt. Er steht auf GitHub, das in der Test-App niemand erreicht. Nach `useStartState()`.
 */
export function useBigPullRequest({ count, built }) {
  test.beforeEach(async () => {
    const head = 'a'.repeat(40)
    const checkout = `worktree ${project.replaceAll('\\', '/')}\nHEAD ${head}\nbranch refs/heads/feature/export\n\n`
    const answers = [
      { args: ['--version'], stdout: 'git version 2.48.1\n' },
      { args: ['rev-parse', '--verify', '--quiet', 'HEAD'], cwd: project, stdout: `${head}\n` },
      { args: ['symbolic-ref', '--quiet', '--short', 'HEAD'], cwd: project, stdout: 'feature/export\n' },
      { args: ['-c', 'core.longpaths=true', 'worktree', 'list', '--porcelain'], cwd: project, stdout: checkout }
    ]
    await writeFile(pullFiles.answers, JSON.stringify(answers))
    await writeFile(pullFiles.head, 'ref: refs/heads/feature/export\n')
    await mkdir(join(pullFiles.area, 'issues'), { recursive: true })
    await writeFile(join(pullFiles.area, 'spec.md'), '# Export\n')
    const numbers = Array.from({ length: count }, (_, index) => index + 1)
    for (const number of numbers) await writeExportTicket(number, number <= built ? 'resolved' : 'ready-for-agent')
    await mkdir(join(project, '.minimap', 'pull-requests'), { recursive: true })
    const url = 'https://github.com/beispiel/nordlicht/pull/12'
    await writeFile(
      pullFiles.record,
      [
        '---\nschema_version: 3\nid: pr-export\ntitle: CSV-Export\nstage: in-development\nassignees: [kim]',
        'collaborators: []\nblocked_by: []\nbranch: feature/export\nbase: main',
        `tickets:\n${numbers.map((number) => `  - ${exportTicket(number)}`).join('\n')}`,
        `github: { number: 12, url: '${url}', state: open, draft: true, author: kim, assignees: [kim], labels: ['stage:in-development'], head_sha: ${head} }`,
        '---\n\n# CSV-Export\n\nListen lassen sich als CSV speichern.\n'
      ].join('\n')
    )
  })
  test.afterEach(async () => {
    for (const path of Object.values(pullFiles)) await rm(path, { recursive: true, force: true })
    await rm(join(profile, 'extension-data', 'pull-requests', 'data.json'), { force: true })
  })
}
