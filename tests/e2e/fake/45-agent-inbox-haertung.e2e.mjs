import { mkdir, mkdtemp, realpath, rename, rm, symlink, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { host } from '../support/driver.mjs'
import {
  e2eRoot,
  expect,
  find,
  inPage,
  page,
  restartApp,
  switchTo,
  test,
  waitUntil,
  windows
} from '../support/harness.mjs'
import { nordlicht } from '../support/nordlicht.mjs'
import { environmentReady, pick, switchToNewWindow, withDialogs } from '../support/shared.mjs'
import {
  changeLimits,
  chatRoot,
  deliverySnapshot,
  inboxFixture,
  inboxMarkdown,
  openInbox,
  owner,
  qaAgent,
  qaRelay,
  snapshot,
  selectInboxMessages,
  waitForDelivery
} from '../support/inbox-fixture.mjs'

// Der Umschalter der Titelleiste öffnet den gewählten Ordner neben Nordlicht.
// Das ursprüngliche Fenster bleibt für die anschließende Gegenprobe offen.
async function openBeside(folder) {
  await withDialogs(async ({ choose }) => {
    await pick(choose, folder)
    const known = windows()
    await find('.folder-switcher .switch').click()
    await find('.folder-switcher').getByRole('menuitem', { name: 'Ordner öffnen …', exact: true }).click()
    await switchToNewWindow(known, environmentReady)
  })
}

const started = (messageId) => waitForDelivery(messageId, 'running')
const completed = (messageId) => waitForDelivery(messageId, 'completed')

nordlicht(({ openProject }) => {
  test('nimmt nach einem Absturz nur bekannte wartende Zustellungen wieder auf', async () => {
    test.setTimeout(75_000)
    const files = inboxFixture()
    try {
      await files.profile(qaAgent)
      const thread = await files.thread('Neustart der Inbox')
      const historical = await files.message(thread, 'Historische Frage INBOX_REPLY')
      await openProject()
      await openInbox()
      const running = await files.message(thread, 'INBOX_WAIT')
      await started(running)
      // Eine fehlgeschlagene Wiederherstellung darf nachfolgende Fälle nicht global anhalten.
      const pending = await files.thread('Vorgemerkte Zustellung')
      await waitUntil(async () => (await snapshot()).threads.some((t) => t.id === pending.id))
      const pause = async (paused) =>
        inPage(({ threadId, paused }) => window.minimap.inbox.pauseThread({ threadId, paused }), {
          threadId: pending.id,
          paused
        })
      expect(await pause(true)).toEqual({ ok: true })
      const queued = await files.message(pending, 'INBOX_REPLY')
      expect((await waitForDelivery(queued, 'queued')).attempt).toBe(0)

      await host.process.crashMain()
      await test.step('Nach Absturz mit demselben Profil starten', () => restartApp({ afterCrash: true }))
      await openProject()
      await openInbox()
      expect((await deliverySnapshot()).pausedThreads).toContain(pending.id)
      const uncertain = await waitForDelivery(running, 'uncertain')
      expect(uncertain.attempt).toBe(1)
      expect((await waitForDelivery(queued, 'queued')).attempt).toBe(0)
      expect(await pause(false)).toEqual({ ok: true })
      expect((await completed(queued)).attempt).toBe(1)
      const relevant = (await deliverySnapshot()).deliveries.filter(({ threadId }) => threadId === thread.id)
      expect(relevant.find(({ messageId }) => messageId === running)).toMatchObject({ status: 'uncertain', attempt: 1 })
      expect(relevant.some(({ messageId }) => messageId === historical)).toBe(false)
    } finally {
      await files.cleanup()
    }
  })

  test('behandelt mit dem Branch geladene Nachrichten als Historie', async () => {
    const primary = await openProject()
    await openInbox()
    const files = inboxFixture()
    // Nordlicht bleibt ein bestätigter Ordner ohne Git. Die zweite Umgebung
    // besitzt ihr eigenes Repository bereits vor der ersten Registrierung.
    const root = await realpath(await mkdtemp(join(e2eRoot, 'inbox-checkout-')))
    const git = join(root, '.git')
    const agents = join(root, '.minimap', 'agents')
    const indexLock = join(git, 'index.lock')
    const answers = join(e2eRoot, 'git-antworten.json')
    let installed = false
    async function checkout(branch, head, tracked = '') {
      await writeFile(join(git, 'HEAD'), 'ref: refs/heads/' + branch + '\n')
      const recorded = JSON.stringify([
        { args: ['--version'], stdout: 'git version 2.48.1\n' },
        {
          cwd: root,
          args: ['-c', 'core.longpaths=true', 'worktree', 'list', '--porcelain'],
          stdout: `worktree ${root.replaceAll('\\', '/')}\nHEAD ${head}\nbranch refs/heads/${branch}\n\n`
        },
        { cwd: root, args: ['ls-files', '--cached', '-z', '--', '.minimap/chats/'], stdout: tracked }
      ])
      if (!installed) {
        await writeFile(answers, recorded, { flag: 'wx' })
        installed = true
        return
      }
      const staging = join(git, 'wechsel.tmp')
      await writeFile(staging, recorded, { flag: 'wx' })
      await rename(staging, answers)
    }
    try {
      await mkdir(git)
      await checkout('inbox-vorher', 'a'.repeat(40))
      await mkdir(agents, { recursive: true })
      const id = qaAgent.slice('agent:'.length)
      await writeFile(
        join(agents, id + '.md'),
        inboxMarkdown({ id, name: id, activation: 'addressed', allowed_targets: [owner] })
      )
      await openBeside(root)
      await openInbox()
      const initial = await snapshot()
      expect(initial.checkout).toBe('ref: refs/heads/inbox-vorher')
      expect((await deliverySnapshot()).journalAvailable).toBe(true)
      await writeFile(indexLock, '', { flag: 'wx' })
      const thread = await files.thread('Mit dem anderen Branch geladen', {}, join(root, '.minimap', 'chats'))
      const imported = await files.message(thread, 'INBOX_REPLY aus dem Checkout')
      // Den gesperrten Zwischenstand tatsächlich vom laufenden Wächter lesen lassen.
      await waitUntil(async () => {
        const model = await snapshot()
        return (
          model.checkout === undefined &&
          model.threads.some((chat) => chat.messages.some((message) => message.id === imported && !message.isNew))
        )
      })
      const folder = '.minimap/chats/' + thread.id + '/'
      await checkout('inbox-nachher', 'b'.repeat(40), folder + 'thread.md\0' + folder + imported + '.md\0')
      await unlink(indexLock)
      await waitUntil(async () => {
        const model = await snapshot()
        return (
          model.baseline > initial.baseline &&
          model.checkout === 'ref: refs/heads/inbox-nachher' &&
          model.threads.some((chat) => chat.messages.some(({ id, isNew }) => id === imported && !isNew))
        )
      })
      await selectInboxMessages()
      await expect(find('.chat-item*=Mit dem anderen Branch geladen')).toBeVisible()
      expect((await deliverySnapshot()).deliveries.some(({ messageId }) => messageId === imported)).toBe(false)
      const fresh = await files.message(thread, 'INBOX_REPLY nach dem Checkout')
      await completed(fresh)
      expect((await deliverySnapshot()).deliveries.some(({ messageId }) => messageId === imported)).toBe(false)
    } finally {
      if (installed) await rm(answers, { force: true })
      await rm(root, { recursive: true, force: true, maxRetries: 4, retryDelay: 100 })
      await switchTo(primary)
      await waitUntil(async () => (await snapshot()).checkout === null)
    }
  })

  test('hält die Kausalkette auch in einem neuen Chat an der Grenze an', async () => {
    const files = inboxFixture()
    let before
    try {
      await files.profile(qaAgent, [owner, qaRelay])
      await files.profile(qaRelay)
      await openProject()
      await openInbox()
      before = (await deliverySnapshot()).settings
      await changeLimits({ activations: 1 })
      const start = await files.thread('Kette beginnen')
      const seed = await files.message(start, 'Bitte vorbereiten INBOX_REPLY')
      await completed(seed)
      const follow = await files.thread('Grenze über Chat hinweg', { created_by: qaAgent })
      const blocked = await files.message(follow, 'Weitergabe in einen neuen Chat', {
        from: qaAgent,
        to: [qaRelay],
        correlation_id: seed
      })
      expect(await waitForDelivery(blocked, 'blocked')).toMatchObject({ reason: 'activation-limit', attempt: 0 })
      await selectInboxMessages()
      await find('.chat-list')
        .getByRole('button', { name: /Grenze über Chat hinweg/ })
        .click()
      await expect(find('.chain-stop')).toContainText('angehalten')
      await expect(find('.chain-stop')).toContainText('1 von 1')
    } finally {
      try {
        if (before) await changeLimits(before)
      } finally {
        await files.cleanup()
      }
    }
  })

  test('verweigert fremde Pfade und trennt Zustellungen zwischen Umgebungsfenstern', async () => {
    test.setTimeout(70_000)
    const files = inboxFixture()
    const foreign = await mkdtemp(join(e2eRoot, 'inbox-fremd-'))
    /** @type {string | undefined} */
    let junction
    try {
      await files.profile(qaAgent)
      const primary = await openProject()
      await openInbox()
      const local = await files.thread('Lokale Sicherheitsprobe')
      const outside = await files.thread('Fremder Chat', {}, join(foreign, '.minimap', 'chats'))
      const linked = await files.message(outside, 'INBOX_REPLY über Verweis')
      junction = join(chatRoot, outside.id)
      await symlink(outside.folder, junction, 'junction')

      const forged = await files.message(local, 'INBOX_REPLY vom System', { from: 'system:fake' })
      const traversal = await files.message(local, 'INBOX_REPLY mit Sprung', {
        references: [{ kind: 'artifact', path: '../fremd.md' }]
      })
      const absolute = await files.message(local, 'INBOX_REPLY mit fremdem Pfad', {
        references: [{ kind: 'artifact', path: join(foreign, 'fremd.md') }]
      })
      const valid = await files.message(local, 'INBOX_REPLY der erlaubten Datei')
      const delivery = await completed(valid)
      const list = await snapshot()
      expect(list.threads.some(({ id }) => id === outside.id)).toBe(false)
      expect(list.diagnostics).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ entry: expect.stringContaining(forged), reason: 'invalid-fields' }),
          expect.objectContaining({ entry: expect.stringContaining(traversal), reason: 'unsafe-reference' }),
          expect.objectContaining({ entry: expect.stringContaining(absolute), reason: 'unsafe-reference' })
        ])
      )
      expect(
        (await deliverySnapshot()).deliveries.filter(({ messageId }) =>
          [linked, forged, traversal, absolute].includes(messageId)
        )
      ).toEqual([])

      await openBeside(foreign)
      await openInbox()
      expect((await snapshot()).threads.map(({ id }) => id)).toEqual([outside.id])
      expect((await deliverySnapshot()).deliveries).toEqual([])
      const crossWindow = await inPage(
        (id) => window.minimap.inbox.controlDelivery({ id, action: 'cancel' }),
        delivery.id
      )
      expect(crossWindow).toEqual({ reason: 'missing' })
      await switchTo(primary)
      expect((await deliverySnapshot()).deliveries.find(({ id }) => id === delivery.id)?.status).toBe('completed')
    } finally {
      if (junction) await rm(junction, { force: true })
      await files.cleanup()
      await rm(foreign, { recursive: true, force: true })
    }
  })

  test('erreicht Inbox, Frage, Dialog und Composer mit der Tastatur', async () => {
    const files = inboxFixture()
    try {
      await files.profile(qaAgent)
      const thread = await files.thread('Tastaturprobe Inbox')
      const question = await files.message(thread, 'Welche Fassung soll gelten?', {
        from: qaAgent,
        to: [owner],
        kind: 'decision_request',
        question: { reason: 'Eine Entscheidung ist offen', impact: 'Die Probe wartet', options: ['Aktuell', 'Später'] }
      })
      await openProject()
      await host.viewport.set(700, 760)
      const attention = find('button*=Tastaturprobe Inbox', find('.inbox-attention-links'))
      await attention.press('Enter')
      const article = find('[data-inbox-message="' + question + '"]')
      await expect(article).toBeFocused()
      await expect(article.getByRole('button', { name: 'Entscheiden', exact: true })).toBeDisabled()
      const option = article.getByRole('radio', { name: 'Aktuell' })
      await option.press('Space')
      await expect(article.getByRole('button', { name: 'Entscheiden', exact: true })).toBeEnabled()

      const more = article.getByRole('button', { name: 'Weitere Optionen zur Antwort', exact: true })
      await more.press('Enter')
      const dismiss = article.getByRole('button', { name: 'Erledigen …', exact: true })
      await expect(dismiss).toBeVisible()
      await dismiss.press('Enter')
      const dialog = page().getByRole('dialog', { name: 'Erledigen ohne Antwort' })
      await expect(dialog.getByRole('textbox')).toBeFocused()
      await dialog.press('Escape')
      await expect(dialog).not.toBeAttached()
      await expect(dismiss).not.toBeVisible()
      await expect(more).toBeFocused()

      const composer = find('.composer').getByRole('textbox', { name: 'Nachricht', exact: true })
      await composer.fill('Tastaturentwurf')
      await expect(composer).toBeFocused()
      const back = find('.conversation button[aria-label="Zurück zur Liste"]')
      await back.press('Enter')
      const picked = find('.chat-item*=Tastaturprobe Inbox')
      await expect(picked).toBeFocused()
      await expect(picked).toHaveAttribute('aria-current', 'true')
      await picked.press('Enter')
      await expect(composer).toHaveValue('Tastaturentwurf')
    } finally {
      await files.cleanup()
    }
  })
})
