// Job 02 „Sehen, wo ich gebraucht werde“, Use Case 3 (job.md). „Gehe zu“ läuft über das Menü der App
// im Hauptprozess, wie die Kürzel; Sessions, Tickets und Starts kommen als Dateien von außen.
import { appendFile, utimes, writeFile } from 'node:fs/promises'
import { sessionTitles } from '../../fixtures/fixtures.mjs'
import { Key, byRole, expect, find, inPage, keys, test } from '../../support/harness.mjs'
import { goTo, project } from '../../support/shared.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import {
  useStartState,
  background,
  childId,
  line,
  removeTicket,
  seedTicket,
  sessionId,
  transcriptOf,
  transcripts
} from './ausgangslage.mjs'
import { join } from 'node:path'

const row = (title) => byRole('treeitem', new RegExp(`^${title}, `))
const tab = (name) => byRole('tab', name)
/** Der Fokus steht im Baum des Reiters (`sessions` oder `explorer`). */
const focusIn = (panel) =>
  // ohne Namen: Der Fokus wird in inPage am DOM geprüft, die ID trennt die Reiter.
  inPage((wanted) => !!document.activeElement?.closest(`#sidebar-panel-${wanted} [role="tree"]`), panel)
const focusedLabel = () => inPage(() => document.activeElement?.getAttribute('aria-label') ?? null)
// ohne Namen: Die Einträge über dem Baum stehen in einer Navigation ohne eigenen Namen.
const views = () => find('#sidebar-panel-sessions nav.views')
const viewRow = (name) => byRole('button', new RegExp(`^${name}`), views())
const ticketHeading = /^Baum, Ticket 01 Ansicht prüfen/

