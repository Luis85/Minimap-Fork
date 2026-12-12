import { expect, find, inPage, switchTo, test, waitUntil } from '../../support/harness.mjs'
import { host } from '../../support/driver.mjs'
import { nordlicht } from '../../fake/support/nordlicht.mjs'
import { capture } from '../../fake/support/shared.mjs'
import { inboxFixture, owner, openInbox, deliverySnapshot } from '../../fake/support/inbox-fixture.mjs'

const review = 'agent:inbox-ansicht-review'
const build = 'agent:inbox-ansicht-build'
const architecture = 'agent:inbox-ansicht-architektur'
const tab = (name) => find(`[data-inbox-tab="${name}"]`)

async function example(files) {
  await files.profile(review, [owner], {
    name: 'Prüfer',
    description: 'Prüft Änderungen auf Risiken und Tests.',
    activation: 'manual'
  })
  await files.profile(architecture, [owner], {
    name: 'Architekt',
    description: 'Plant die Umsetzung.',
    activation: 'manual'
  })
  await files.profile(build, [owner], {
    schema_version: 2,
    provider: 'mailbox',
    activation: 'mailbox',
    capability_profile: 'read-only',
    name: 'Build',
    description: 'Externes Postfach'
  })
  const participants = [owner, review, build, architecture]
  const decision = await files.thread('Review: Knopf und Dialog „Autopilot“', { participants })
  const questionId = await files.message(decision, 'Welche Farbe bekommt **angehalten** auf dem Knopf „Autopilot“?', {
    from: review,
    to: [owner],
    kind: 'decision_request',
    question: {
      reason: 'Amber ist für Fragen an Menschen reserviert.',
      impact: 'Die Abnahme wartet auf die Entscheidung.',
      options: ['Rot wie andere Fehler', 'Nur das Zustandswort']
    },
    references: [{ kind: 'ticket', path: '.scratch/always-on-agents/issues/08-dialog.md' }]
  })
  const task = await files.thread('Übergabe unter Windows', { participants })
  for (const [title, body] of [
    ['Worktree vorbereiten', 'Die Vorschau öffnet jetzt auch große Protokolle.'],
    ['Kosten pro Feature', 'Die Zuordnung ist vollständig.'],
    ['Verlauf im Terminal', 'Die letzten 80 Zeilen bleiben nach dem Wechsel erhalten.']
  ]) {
    const thread = await files.thread(title, { participants })
    await files.message(thread, body, { from: architecture, to: [owner], kind: 'status', expects_response: false })
  }
  return { task, questionId }
}

async function shot(name, width) {
  const directory = process.env.MINIMAP_E2E_ARTIFACTS
  if (!directory) throw new Error('Das Verzeichnis für die Prüfbilder fehlt.')
  await capture('inbox-' + name + '-' + width, directory, width, 900)
  await host.viewport.set(width, 900)
}

async function desktop(width, questionId) {
  await host.viewport.set(width, 900)
  await tab('messages').click()
  const list = find('.chat-list')
  if (!(await list.isVisible())) await find('.conversation .back').click()
  await find('button*=Alle', find('.filter-options')).click()
  await find('.chat-item*=Knopf und Dialog').click()
  await expect(find(`[data-inbox-message="${questionId}"] .inbox-question`)).toBeVisible()
  await shot('nachrichten', width)
  await find('.inbox .heading .button').click()
  await expect(find('.new-inbox-chat textarea')).toBeFocused()
  await shot('neu', width)
  await find('.new-inbox-chat textarea').press('Escape')
  await expect(find('.new-inbox-chat')).not.toBeVisible()
  await tab('jobs').click()
  await expect(find('.jobs tbody tr')).toBeVisible()
  await shot('auftraege', width)
  await tab('agents').click()
  await expect(find('.agent-directory tbody tr')).toBeVisible()
  await shot('agenten', width)
  await find('.inbox .heading .button').click()
  await expect(find('.profile-dialog [name=agent-name]')).toBeFocused()
  await shot('profil', width)
  await find('.profile-dialog [name=agent-name]').press('Escape')
  await expect(find('.profile-dialog')).not.toBeVisible()
  await tab('settings').click()
  await expect(find('.settings-inner')).toBeVisible()
  await shot('einstellungen', width)
}

nordlicht(({ openProject }) => {
  test('zeigt Inbox-Oberflächen auf Deutsch und Englisch bei vier Fensterbreiten', async () => {
    test.setTimeout(180000)
    const files = inboxFixture()
    try {
      const { task, questionId } = await example(files)
      const projectWindow = await openProject()
      await openInbox()
      // Die manuelle Aktivierung liefert eine sichtbare Zustellung ohne Modellaufruf.
      const job = await files.message(task, 'Bitte prüfe die Änderungen unter Windows.', { to: [review] })
      await waitUntil(async () => (await deliverySnapshot()).deliveries.some((row) => row.messageId === job), {
        timeout: 30000
      })
      for (const width of [1280, 1030]) await desktop(width, questionId)
      await host.language.unset()
      try {
        await host.menu.chooseRadio('English')
        await switchTo(projectWindow)
        await waitUntil(async () => (await inPage(() => document.documentElement.lang)) === 'en')
        for (const width of [700, 390]) {
          await host.viewport.set(width, 900)
          await tab('messages').click()
          if (!(await find('.chat-list').isVisible())) await find('.conversation .back').click()
          await expect(find('.chat-list')).toBeVisible()
          await shot('en-list', width)
          await find('.chat-item*=Knopf und Dialog').click()
          await expect(find('.inbox-question')).toBeVisible()
          await shot('en-decision', width)
          await find('.conversation .back').click()
          await find('.view-options').click()
          await expect(find('.inbox-options-dialog')).toBeVisible()
          await shot('en-view', width)
          await find('.view-done').click()
        }
      } finally {
        await host.menu.chooseRadio('Deutsch').catch(() => undefined)
        await host.language.set('de')
      }
    } finally {
      await host.viewport.clear()
      await files.cleanup()
    }
  })
})
