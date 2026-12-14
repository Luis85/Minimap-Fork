import { approveInboxRole } from '../support/inbox-role.mjs'
import { showInbox, selectInboxMessages, inboxFixture, owner, waitForDelivery } from '../support/inbox-fixture.mjs'
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, find, inPage, test, waitUntil } from '../support/harness.mjs'
import { nordlicht } from '../support/nordlicht.mjs'
import { project } from '../support/shared.mjs'

const agent = 'E2E Zusteller'
const profiles = join(project, '.minimap', 'agents')
const chats = join(project, '.minimap', 'chats')
const profile = join(profiles, 'e2e-zusteller.md')
const threadId = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/

async function sendChat(text) {
  const ignoreOffered = await inPage(async () => {
    const current = await window.minimap.inbox.list()
    return !current.threads.length && (await window.minimap.inbox.ignoreOffered())
  })
  await find('button=Neue Unterhaltung', find('.inbox')).click()
  await find(`.participant*=${agent}`, find('.new-inbox-chat')).locator('input').check()
  await find('.new-inbox-chat textarea').fill(text)
  await find('button=Senden', find('.new-inbox-chat')).click()
  const ignore = find('.chat-ignore-question')
  if (ignoreOffered) await find('button*=Abbrechen', ignore).click()
  // Die neue Unterhaltung ist bereits ausgewählt. Im schmalen Fenster
  // ist die Liste bis zur Rückkehr aus der Unterhaltung ausgeblendet.
  const current = find('.inbox .conversation')
  await expect(find(`.message-body*=${text}`, current)).toBeVisible()
  return find('.delivery-button', current)
}

async function retryLegacy(details) {
  // Der bestehende V1-Verlauf behält seine gebundene Session und den manuellen Wiederholungsweg.
  const fixture = inboxFixture()
  const actor = 'agent:e2e-zusteller'
  const title = 'Wiederholung im V1-Verlauf'
  const thread = await fixture.thread(title, { participants: [owner, actor] })
  const id = await fixture.message(thread, 'INBOX_RETRY', { to: [actor], kind: 'question' })
  const first = await waitForDelivery(id, 'failed')
  expect(first?.coordinated).not.toBe(true)
  await selectInboxMessages()
  await find(`.chat-item*=${title}`).click()
  await find('.conversation .delivery-button').click()
  await find('button=Erneut ausführen', details).click()
  await expect(find('tbody tr', details)).toContainText('erledigt')
  const done = await waitForDelivery(id, 'completed')
  expect(done?.sessionId).toBe(first?.sessionId)
  expect(done?.attempt).toBe(2)
  await details.getByRole('button', { name: 'Schließen', exact: true }).last().click()
}

nordlicht(({ openProject }) => {
  test('sendet einen Turn, wiederholt einen Fehler und stoppt die gewählte Zustellung', async () => {
    test.setTimeout(75_000)
    await mkdir(profiles, { recursive: true })
    await mkdir(chats, { recursive: true })
    const before = new Set(await readdir(chats))
    await writeFile(
      profile,
      [
        '---',
        'schema_version: 1',
        'id: e2e-zusteller',
        `name: ${agent}`,
        'activation: addressed',
        'allowed_targets: [human:owner]',
        '---',
        ''
      ].join('\n')
    )

    try {
      await openProject()
      await showInbox()
      await waitUntil(() => inPage(async () => (await window.minimap.inbox.list()).baseline > 0))
      await approveInboxRole('e2e-zusteller')
      const replied = await sendChat('INBOX_REPLY')
      await expect(replied).toContainText('erledigt')
      await expect(find('.message-body*=Antwort der Ersatz-CLI')).toBeVisible()

      const failed = await sendChat('INBOX_RETRY')
      await expect(failed).toContainText('gescheitert')
      await failed.click()
      const details = find('.inbox-delivery-dialog')
      // Ein abgeschlossener V2-Anspruch darf nicht erneut gestartet werden.
      await expect(find('button=Erneut ausführen', details)).toHaveCount(0)
      await details.getByRole('button', { name: 'Schließen', exact: true }).last().click()

      await retryLegacy(details)
      const running = await sendChat('INBOX_WAIT')
      await expect(running).toContainText('in Arbeit')
      await running.click()
      await find('button=Stoppen', details).click()
      await expect(find('tbody tr', details)).toContainText('abgebrochen')
    } finally {
      await rm(profile, { force: true })
      const after = await readdir(chats)
      for (const id of after) {
        if (threadId.test(id) && !before.has(id)) await rm(join(chats, id), { recursive: true, force: true })
      }
    }
  })
})