nordlicht(({ openProject }) => {
  test.describe('Sehen, wo ich gebraucht werde › Über den Session-Baum zur Session springen', () => {
    const { run } = useStartState()

    test('Die Session aus dem Baum öffnet sich im Vollbild und ist dort markiert', async () => {
      await test.step('Umgebung öffnen, Reiter „Dateien“', async () => {
        // Die Vorlage ist älter als eine Woche; ein frischer Eintrag macht die beendete Session „kürzlich“.
        const finished = transcriptOf(sessionId(3))
        await appendFile(finished, line(sessionId(3), { type: 'custom-title', customTitle: sessionTitles.finished }))
        await utimes(finished, new Date(), new Date())
        await openProject()
        await tab('Dateien').click()
        await expect(byRole('treeitem', 'README.md')).toBeVisible()
      })

      await test.step('Gehe zu › Sessions: Reiter „Work“, der Fokus im Session-Baum', async () => {
        await goTo('sessions')
        await expect.poll(() => focusIn('sessions')).toBe(true)
      })

      let first
      await test.step('Pfeil nach unten: der Fokus geht zur nächsten Zeile', async () => {
        first = await focusedLabel()
        await keys(Key.ArrowDown)
        await expect.poll(focusedLabel).not.toBe(first)
      })

      await test.step('Die beendete Session steht zugeklappt unter „1 beendete Session“', async () => {
        await expect(byRole('treeitem', '1 beendete Session')).toHaveAttribute('aria-expanded', 'false')
      })

      await test.step('„1 beendete Session“ aufklappen: die beendete eine Ebene tiefer', async () => {
        await byRole('treeitem', '1 beendete Session').click()
        await expect(row(sessionTitles.finished)).toHaveAttribute('aria-level', '3')
      })

      await test.step('Die beendete läuft wieder im Hintergrund: sie steht bei den anderen', async () => {
        await run(background(sessionId(3), 'baum02'))
        await expect(row(sessionTitles.finished)).toHaveAttribute('aria-level', '2')
      })

      await test.step('Zeile anklicken: das Terminal der Session im Vollbild', async () => {
        await row(sessionTitles.finished).click()
        await expect(byRole('textbox', 'Terminal input')).toBeAttached()
      })

      await test.step('Im Baum ist die offene Session markiert', async () => {
        await expect(row(sessionTitles.finished)).toHaveAttribute('aria-current', 'true')
      })

      await test.step('Gehe zu › Explorer: Reiter „Dateien“, der Fokus im Explorer', async () => {
        await goTo('explorer')
        await expect.poll(() => focusIn('explorer')).toBe(true)
      })
    })

    test('Ein Ticket mit wartender Session sagt im Baum und über dem Baum, dass es dich braucht', async () => {
      await test.step('Umgebung öffnen, Reiter „Work“: „Alle Sessions“ ist der aktuelle Ort', async () => {
        await openProject()
        await tab('Work').click()
        await expect(viewRow('Alle Sessions')).toHaveAttribute('aria-current', 'page')
      })

      await test.step('Ein Ticket nennt die wartende Session: es steht als Überschrift im Baum', async () => {
        await seedTicket(sessionId(1))
        await expect(byRole('treeitem', ticketHeading)).toHaveAttribute('aria-level', '1', { timeout: 20_000 })
      })

      await test.step('Die Überschrift nennt, dass darunter eine Session dich braucht', async () => {
        await expect(byRole('treeitem', ticketHeading)).toHaveAttribute(
          'aria-label',
          'Baum, Ticket 01 Ansicht prüfen, 1 braucht dich'
        )
      })

      await test.step('„Feature Backlog“ über dem Baum nennt das Ticket, das dich braucht', async () => {
        await expect(viewRow('Feature Backlog')).toHaveAttribute('aria-label', 'Feature Backlog: 1 Ticket braucht dich')
      })

      await test.step('„Feature Backlog“ öffnen: die Seite der Features, der Eintrag ist aktuell', async () => {
        await viewRow('Feature Backlog').click()
        await expect(viewRow('Feature Backlog')).toHaveAttribute('aria-current', 'page')
      })

      await test.step('„Alle Sessions“: zurück im Raster', async () => {
        await viewRow('Alle Sessions').click()
        await expect(find('h1=Sessions')).toBeVisible()
      })

      await test.step('Das Ticket ist gelöscht: die Überschrift verschwindet', async () => {
        await removeTicket()
        await expect(byRole('treeitem', ticketHeading)).not.toBeAttached({ timeout: 20_000 })
      })
    })

    // Der Start steht im Transkript der startenden Session, wie Claude Code ihn bei `claude --bg` schreibt.
    test('Eine mit „claude --bg“ gestartete Session steht eingerückt unter der startenden', async () => {
      const parent = sessionId(1)
      await test.step('Umgebung öffnen, Reiter „Work“: die wartende Session im Baum', async () => {
        await openProject()
        await tab('Work').click()
        await expect(row(sessionTitles.review)).toBeVisible()
      })

      await test.step('Die wartende startet „Baumkind“ mit claude --bg: es steht im Baum', async () => {
        const now = Date.now()
        await writeFile(
          join(transcripts, `${childId}.jsonl`),
          line(childId, {
            type: 'user',
            timestamp: new Date(now).toISOString(),
            message: { role: 'user', content: 'Prüfe den Baum.' }
          }) + line(childId, { type: 'custom-title', customTitle: 'Baumkind' })
        )
        await run({ sessionId: childId, kind: 'interactive', status: 'busy', cwd: project, startedAt: now })
        await appendFile(
          transcriptOf(parent),
          line(parent, {
            type: 'assistant',
            timestamp: new Date(now - 2000).toISOString(),
            message: {
              role: 'assistant',
              content: [
                {
                  type: 'tool_use',
                  id: 'toolu_baum02',
                  name: 'Bash',
                  input: { command: 'claude --bg --name=baumkind -- "Prüfe den Baum."' }
                }
              ]
            }
          }) +
            line(parent, {
              type: 'user',
              timestamp: new Date(now).toISOString(),
              message: {
                role: 'user',
                content: [
                  {
                    type: 'tool_result',
                    tool_use_id: 'toolu_baum02',
                    content: `backgrounded · ${childId.slice(0, 8)} · baumkind`
                  }
                ]
              }
            })
        )
        await expect(row('Baumkind')).toBeVisible({ timeout: 30_000 })
      })

      await test.step('„Baumkind“ steht direkt unter der wartenden, eine Ebene tiefer', async () => {
        const placement = () =>
          inPage((title) => {
            // ohne Namen: Die Reihenfolge der Zeilen steht nur im DOM des Session-Baums.
            const rows = [...document.querySelectorAll('#session-tree li[role="treeitem"]')]
            const at = rows.findIndex((one) => one.getAttribute('aria-label')?.startsWith(`${title}, `))
            const child = rows[at + 1]
            return {
              next: child?.getAttribute('aria-label')?.split(', ')[0],
              deeper: Number(child?.getAttribute('aria-level')) - Number(rows[at]?.getAttribute('aria-level'))
            }
          }, sessionTitles.review)
        await expect.poll(placement, { timeout: 30_000 }).toEqual({ next: 'Baumkind', deeper: 1 })
      })

      await test.step('Die wartende zuklappen: „Baumkind“ verschwindet', async () => {
        await row(sessionTitles.review).focus()
        await keys(Key.ArrowLeft)
        await expect(row('Baumkind')).not.toBeAttached()
      })

      await test.step('Wieder aufklappen: „Baumkind“ ist zurück', async () => {
        await keys(Key.ArrowRight)
        await expect(row('Baumkind')).toBeVisible()
      })
    })
  })
})
