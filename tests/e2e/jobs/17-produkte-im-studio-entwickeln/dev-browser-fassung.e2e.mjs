// Job 17 „Produkte im Studio entwickeln“, Use Case 11 (job.md, agent-driven-interactions/63). Der Agent ist
// nachgebaut (`tests/fakes/mcp-agent.ts`): Er startet den Server „studio“ aus der Datei für `--mcp-config` und ruft
// dessen Werkzeuge, wenn der Test sie an `mcp-agent/calls.jsonl` anhängt. Seine Dateien ändert er auf seinem eigenen
// Weg; hier schreibt der Test die Quelle. Bindung, Fassungen und Übernahme im Einzelnen prüfen dev-browser.test.ts,
// dev-refresh.test.ts und studio-dev.test.ts.
import { appendFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { byRole, e2eRoot, expect, page, test, waitUntil } from '../../support/harness.mjs'
import { host } from '../../support/driver.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import { project, sidebarTab } from '../../support/shared.mjs'
import { profileFile, useStartState } from './ausgangslage.mjs'
import { sidebar } from './idee-und-research.mjs'

const prototypeId = 'pr-01m9fht620fjwa6c6e'
const session = '00000000-0000-4000-8000-000000000063'
const task = 'ho-01m9j8wh4r6m9wcn63'
const note = 'an-01m9j631vryj1tbm63'
const source = '.minimap/studio/anmeldung.html'
const studio = join(project, '.minimap', 'studio')
const agentFolder = join(e2eRoot, 'mcp-agent')
// Skripte in der Seite des Prototyps (Gast des Studios), keine Selektoren der App.
const title = 'document.title'
const field = "document.querySelector('input').value"

/** Die Seite des Prototyps in Fassung `version`: Titel und ein Eingabefeld. */
const pageText = (version) =>
  `<!doctype html><title>Anmeldung ${version}</title><h1>Fassung ${version}</h1><input aria-label="Name">\n`

/** Prototyp „Anmeldung“ mit Datei als Quelle und ein gesendeter Auftrag an die Session des Agenten. */
async function placePrototype() {
  await mkdir(join(studio, 'prototypes'), { recursive: true })
  await writeFile(join(project, source), pageText(1))
  const prototype = { schema_version: 2, id: prototypeId, name: 'Anmeldung', created_at: '2026-12-20T09:00:00Z' }
  await writeFile(
    join(studio, 'prototypes', `${prototypeId}.json`),
    JSON.stringify({ ...prototype, source: { kind: 'file', path: source } })
  )
  const record = {
    id: task,
    prototype: prototypeId,
    session,
    notes: [note],
    state: 'sent',
    path: `.minimap/studio/handoffs/${task}.md`,
    where: 'window',
    updatedAt: '2026-12-20T10:00:00.000Z',
    via: { kind: 'tool' }
  }
  await writeFile(await profileFile('studio-handoffs.json'), JSON.stringify({ [project]: { [task]: record } }))
  await writeFile(join(e2eRoot, 'mcp-agent.json'), JSON.stringify({ sessionId: session, id: 'devbrowser63' }))
}

async function clearAgent() {
  await writeFile(join(agentFolder, 'stop'), '').catch(() => undefined)
  await rm(join(e2eRoot, 'mcp-agent.json'), { force: true })
}

const lines = async (file) => (await readFile(file, 'utf8').catch(() => '')).split('\n').filter(Boolean)

/** Ein Aufruf des Agenten an den Server „studio“; die Antwort, sobald der Spieler sie schrieb. */
async function agent(tool, input = {}) {
  const index = (await lines(join(agentFolder, 'calls.jsonl'))).length
  await appendFile(join(agentFolder, 'calls.jsonl'), `${JSON.stringify({ server: 'studio', tool, input })}\n`)
  const answer = await waitUntil(
    async () => (await lines(join(agentFolder, 'answers.jsonl'))).map((line) => JSON.parse(line))[index],
    { timeout: 40_000, timeoutMsg: `Keine Antwort auf ${tool}.` }
  )
  return answer
}

/** Die Gäste, die eine Seite „Anmeldung …“ zeigen, mit Titel und Eingabe. */
async function pages() {
  const shown = []
  for (const guest of await host.browser.guests()) {
    const named = await host.browser.run(guest.id, title).catch(() => '')
    if (typeof named === 'string' && named.startsWith('Anmeldung'))
      shown.push({ id: guest.id, title: named, input: await host.browser.run(guest.id, field) })
  }
  return shown
}

// ohne Namen: Die Zeilen der Seitenleiste sind Listeneinträge, deren Inhalt keinen zugänglichen Namen ergibt.
const prototypeRow = () => sidebar().locator('[data-studio-prototype]', { hasText: 'Anmeldung' })
const main = () => page().getByRole('main')

nordlicht(({ restartAndOpenProject }) => {
  test.describe('Produkte im Studio entwickeln › Neue Fassung im Dev-Browser prüfen und übernehmen', () => {
    useStartState()
    test.afterEach(clearAgent)

    // 1. Prototyp „Anmeldung“ (Datei) und gesendeten Auftrag anlegen, Nordlicht öffnen, Studio.
    // 2. Rechtsklick auf „Anmeldung“, „Neue Session …“, „Starten“ → der Agent startet mit dem Server „studio“.
    // 3. Der Agent ruft `open_dev_browser` → die Nutzeransicht zeigt Fassung 1.
    // 4. Der Nutzer tippt „Mein Name“ ins Feld → `dev_status` nennt weder Eingabe noch Inhalt.
    // 5. „Prüftab freigeben …“, „Lesen und testen“, „Freigeben“ → Prüftab „aktiv“.
    // 6. Der Agent ändert die Quelle und ruft `dev_refresh` → Fassung 2 im Prüftab, die Nutzeransicht behält
    //    Fassung 1 mit „Mein Name“.
    // 7. Zum Tab der Nutzeransicht → „Fassung 2 im Prüftab“, Fassung 1 mit „Mein Name“.
    // 8. „Übernehmen“, Rückfrage „Fassung 2 übernehmen?“, „Übernehmen“ → die Nutzeransicht zeigt Fassung 2.
    test('Die neue Fassung steht im Prüftab; die Nutzeransicht behält Fassung 1 mit Eingabe bis zur Übernahme', async () => {
      await test.step('Prototyp und Auftrag anlegen, Nordlicht öffnen, Studio', async () => {
        await placePrototype()
        await restartAndOpenProject()
        await sidebarTab('studio').click()
        await expect(prototypeRow()).toBeVisible()
      })

      await test.step('„Neue Session …“ am Prototyp, „Starten“: der Agent startet mit dem Server „studio“', async () => {
        // Das Menü der Zeile steht im Fenster, nicht im Hauptprozess.
        await prototypeRow().click({ button: 'right' })
        await byRole('menuitem', 'Neue Session …').click()
        await byRole('button', /^Starten/, byRole('dialog', 'Neue Session')).click()
        const ready = await waitUntil(() => readFile(join(agentFolder, 'ready.json'), 'utf8').catch(() => undefined), {
          timeout: 40_000,
          timeoutMsg: 'Der Agent hat den Server nicht gestartet.'
        })
        expect(JSON.parse(ready).studio).toContain('open_dev_browser')
      })

      await test.step('`open_dev_browser`: die Nutzeransicht zeigt Fassung 1', async () => {
        // Bis die App die Session kennt, weist das Gateway ab; der Agent fragt wie Claude Code noch einmal.
        const opened = await waitUntil(
          async () => {
            const answer = await agent('open_dev_browser')
            return answer.isError ? undefined : answer
          },
          { timeout: 60_000, timeoutMsg: 'open_dev_browser blieb abgewiesen.' }
        )
        expect(opened.value).toMatchObject({ prototype: prototypeId, scope: 'none' })
        await expect.poll(async () => (await pages()).map((shown) => shown.title)).toEqual(['Anmeldung 1'])
      })

      let userView
      await test.step('„Mein Name“ eintippen: `dev_status` nennt weder Eingabe noch Inhalt', async () => {
        const [shown] = await pages()
        if (!shown) throw new Error('Die Nutzeransicht fehlt.')
        userView = shown.id
        await host.browser.run(userView, `${field} = 'Mein Name'`)
        const status = await agent('dev_status')
        expect(status.value.views).toHaveLength(1)
        expect(JSON.stringify(status.value)).not.toContain('Mein Name')
        expect(JSON.stringify(status.value)).not.toContain('Fassung 1')
      })

      await test.step('„Prüftab freigeben …“ mit „Lesen und testen“: Prüftab aktiv', async () => {
        await byRole('button', 'Prüftab freigeben …', main()).click()
        const dialog = byRole('dialog', 'Prüftab freigeben')
        await byRole('radio', 'Lesen und testen', dialog).check()
        await byRole('button', /^Freigeben/, dialog).click()
        await expect(main()).toContainText('aktiv')
      })

      await test.step('Neue Quelle, `dev_refresh`: Fassung 2 im Prüftab, die Nutzeransicht behält Fassung 1 samt Eingabe', async () => {
        await writeFile(join(project, source), pageText(2))
        const refreshed = await agent('dev_refresh', { expect: 1 })
        expect(refreshed.value).toMatchObject({ version: 2, previous: 1, shown: 1, check: 'loaded' })
        await expect.poll(async () => (await pages()).find((shown) => shown.id !== userView)?.title).toBe('Anmeldung 2')
        expect((await pages()).find((shown) => shown.id === userView)).toMatchObject({
          title: 'Anmeldung 1',
          input: 'Mein Name'
        })
      })

      await test.step('Zum Tab der Nutzeransicht: „Fassung 2 im Prüftab“, Fassung 1 mit „Mein Name“', async () => {
        await byRole('tab', /^Anmeldung 1/, main()).click()
        await expect(main()).toContainText('Fassung 2 im Prüftab')
        expect((await pages()).find((shown) => shown.id === userView)).toMatchObject({ input: 'Mein Name' })
      })

      await test.step('„Übernehmen“ und bestätigen: die Nutzeransicht zeigt Fassung 2', async () => {
        await byRole('button', 'Übernehmen', main()).click()
        await expect(main()).toContainText('Fassung 2 übernehmen?')
        await byRole('button', 'Übernehmen', main()).click()
        await expect.poll(async () => (await pages()).find((shown) => shown.id === userView)?.title).toBe('Anmeldung 2')
      })
    })
  })
})
