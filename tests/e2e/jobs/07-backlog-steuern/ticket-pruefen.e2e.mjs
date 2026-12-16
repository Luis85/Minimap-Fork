import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { Key, expect, find, inPage, innerText, keys, test } from '../../support/harness.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import { showFeatures } from '../../support/shared.mjs'
import { inboxFixture, qaAgent, openInboxForMeasure as openInbox, snapshot } from '../../support/inbox-fixture.mjs'
import { agentsFile, details, scratch, ticket, useStartState } from './ausgangslage.mjs'
async function confirmParallel() {
  const question = find('dialog.writer-question[open]')
  const result = find('.rework-state').filter({
    hasText: /Nacharbeit konnte nicht gestartet werden|Nacharbeit gestartet/
  })
  await expect(question.or(result)).toBeVisible()
  if (!(await question.isVisible())) return
  await expect(find('button.cancel', question)).toBeFocused()
  await find('button=Einmal parallel starten', question).click()
}
nordlicht(({ openProject }) => {
  useStartState()
  test('öffnet aus der Prüfliste über zwei Features direkt die Abnahme und findet die Zeile wieder', async () => {
    await mkdir(join(scratch, 'beta', 'issues'), { recursive: true })
    await writeFile(join(scratch, 'beta', 'spec.md'), '# Beta\n')
    const next = join(scratch, 'beta', 'issues', '01-pruefen.md')
    await writeFile(next, '# 01: Rechnung\n\n**Status:** ready-for-human\n')
    await writeFile(ticket('02-zwei.md'), '---\nstage: verify\n---\n# 02: Zwei\n\n**Status:** ready-for-agent\n')
    await openProject()
    await showFeatures()
    await expect(find('button.review-row*=Alpha')).toBeVisible()
    const row = find('button.review-row*=Beta')
    await expect(row).toContainText('Rechnung', innerText)
    await row.evaluate((element) => element.focus())
    await keys(Key.Enter)
    await expect(find('.review-page h1')).toHaveText(/Rechnung/)
    await expect(details()).not.toBeAttached()
    await find('button.history-back').click()
    await expect(find('button.review-row:focus')).toContainText('Rechnung', innerText)
  })

  for (const linked of [true, false]) {
    test('stellt die Rückgabe mit Bug, Beleg und Entwurf zusammen · Chat ' + linked, async () => {
      const file = linked ? '04-umfang-mit-chat.md' : '04-umfang-ohne-chat.md'
      const source = ticket(file)
      const path = '.scratch/alpha/issues/' + file
      const original = '---\nstage: verify\n---\n# 04: Umfang\n\n**Status:** ready-for-agent\n\n- [x] Farbe\n'
      await writeFile(source, original)
      await openProject()
      await showFeatures()
      await find('button.review-row*=Umfang').click()
      await find('.guide-link').click()
      await find('.point-evidence summary').click()
      await find('.point-evidence textarea').fill('Farbvergleich')
      await find('.save-evidence').click()
      await find('.point-evidence .drop').evaluate((node) => {
        const transfer = new DataTransfer()
        transfer.items.add(
          new File([Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10, 1)], 'bild.png', { type: 'image/png' })
        )
        node.dispatchEvent(new DragEvent('drop', { bubbles: true, dataTransfer: transfer }))
      })
      await expect(find('.point-evidence')).toContainText('bild.png')
      await find('.report-bug').click()
      await find('.bug-title').fill('Kontrast')
      await find('.bug-actual').fill('Zu hell')
      await find('dialog[open] [type=submit]').click()
      await expect(find('.bug-link')).toBeVisible()
      await find('.guide-details').click()
      await find('button*=Prüfnotizen', find('.review-tabs')).click()
      await find('.add-note').click()
      await find('.note-editor textarea').fill('Nur lokal')
      await find('.save-note').click()
      await expect(find('.review-notes')).toContainText('Nur lokal')
      await find('.add-note').click()
      await find('.note-editor textarea').fill('Mein Entwurf')
      await find('.return-ticket').click()
      const preview = find('.handoff-preview')
      for (const value of ['Kontrast', 'Farbvergleich', 'bild.png', 'Mein Entwurf'])
        await expect(preview).toContainText(value)
      await expect(preview).not.toContainText('Nur lokal')
      await find('.cancel-decision').click()
      expect(await readFile(source, 'utf8')).toBe(original)
      await find('.return-ticket').click()
      await find('.rework-task').fill('Kontrast korrigieren')
      if (linked) await find('.link-chat').click()
      await find('.start-rework').click()
      await find('.confirm-decision').click()
      await expect(find('.rework-state')).toHaveText('Keine Session gestartet')
      const text = await readFile(source, 'utf8')
      expect(text.includes('minimap-review:')).toBe(linked)
      expect(text).toContain('assets/04-proof-')
      expect(text).toContain('Mein Entwurf')
      expect(text).not.toContain('Nur lokal')
      const history = await inPage((value) => window.minimap.workflow.returnHistory(value), path)
      const entry = history.entries.at(-1)
      expect(entry.action.handoff.assets).toHaveLength(1)
      expect(entry.action.handoff.bugs).toHaveLength(1)
      expect(Boolean(entry.action.handoff.chat)).toBe(linked)
      expect(entry.chat.events.some((event) => event.note.text === 'Nur lokal')).toBe(true)
      if (linked) expect(text).toContain('minimap-review:' + entry.id)
    })
  }

  test('behält Prüfnotiz, Frage und Textauswahl beim Wechsel zwischen Rückgabe und Prüfchat', async () => {
    const files = inboxFixture()
    try {
      await files.profile(qaAgent, undefined, { activation: 'manual' })
      await writeFile(
        ticket('04-rueckfrage.md'),
        '---\nstage: verify\n---\n# 04: Rückfrage\n\n**Status:** ready-for-agent\n'
      )
      await openProject()
      await showFeatures()
      await find('button.review-row*=Rückfrage').click()
      await find('button*=Prüfnotizen', find('.review-tabs')).click()
      await find('button.add-note').click()
      await find('.note-editor textarea').fill('Position prüfen')
      await find('.save-note').click()
      await find('.note-chat').click()
      await expect(find('.review-chat [data-event]')).toBeFocused()
      const before = (await snapshot()).threads.length
      await find('.review-chat select').selectOption({ value: qaAgent })
      await find('.review-chat textarea').fill('Welche Position gilt?')
      await find('.review-chat button[type="submit"]').click()
      await expect(find('.review-chat')).toContainText('Antwort ausstehend')
      expect((await snapshot()).threads).toHaveLength(before + 1)
      await find('.close-review-chat').click()
      await find('button.return-ticket').click()
      await find('textarea.rework-task').fill('Bitte korrigieren')
      await find('textarea.rework-task').evaluate((area) => area.setSelectionRange(2, 5))
      await find('.waiting-review button').click()
      await expect(find('.review-chat [data-event]:focus')).toContainText('Welche Position gilt?')
      await find('.close-review-chat').click()
      await expect(find('textarea.rework-task')).toHaveValue('Bitte korrigieren')
      await expect(find('textarea.rework-task')).toBeFocused()
      expect(await find('textarea.rework-task').evaluate((area) => [area.selectionStart, area.selectionEnd])).toEqual([
        2, 5
      ])
      await find('.cancel-decision').click()
      await openInbox()
      await find('.review-threads .waiting-review button').click()
      await expect(find('.review-chat')).toContainText('Position prüfen')
    } finally {
      await files.cleanup()
    }
  })

  test('gibt erst nach bestätigtem Schreiben zurück und startet höchstens eine neue Nacharbeit', async () => {
    const agents = await readFile(agentsFile, 'utf8')
    const body = (title) => '---\nstage: verify\n---\n# ' + title + '\n\n**Status:** ready-for-agent\n'
    const plain = ticket('04-ohne.md')
    const failed = ticket('05-fehler.md')
    // Das Wort im Ticketpfad erreicht den Fake über die eingebaute Vorlage.
    const success = ticket('06-Autopilot-Ersatz.md')
    const task = () => find('textarea.rework-task')
    const submit = () => find('button.confirm-decision')
    const open = async (title) => {
      // Das Ergebnis ist schon sichtbar, während der Dialog die übergebenen Notizen neu einliest.
      await expect(task()).not.toBeAttached()
      await showFeatures()
      await find('button.review-row*=' + title).click()
      await find('button.return-ticket').click()
      await task().fill('Suche korrigieren')
    }
    try {
      await writeFile(plain, body('04: Ohne Start'))
      await writeFile(failed, body('05: Fehlversuch'))
      await writeFile(success, body('06: Nacharbeiten'))
      await openProject()
      await open('Ohne Start')
      await find('button.cancel-decision').click()
      expect(await readFile(plain, 'utf8')).toBe(body('04: Ohne Start'))
      await find('button.return-ticket').click()
      await task().fill('Neuer Auftrag')
      await writeFile(plain, body('04: Ohne Start') + '\nNeue Zeile\n')
      await submit().click()
      await expect(find('dialog [role="alert"]')).toBeVisible()
      await expect(task()).toHaveValue('Neuer Auftrag')
      await find('input.start-rework').click()
      await submit().click()
      await expect(find('.rework-state')).toHaveText('Keine Session gestartet')
      expect(await readFile(plain, 'utf8')).toContain('Neuer Auftrag')
      await open('Fehlversuch')
      await submit().click()
      // Bei bereits laufenden Sessions gilt die Freigabe nur für diesen Start.
      await confirmParallel()
      await expect(find('.rework-state')).toHaveText('Nacharbeit konnte nicht gestartet werden')
      expect(await readFile(failed, 'utf8')).toContain('stage: build')
      await open('Nacharbeiten')
      await submit().evaluate((element) => {
        element.click()
        element.click()
      })
      await confirmParallel()
      await expect(find('.rework-state')).toHaveText('Nacharbeit gestartet')
      expect(await readFile(success, 'utf8')).toContain('00000000-0000-4000-8000-000000000030')
      const started = JSON.parse(await readFile(agentsFile, 'utf8')).filter((agent) => agent.id === 'auto30')
      expect(started).toHaveLength(1)
    } finally {
      await writeFile(agentsFile, agents)
    }
  })
})
