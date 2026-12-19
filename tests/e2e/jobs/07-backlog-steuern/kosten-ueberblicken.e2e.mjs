// Job 07 „Backlog steuern“, Use Case 10 (job.md): die Kosten des Ordners auf der Seite „Kosten“ (kosten/06).
import { copyFile, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { host } from '../../support/driver.mjs'
import { byRole, e2eRoot, expect, innerText, test } from '../../support/harness.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import { project } from '../../support/shared.mjs'
import { backlog, openBacklog, ticket, ticketTwo, useStartState } from './ausgangslage.mjs'

/**
 * Die Session des Fixture-Transkripts: zwei Antworten von Opus 4.5 am 10. Dezember 2026,
 * geschätzt 0,07 $ (2000 Eingabe, 2000 Ausgabe, 20 000 Cache lesen), gemeldet 0,12 $. */
const costSession = '00000000-0000-4000-8000-000000000061'
const fixture = fileURLToPath(new URL('../../../../fixtures/kosten/transkript-mit-verbrauch.jsonl', import.meta.url))
const transcript = join(e2eRoot, 'claude', 'projects', project.replace(/[^a-zA-Z0-9]/g, '-'), `${costSession}.jsonl`)
const csvFile = join(e2eRoot, 'kosten-export.csv')

const main = () => byRole('main', 'Hauptbereich')
const costsPage = () => byRole('region', 'Features', main())

nordlicht(({ openProject }) => {
  test.describe('Backlog steuern › Kosten überblicken', () => {
    useStartState()

    test.beforeEach(async () => {
      await copyFile(fixture, transcript)
      // Die Session hängt an #02, wie nach „Session am Ticket starten“.
      await writeFile(ticket('02-zwei.md'), `---\nsessions: ["${costSession}"]\n---\n${ticketTwo}`)
    })
    test.afterEach(async () => {
      await rm(transcript, { force: true })
      await rm(csvFile, { force: true })
    })

    // 1. Nordlicht öffnen, Feature Backlog, „Kosten“ → Überschrift „Kosten“, „Sessions dieses Rechners“.
    // 2. Zeitraum „Alles“ → Summe „0,07 $ geschätzt“ und „0,12 $ gemeldet“, Zeile Alpha mit „100 % des Ordners“.
    // 3. Teuerste Sessions → „Kosten ansehen“ an „#02 · Alpha“.
    // 4. „CSV exportieren“, im Speichern-Dialog des Systems einen Ort wählen → „CSV gespeichert.“
    // 5. Die Datei auf der Platte: Kopfzeile, je Tag eine Zeile der Session mit Ticket, ohne Pfade.
    // 6. Zurück-Link „Feature Backlog“ → die Übersicht der Features.
    test('Die Kosten des Ordners stehen nach Feature und Session da und landen als CSV auf der Platte', async () => {
      test.setTimeout(120_000)
      const save = await host.mockDialog('chooseSaveFile')
      try {
        await save.resolveWith(csvFile)

        await test.step('Nordlicht öffnen, im Feature Backlog „Kosten“ wählen', async () => {
          await openProject()
          await openBacklog()
          await byRole('button', 'Kosten', backlog()).click()
          await expect(byRole('heading', 'Kosten', main())).toBeFocused()
          await expect(main()).toContainText('Sessions dieses Rechners')
        })

        await test.step('Zeitraum „Alles“ wählen', async () => {
          await byRole('button', 'Alles', byRole('group', 'Zeitraum', main())).click()
          await expect(main()).toContainText(/0,07\s\$\s*geschätzt/, innerText)
          await expect(main()).toContainText(/0,12\s\$\s*gemeldet/, innerText)
          await expect(costsPage()).toContainText(/Alpha[\s\S]*100\s%\sdes Ordners/, innerText)
        })

        await test.step('Die teuersten Sessions ansehen', async () => {
          await expect(byRole('region', 'Teuerste Sessions', main())).toContainText(
            /Kosten ansehen[\s\S]*#02 · Alpha/,
            innerText
          )
        })

        await test.step('„CSV exportieren“ und im Dialog des Systems einen Ort wählen', async () => {
          await byRole('button', 'CSV exportieren', main()).click()
          await expect(main()).toContainText('CSV gespeichert.')
          await expect.poll(async () => (await save.calls()).length).toBe(1)
        })

        await test.step('Die Datei auf der Platte hat je Tag eine Zeile der Session, ohne Pfade', async () => {
          const lines = (await readFile(csvFile, 'utf8')).trimEnd().split('\r\n')
          expect(lines[0]).toMatch(/^session_id,provider,model,/)
          expect(lines).toHaveLength(2)
          expect(lines[1]).toContain(`${costSession},`)
          expect(lines[1]).toContain('#02 Zwei')
          expect(lines.join('\n')).not.toContain('.scratch')
        })

        await test.step('Zurück-Link „Feature Backlog“', async () => {
          await byRole('button', 'Feature Backlog', main()).first().click()
          await expect(backlog()).toBeVisible()
        })
      } finally {
        await save.restore()
      }
    })
  })
})
