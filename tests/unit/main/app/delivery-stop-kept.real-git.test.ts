/**
 * Der gemerkte Notstopp (agent-inbox/67): Er gilt auch in einem Ordner, der gerade erst öffnet oder dessen Stamm während
 * eines Commits nicht feststeht, im selben Lauf und nach einem Neustart, bis der Nutzer dort fortsetzt. Mit echtem Git,
 * echtem Koordinator, echtem Journal und den echten App-Daten; nur Nachricht und Anbieter sind nachgebaut.
 */
import { readdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import { createAppData } from '@src/main/adapters/app-data'
import { inboxHost } from '@src/main/adapters/app-data/inbox-host'
import { jsonInbox } from '@src/main/adapters/app-data/inbox-profile'
import { nodeGitFiles as gitFiles } from '@src/main/adapters/node-files/git-files'
import { environmentFiles as files } from '@src/main/adapters/node-files/text-files'
import { createInboxCoordinator, createInboxDelivery, createInboxThreadWriter } from '@src/main/agent-inbox'
import { standaloneGitInbox } from '@src/main/ipc/plugins/git-inbox'
import type { InboxProfile } from '@src/main/ports/inbox-profile'
import { defaultDeliverySettings } from '@src/shared/agent-inbox/delivery'
import type { InboxMessage, InboxSnapshot } from '@src/shared/agent-inbox/model'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { message, snapshot, uid } from '@tests/fakes/inbox-snapshot'
import { realGitRepo } from '../git/real-git'

const who = ['-c', 'user.name=Test', '-c', 'user.email=test@example.org']
const ok = { ok: true }
const unavailable = { reason: 'unavailable' }
const later = { timeout: 15_000, interval: 20 }
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

describe('Der Notstopp bleibt gemerkt, bis der Nutzer fortsetzt', { timeout: 60_000 }, () => {
  let base: string
  let cli: Awaited<ReturnType<typeof realGitRepo>>['cli']
  let app: ReturnType<typeof start>
  /** Lässt das Schreiben in die App-Daten scheitern. */
  let full = false
  /** Hält auf, was der Koordinator zum Ort eines Ordners sagt. */
  let placeable = true
  const messages = new Map<AbsolutePath, InboxMessage[]>()
  let sent = 0

  const file = (...names: string[]) => absolutePath(join(base, 'userdata', ...names))

  async function repo() {
    const made = await realGitRepo()
    await made.git(...who, 'commit', '--allow-empty', '-m', 'Anfang')
    return { ...made, root: absolutePath(made.repo), lock: join(made.repo, '.git', 'index.lock') }
  }

  /** Zustellung und Koordinator wie nach einem Start der App, über denselben Dateien. */
  function start() {
    const turns: AbsolutePath[] = []
    const watched = new Map<AbsolutePath, (next: InboxSnapshot) => void>()
    let revision = 1
    const shown = (root: AbsolutePath) => ({ ...snapshot(messages.get(root) ?? []), revision: ++revision })
    const coordinator = createInboxCoordinator({
      host: inboxHost(file),
      desktop: true,
      gitFiles,
      ...standaloneGitInbox(cli),
      writer: createInboxThreadWriter(files),
      files
    })
    const data: InboxProfile = jsonInbox(createAppData((name) => file(name)))
    const delivery = createInboxDelivery({
      openJournal: coordinator.openDelivery,
      stops: { stopped: data.stopped, setStopped: (...given) => !full && data.setStopped(...given) },
      place: async (context) => (placeable ? coordinator.place(context) : { reason: 'unavailable' }),
      watchInbox(root, notify) {
        watched.set(root, notify)
        return { read: async () => shown(root), dispose: () => void watched.delete(root) }
      },
      provider: {
        authStatus: async () => 'signed-in',
        turns: {
          async *startTurn({ cwd }) {
            turns.push(cwd)
            yield { kind: 'result', decision: { kind: 'no_reply' } }
          }
        }
      },
      sourceMatches: async () => true,
      now: Date.now,
      uuid: () => crypto.randomUUID(),
      log: { error: vi.fn() }
    })
    return {
      turns,
      delivery,
      /** Ein Fenster öffnet diesen Ordner, wie `watchInbox` der Inbox. */
      open: (context: AbsolutePath) =>
        delivery.follow(coordinator, context, ({ root }) => delivery.subscribe(root, () => undefined)),
      post(root: AbsolutePath) {
        const number = ++sent
        messages.set(root, [...(messages.get(root) ?? []), message(number, { threadId: uid(900 + number) })])
        watched.get(root)?.(shown(root))
      },
      async end() {
        await delivery.shutdown()
        await coordinator.dispose()
      }
    }
  }

  beforeEach(async () => {
    const first = await realGitRepo()
    base = join(first.repo, '..')
    cli = first.cli
    full = false
    placeable = true
    messages.clear()
    sent = 0
    app = start()
    onTestFinished(() => app.end())
  })

  async function restart() {
    await app.end()
    app = start()
  }
  const opened = (root: AbsolutePath) =>
    vi.waitFor(async () => expect((await app.delivery.read(root)).journalAvailable).toBe(true), later)
  const paused = async (root: AbsolutePath) => (await app.delivery.read(root)).settings.paused

  /** Hier beginnt nichts, auch nicht mit einer neuen Nachricht. */
  async function rests(root: AbsolutePath) {
    await opened(root)
    const before = app.turns.length
    app.post(root)
    await pause(120)
    expect(app.turns.slice(before)).not.toContain(root)
    expect(await paused(root)).toBe(true)
  }
  async function works(root: AbsolutePath) {
    await opened(root)
    const before = app.turns.length
    app.post(root)
    await vi.waitFor(() => expect(app.turns.slice(before)).toContain(root), later)
  }
  /** Der Nutzer setzt diesen Ordner fort; auch nach dem nächsten Start hält ihn kein alter Notstopp an. */
  async function resumes(root: AbsolutePath) {
    expect(await app.delivery.configure(root, defaultDeliverySettings)).toEqual(ok)
    await works(root)
    await restart()
    app.open(root)
    await works(root)
    expect(await paused(root)).toBe(false)
  }

  describe.each([{ restarts: false }, { restarts: true }])('Neustart: $restarts', ({ restarts }) => {
    it.each([
      { moment: 'im Augenblick des Öffnens', wait: 0, locked: false },
      { moment: 'wenige Millisekunden danach', wait: 4, locked: false },
      { moment: 'nach dem Öffnen', wait: undefined, locked: false },
      { moment: 'während einer Sperre von Git', wait: 60, locked: true }
    ])('gilt $moment', async ({ wait, locked }) => {
      const { root, lock } = await repo()
      const other = await repo()
      app.open(other.root)
      await opened(other.root)
      if (locked) await writeFile(lock, '')
      app.open(root)
      if (wait === undefined) await opened(root)
      else if (wait) await pause(wait)
      expect(await app.delivery.emergency()).toEqual(ok)
      if (restarts) {
        await restart()
        app.open(root)
        app.open(other.root)
      }
      await rm(lock, { force: true })
      await rests(root)
      await rests(other.root)
      await app.delivery.configure(other.root, defaultDeliverySettings)
      await works(other.root)
      // Fortsetzen gilt nur in dem Ordner, in dem es der Nutzer tut.
      await rests(root)
      await resumes(root)
    })
  })

  it('gilt im Hauptordner, auch wenn nur das Fenster eines Worktrees wartete und nach dem Neustart zubleibt', async () => {
    const main = await repo()
    const worktree = absolutePath(main.repo + '-zweig')
    await main.git('worktree', 'add', worktree)
    const window = app.open(main.root)
    await opened(main.root)
    window.dispose()
    await restart()
    await writeFile(main.lock, '')
    app.open(worktree)
    expect(await app.delivery.emergency()).toEqual(ok)
    await rm(main.lock)
    await restart()
    app.open(main.root)
    await rests(main.root)
    await resumes(main.root)
  })

  it('gilt auch, wenn ein anderer Weg den Ordner abonniert, während das wartende Abo noch nicht nachgefragt hat', async () => {
    const { root, lock } = await repo()
    const other = await repo()
    app.open(other.root)
    await opened(other.root)
    await writeFile(lock, '')
    app.open(root)
    // Bis dahin sind die Abstände der Nachfragen gewachsen: Die nächste kommt erst nach den Prüfungen unten.
    await pause(1_800)
    // Aus dem anderen Projekt oder dem Tray.
    expect(await app.delivery.emergency()).toEqual(ok)
    await rm(lock)
    app.delivery.subscribe(root, () => undefined)
    await rests(root)
    await app.delivery.configure(root, defaultDeliverySettings)
    await works(root)
    // Das wartende Abo kommt nach und hält den fortgesetzten Ordner nicht noch einmal an.
    await pause(4_000)
    await works(root)
    expect(await paused(root)).toBe(false)
  })

  it('hält einen Ordner, den beim Notstopp niemand geöffnet hatte, nicht an', async () => {
    const [stopped, untouched] = [await repo(), await repo()]
    app.open(stopped.root)
    expect(await app.delivery.emergency()).toEqual(ok)
    app.open(untouched.root)
    await works(untouched.root)
    await restart()
    app.open(untouched.root)
    await works(untouched.root)
    expect(await paused(untouched.root)).toBe(false)
  })

  it.each([{ known: false }, { known: true }])(
    'meldet sich nicht als erfolgt, wenn er sich für einen öffnenden Ordner nicht speichern lässt (anderer offen: $known)',
    async ({ known }) => {
      const [here, opening] = [await repo(), await repo()]
      if (known) {
        app.open(here.root)
        await opened(here.root)
      }
      await writeFile(opening.lock, '')
      app.open(opening.root)
      full = true
      expect(await app.delivery.emergency()).toEqual(unavailable)
      // In diesem Lauf gilt er trotzdem, und wer sein Journal hat, ist angehalten.
      if (known) await rests(here.root)
      await rm(opening.lock)
      await rests(opening.root)
    }
  )

  it('meldet sich als erfolgt, wenn die App-Daten voll sind, aber jedes Journal die Pause trägt', async () => {
    const { root } = await repo()
    app.open(root)
    await opened(root)
    full = true
    expect(await app.delivery.emergency()).toEqual(ok)
    full = false
    await restart()
    app.open(root)
    await rests(root)
  })

  it('meldet sich nicht als erfolgt, solange der Ort eines wartenden Ordners nicht feststeht, und gilt dort danach', async () => {
    const { root, lock } = await repo()
    await writeFile(lock, '')
    placeable = false
    app.open(root)
    expect(await app.delivery.emergency()).toEqual(unavailable)
    placeable = true
    await rm(lock)
    await rests(root)
    await resumes(root)
  })

  it('setzt nicht fort, solange sich der alte Notstopp nicht zurücknehmen lässt; er käme sonst wieder', async () => {
    const { root, lock } = await repo()
    await writeFile(lock, '')
    app.open(root)
    expect(await app.delivery.emergency()).toEqual(ok)
    full = true
    await rm(lock)
    await rests(root)
    expect(await app.delivery.configure(root, defaultDeliverySettings)).toEqual(unavailable)
    await rests(root)
    full = false
    await resumes(root)
  })

  it('hält einen Ordner an, dessen Eintrag unlesbar ist, und keinen anderen', async () => {
    const [damaged, healthy] = [await repo(), await repo()]
    await writeFile(damaged.lock, '')
    app.open(damaged.root)
    expect(await app.delivery.emergency()).toEqual(ok)
    await app.end()
    const [entry, ...more] = (await readdir(file())).filter((name) => name.startsWith('inbox-stop-'))
    expect(more).toEqual([])
    await writeFile(file(entry!), '{"stopp')
    await rm(damaged.lock)
    app = start()
    app.open(healthy.root)
    await works(healthy.root)
    app.open(damaged.root)
    await rests(damaged.root)
    await resumes(damaged.root)
  })

  /** Eine zufällige Folge; sie merkt sich je Ordner, ob der letzte Klick dort ein Notstopp war. */
  it.each([1, 2, 3, 4, 5, 6, 7, 8])('hält das in zufälliger Folge ein (Startwert %i)', async (seed) => {
    let state = seed
    const random = (below: number) => (state = (state * 48_271) % 2_147_483_647) % below
    const repos = [await repo(), await repo()]
    const isStopped = new Set<AbsolutePath>()
    const isOpen = new Set<AbsolutePath>()
    const open = (root: AbsolutePath) => {
      if (isOpen.has(root)) return
      isOpen.add(root)
      app.open(root)
    }
    const steps = [
      () => open(repos[random(2)]!.root),
      () => writeFile(repos[random(2)]!.lock, ''),
      () => rm(repos[random(2)]!.lock, { force: true }),
      async () => {
        const known = [...isOpen]
        expect(await app.delivery.emergency()).toEqual(ok)
        for (const root of known) isStopped.add(root)
      },
      async () => {
        const { root } = repos[random(2)]!
        const result = await app.delivery.configure(root, defaultDeliverySettings)
        if ('ok' in result) isStopped.delete(root)
      },
      async () => {
        await restart()
        isOpen.clear()
      },
      () => pause(random(80))
    ]
    for (let step = 0; step < 25; step++) await steps[random(steps.length)]!()
    for (const { root, lock } of repos) {
      await rm(lock, { force: true })
      open(root)
      if (isStopped.has(root)) await rests(root)
      else {
        await works(root)
        expect(await paused(root)).toBe(false)
      }
    }
  })
})
