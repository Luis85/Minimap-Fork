// Job 18 „Vom Handy aus weiterarbeiten“, Use Case 7 (job.md, remote-control/144): Der Agent veröffentlicht in seinem Chat
// einen Clickdummy, das Handy öffnet ihn und bedient ihn. Die Seite ist fremder Code: Derselbe Fall lässt sie alles
// versuchen, was sie nicht darf. Speicher und eingefrorenen Stand schreiben hier Dateien, wie nach der Prüfung der App.
// Was eine Adresse hergibt und wann sie endet, prüft tests/unit/main/adapters/remote-control/drafts.test.ts.
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { byRole, e2eRoot, expect, test } from '../../support/harness.mjs'
import { removeDecisions, storedQuestion } from '../../support/decisions.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import { useStartState } from './ausgangslage.mjs'
import { chatWithAgent, publishInChat } from './seite-im-chat.mjs'

const frozen = join(e2eRoot, 'profile', 'interaction-packages', 'entwurf')

/** Die Seite: ein Knopf, ein Feld, ein Skript aus dem Paket und ein Knopf, der ausbrechen will. */
const files = {
  'index.html': `<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>Minimap</title><link rel="stylesheet" href="app.css">
<button id="mehr">Mehr</button> <output id="zahl" aria-label="Zahl">0</output>
<label>Name <input id="name"></label> <output id="gruss" aria-label="Gruß"></output>
<a href="#ergebnis">Springen</a> <button id="ausbruch">Ausbruch</button> <button id="umleiten">Umleiten</button> <ul id="ergebnis" aria-label="Ergebnis"></ul>
<script type="module" src="app.js"></script></html>`,
  'app.css': '#zahl { color: rgb(1, 2, 3) }',
  'app.js': `
const by = (id) => document.getElementById(id)
by('mehr').onclick = () => { by('zahl').textContent = Number(by('zahl').textContent) + 1 }
by('name').oninput = () => { by('gruss').textContent = 'Hallo ' + by('name').value }
const image = (src) => new Promise((done, fail) => Object.assign(new Image(), { onload: done, onerror: () => fail(Error('gesperrt')), src }))
const attempts = {
  Speicher: () => localStorage.length,
  Kekse: () => document.cookie,
  Handyseite: () => parent.document.title,
  'Speicher der Handyseite': () => parent.localStorage.length,
  Rechner: () => fetch(new URL('/sessions', location.href)),
  'Rechner als Bild': () => image('/icon-192.png'),
  Internet: () => fetch('https://example.org/'),
  'Internet als Bild': () => image('https://example.org/bild.png'),
  Fenster: () => { if (!open('https://example.org/')) throw Error('gesperrt') },
  Ansicht: () => { top.location.href = 'https://example.org/' }
}
by('ausbruch').onclick = async () => {
  for (const [name, attempt] of Object.entries(attempts)) {
    const result = await Promise.resolve().then(attempt).then(() => 'offen', () => 'gesperrt')
    by('ergebnis').append(Object.assign(document.createElement('li'), { textContent: name + ': ' + result }))
  }
}
by('umleiten').onclick = () => { location.href = '/' }`
}
const attempts = [
  ...['Speicher', 'Kekse', 'Handyseite', 'Speicher der Handyseite', 'Rechner', 'Rechner als Bild'],
  ...['Internet', 'Internet als Bild', 'Fenster', 'Ansicht']
]

/** Eine Seite ohne Frage und ihr Stand, wie ihn die Veröffentlichung einfriert. */
async function draft(session) {
  await mkdir(join(frozen, 'v1', 'files'), { recursive: true })
  await writeFile(join(frozen, 'v1', 'digest'), '0'.repeat(64))
  for (const [name, text] of Object.entries(files)) await writeFile(join(frozen, 'v1', 'files', name), text)
  const record = storedQuestion('entwurf', session, { title: 'Neue Kasse', purpose: 'report', state: 'published' })
  const content = { type: 'custom', package: '.scratch/kasse/prototype/neu' }
  const revisions = record.revisions.map((one) => ({ ...one, interaction: { ...one.interaction, content } }))
  return { ...record, revisions }
}

