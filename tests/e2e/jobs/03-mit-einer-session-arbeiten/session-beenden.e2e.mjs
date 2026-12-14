// Job 03 „Mit einer Session arbeiten“, Use Case 7 (job.md). `claude stop` ist nachgebaut
// (tests/fakes/platform.ts): Nach 1,5 s nimmt es die Session aus `agents.json`. Unter Windows fragt die
// App vor dem Trennen eines offenen Terminals nach, sonst nur bei *läuft*.
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { byRole, e2eRoot, expect, test } from '../../support/harness.mjs'
import { isWindows, withDialogs } from '../../support/shared.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import { useStartState, openTile, sessionTitle, terminalInput } from './ausgangslage.mjs'

const attachId = 'beenden03'
const more = () => byRole('button', 'Weitere Aktionen')
const stop = () => byRole('menuitem', 'Beenden')
const question = () => byRole('alertdialog', `„${sessionTitle}“ beenden?`)
const operations = () => byRole('complementary', 'Session-Vorgänge')

nordlicht(({ openProject }) => {
  test.describe('Mit einer Session arbeiten › Session beenden', () => {
    const { runInBackground, attachStarted } = useStartState()

    test('Die Session ist beendet, Fortschritt und Ergebnis stehen im Fenster', async () => {
      await withDialogs(async ({ message }) => {
        await test.step('Umgebung Nordlicht öffnen, Kachel der Session öffnen', async () => {
          await runInBackground(attachId)
          await openProject()
          // Erst wenn ihr Terminal anhängt, läuft sie hier sicher im Hintergrund.
          await attachStarted(attachId)
          await openTile(sessionTitle).click()
          await expect(terminalInput()).toBeAttached()
        })

        await test.step('„Weitere Aktionen“', async () => {
          await more().click()
          await expect(stop()).toBeEnabled()
        })

        if (isWindows) {
          await test.step('„Beenden“: die Rückfrage steht im Fenster', async () => {
            await stop().click()
            await expect(question()).toBeVisible()
          })

          await test.step('„Abbrechen“: das Terminal bleibt', async () => {
            await byRole('button', /^Abbrechen/, question()).click()
            await expect(question()).not.toBeAttached()
            await expect(terminalInput()).toBeAttached()
          })

          await test.step('„Weitere Aktionen“, „Beenden“, bestätigen', async () => {
            await more().click()
            await stop().click()
            await byRole('button', 'Beenden', question()).click()
            await expect(operations()).toContainText('Claude Code beendet die Session')
          })
        } else {
          await test.step('„Beenden“', async () => {
            await stop().click()
            await expect(operations()).toContainText('Claude Code beendet die Session')
          })
        }

        await test.step('Das Ergebnis steht da, ohne Meldung des Systems', async () => {
          await expect(operations()).toContainText('Session beendet')
          expect(await message.calls()).toEqual([])
        })

        await test.step('agents.json: claude stop hat die Session beendet', async () => {
          await expect.poll(() => readFile(join(e2eRoot, 'agents.json'), 'utf8')).not.toContain(attachId)
        })
      })
    })
  })
})