nordlicht(({ restartAndOpenProject }) => {
  test.describe('Vom Handy aus weiterarbeiten › Einen Clickdummy bedienen', () => {
    useStartState()
    test.afterEach(async () => {
      await removeDecisions()
      await rm(frozen, { recursive: true, force: true })
    })

    // 1. Umgebung öffnen, freigeben, Handy koppeln, Auftrag vom Handy → die Antwort.
    // 2. Der Agent veröffentlicht einen Clickdummy → Karte im selben Chat; antippen → die Seite unter dem Kopf mit Titel.
    // 3. Tippen und schreiben → die Seite antwortet, mit Skript und Stil aus ihrem Paket.
    // 4. Die Seite versucht Speicher, Zugang, Rechner, Internet, Fenster und Ansicht → alles gesperrt, der Kopf bleibt.
    // 5. „Zurück“ → der Chat mit der Karte.
    test('Der Clickdummy öffnet sich aus dem Chat und lässt sich bedienen, kommt aber an nichts außerhalb seines Rahmens', async () => {
      test.setTimeout(120_000)
      const { page, port } = await chatWithAgent(restartAndOpenProject)
      let place = 0
      const card = page.getByRole('button', { name: /^Neue Kasse/ })
      const frame = page.frameLocator('iframe[title="Neue Kasse"]').locator('body')

      await test.step('Der Agent veröffentlicht den Clickdummy: Die Karte öffnet ihn', async () => {
        await publishInChat(restartAndOpenProject, port, async (session) => ({ entwurf: await draft(session) }))
        await expect(card).toBeVisible({ timeout: 30_000 })
        place = await page.evaluate(() => history.state.place)
        await card.click()
        await expect(byRole('heading', 'Neue Kasse', page)).toBeVisible()
      })

      await test.step('Tippen und schreiben: Die Seite antwortet', async () => {
        await byRole('button', 'Mehr', frame).click()
        await byRole('button', 'Mehr', frame).click()
        await expect(byRole('status', 'Zahl', frame)).toHaveText('2')
        await expect(byRole('status', 'Zahl', frame)).toHaveCSS('color', 'rgb(1, 2, 3)')
        await byRole('textbox', 'Name', frame).pressSequentially('Kim')
        await expect(byRole('status', 'Gruß', frame)).toHaveText('Hallo Kim')
        await byRole('link', 'Springen', frame).click()
      })

      await test.step('Alles außerhalb des Rahmens ist gesperrt, Titel und „Zurück“ bleiben', async () => {
        const address = page.url()
        await byRole('button', 'Ausbruch', frame).click()
        await expect(byRole('list', 'Ergebnis', frame).getByRole('listitem')).toHaveText(
          attempts.map((name) => `${name}: gesperrt`)
        )
        // Auch der eigene Rahmen führt nicht auf die Handyseite, sonst stünde sie unter fremdem Titel.
        await byRole('button', 'Umleiten', frame).click()
        await expect(byRole('button', 'Umleiten', frame)).not.toBeAttached()
        expect(page.url()).toBe(address)
        await expect(page.locator('iframe')).toHaveCount(1)
        await expect(frame.getByLabel('Zugangscode')).not.toBeAttached()
        await expect(byRole('heading', 'Neue Kasse', page)).toBeVisible()
      })

      await test.step('„Zurück“: der Chat mit der Karte', async () => {
        await byRole('button', 'Zurück', page).click()
        await expect(card).toBeFocused()
        // Der Sprung in der Seite steht auch im Verlauf; bliebe er, öffnete die Zurück-Geste sie wieder.
        await expect.poll(() => page.evaluate(() => history.state.place)).toBe(place)
      })
    })
  })
})
