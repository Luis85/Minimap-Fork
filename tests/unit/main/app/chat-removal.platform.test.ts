/**
 * Endgültig gelöscht heißt überall gelöscht (remote-control/382): Ein Profil mit einem Eintrag je Bestand geht durch den
 * echten Zusammenbau der App, dann löscht der Nutzer einen Chat. Danach steht seine Kennung nur noch in Dateien, für die
 * `ports/app-data-stores.ts` das ausdrücklich so festlegt. Ein neuer Bestand ohne Aufräumen macht diesen Test rot.
 */
import { readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createAppData } from '@src/main/adapters/app-data'
import { chatHistory } from '@src/main/adapters/app-data/chat-history'
import { costBookFile } from '@src/main/adapters/app-data/cost-book-file'
import { chatName } from '@src/main/adapters/app-data/chat-text'
import { jsonProfile } from '@src/main/adapters/app-data/profile'
import { readOldChats } from '@src/main/adapters/app-data/old-history'
import type { AppParts } from '@src/main/app/app-parts'
import { compose } from '@src/main/app/compose'
import { APP_FILES, type AppData } from '@src/main/ports/app-data'
import type { PlatformId } from '@src/main/ports/host-platform'
import type { NativeHistory } from '@src/main/ports/native-history'
import type { SessionId } from '@src/shared/brands'
import { identityOf } from '@src/shared/remote/rows'
import { chatFilesIn } from '../adapters/app-data/chat-files.testutil'
import { fakeShell, parts, run, settle, useComposeFolder } from './compose-fakes'
import { settingsLayerOn, workContextsAt } from './profile-inventory-later.testutil'
import { A, bytesIn, layOut, paths, valueOf } from './profile-migration.testutil'

useComposeFolder()
const GONE = '00000000-0000-4000-8000-000000000011' as SessionId
const KEPT = '00000000-0000-4000-8000-000000000012' as SessionId
const data = () => createAppData((name) => join(run.folder, name))
const row = (id: SessionId) => identityOf({ kind: 'native', id })

/** Was es erst nach dem Beispielprofil gibt, mit einem Eintrag für jeden der beiden Chats. */
function fill(): void {
  const profile = jsonProfile(data(), { error: vi.fn() }, paths)
  const written = [GONE, KEPT].flatMap((id) => [
    profile.heldMessages.save(id, [{ request: 'r', id: 'm', text: `Wartet ${id}` }]),
    profile.chatWakes.save(id, { daily: { time: '08:00', text: 'Los', since: 1, woken: [] } } as never),
    profile.chatLinks.save(id, [{ kind: 'ticket', id: 't', title: 'Ticket' }]),
    profile.sessionFavorites.mark(row(id), true),
    profile.chatReads.mark(id, 1),
    profile.studio.remember(id, { key: 'k', environment: A, root: A }),
    profile.boardSessions.link(A, [{ kind: 'ticket', id: 't', title: 'Ticket', session: id }] as never)
  ])
  expect(written).not.toContain(false)
  expect(profile.chatGroups.save({ groups: [{ id: 'g', name: 'Gruppe' }] })).toBe(true)
  expect(profile.chatGroups.save({ put: { sessions: [row(GONE), row(KEPT)], group: 'g' } })).toBe(true)
  expect(profile.chatOrder.save([row(GONE), row(KEPT)])).toBe(true)
  // Die vier Dateien, die vorher dafür da waren, liegen noch daneben.
  const rows = (value: unknown) => ({ [row(GONE)]: value, [row(KEPT)]: value })
  data().update(APP_FILES.sessionFavorites, () => rows(true))
  data().update(APP_FILES.chatReads, () => ({ since: 1, [GONE]: 1, [KEPT]: 1 }))
  data().update(APP_FILES.chatGroups, () => ({ groups: { g: 'Gruppe' }, sessions: rows('g') }))
  data().update(APP_FILES.chatOrder, () => ({ order: [row(GONE), row(KEPT)] }))
}

/** Die App auf dem Profil. `disk` legt sich zwischen sie und die Dateien. */
async function started(disk: (own: AppData) => AppData = (own) => own) {
  let history: NativeHistory | undefined
  const app = compose(
    {
      ...parts(process.platform as PlatformId),
      profile(file, log, system) {
        const own = disk(createAppData(file, log))
        return { ...jsonProfile(own, log, system), history: (history = chatHistory(own, chatFilesIn(run.folder))) }
      },
      workContexts: (file) => workContextsAt(file('work-contexts.sqlite')),
      settingsLayer: settingsLayerOn(createAppData)
    } satisfies AppParts,
    fakeShell().shell
  )
  const chats = valueOf(history!.load())
  for (let turn = 0; turn < 20; turn++) await settle()
  return {
    ids: chats.map(({ conversation }) => conversation.snapshot.sessionId),
    remove(id: SessionId): void {
      const { snapshot } = chats.find(({ conversation }) => conversation.snapshot.sessionId === id)!.conversation
      expect(history!.remove([id], { [id]: snapshot })).toEqual({ value: true })
    },
    archive(id: SessionId): void {
      const entry = chats.find(({ conversation }) => conversation.snapshot.sessionId === id)!
      expect(history!.save({ ...entry, archived: true })).toEqual({ value: true })
    },
    /** `isDone`: worauf das Ende wartet, auf einem langsamen Rechner auch länger. */
    async stop(isDone: () => boolean = () => true): Promise<void> {
      for (let turn = 0; turn < 40 || (turn < 1_000 && !isDone()); turn++) await settle()
      app.dispose()
      await settle()
    }
  }
}

/** Die Dateien, in denen dieser Chat noch vorkommt. */
const filesWith = (id: string): string[] => {
  const name = chatName(id)
  return Object.entries(bytesIn(run.folder))
    .filter(([file, text]) => text.includes(id) || file.includes(name))
    .map(([file]) => file)
    .toSorted()
}
const leaving = (): unknown[] =>
  (JSON.parse(readFileSync(join(run.folder, 'native-chats/stand.json'), 'utf8')) as { leaving: unknown[] }).leaving
/** Das Löschen ist zu Ende. */
const isGone = (): boolean => leaving().length === 0
/** Die Kennungen der Zeilen im Register, über alle Umgebungen. */
function readRegister() {
  const { byEnvironment } = JSON.parse(bytesIn(run.folder)['session-register.json']!) as {
    byEnvironment: Record<string, { id: string }[]>
  }
  return { rows: Object.values(byEnvironment).flatMap((all) => all.map(({ id }) => id)) }
}
/** Diese nennen ihn weiter. */
const STAYS = [
  // Mit ihrem Grund in der Tabelle (`stays`).
  costBookFile(A, paths),
  'right-sidebar.json',
  'studio-handoffs.json',
  'studio.json',
  'workspace-library.json',
  // Woher andere Sessions kommen: der abgelegte Bestand des Registers und die Chats, die aus diesem entstanden.
  'session-register.json',
  `native-chats/${chatName(KEPT)}.json`,
  `native-chats/${chatName('00000000-0000-4000-8000-000000000014')}.json`,
  'native-sessions-tail.json',
  'native-sessions.json',
  // Dass er gelöscht ist.
  'native-chats/stand.json',
  // Offene Fragen gehen mit der Meldung aus dem Register der Chats (`interactions/deleted-chat.test.ts`).
  'interactions.json'
]

/** Bestände mit einem Eintrag je Chat, die ein Archivieren nicht anfasst. */
const HOLDS = [
  ...['chat-wakes.json', 'held-messages.json', 'native-automations.json', 'chat-links.json', 'chat-list.json'],
  ...['studio-tool.json', 'board-sessions.json']
]

describe('Ein gelöschter Chat', () => {
  beforeEach(() => {
    layOut('main-efcb', run.folder)
    fill()
  })

  it('steht danach nur noch, wo die Tabelle es sagt', async () => {
    const before = filesWith(GONE)
    const app = await started()
    app.remove(GONE)
    await app.stop(isGone)
    expect(before.length).toBeGreaterThan(15)
    expect(filesWith(GONE)).toEqual(STAYS.toSorted())
    expect(filesWith(KEPT).length).toBeGreaterThan(12)
    // Von ihm selbst ist nirgends mehr etwas zu lesen.
    const { rows } = readRegister()
    expect(rows).not.toContain(GONE)
    expect(rows).toContain(KEPT)
    expect(JSON.stringify(valueOf(readOldChats(data())).map(({ entry }) => entry.conversation))).not.toContain(GONE)
  })

  it('liegt in Beständen einer Form: die Fassung, dazu nur Kennungen oder benannte Angaben', () => {
    const contentOf = ({ version, ...content }: Record<string, unknown>) => ({ version, content })
    const read = (file: string) => contentOf(JSON.parse(readFileSync(join(run.folder, file), 'utf8')))
    for (const file of ['held-messages.json', 'chat-wakes.json', 'chat-links.json', 'board-sessions.json']) {
      const { version, content } = read(file)
      expect(version, file).toEqual(expect.any(Number))
      // Nichts neben den Kennungen: Eine Angabe zur Datei gälte sonst als Eintrag eines Chats.
      expect(Object.keys(content).toSorted(), file).toEqual(
        file === 'board-sessions.json' ? [A] : [GONE, KEPT].toSorted()
      )
    }
    const { version, content } = read('chat-list.json')
    expect(version).toEqual(expect.any(Number))
    expect(Object.keys(content).toSorted()).toEqual(['format', 'groups', 'order', 'sessions', 'since'])
  })

  it('behält beim Archivieren jeden Eintrag', async () => {
    await (await started()).stop()
    const before = filesWith(GONE)
    const held = () => Object.fromEntries(HOLDS.map((file) => [file, bytesIn(run.folder)[file]]))
    const entries = held()
    const app = await started()
    app.archive(GONE)
    await app.stop()
    // Zu seinem Verlauf darf ein neuer Teil dazukommen.
    expect(filesWith(GONE)).toEqual(expect.arrayContaining(before))
    expect(held()).toEqual(entries)
    const again = await started()
    expect(again.ids).toContain(GONE)
    await again.stop()
  })

  it.each([
    'chat-wakes.json',
    'held-messages.json',
    'native-automations.json',
    'chat-links.json',
    'chat-list.json',
    'session-favorites.json',
    'chat-reads.json',
    'studio-tool.json',
    'board-sessions.json',
    'chat-groups.json',
    'chat-order.json',
    'native-owner-options.json',
    'native-allowed-by.json',
    'session-register.json'
  ])('lässt sich %s nicht schreiben, geht alles andere, und der nächste Start holt es nach', async (file) => {
    const failed = { ok: false, reason: 'io' } as const
    const app = await started((own) => ({
      ...own,
      setKey: (name, key, value) => (name === file ? failed : own.setKey(name, key, value)),
      update: (name, change, how) => (name === file ? failed : own.update(name, change, how))
    }))
    app.remove(GONE)
    await app.stop()
    const left = [...new Set([...STAYS, ...(filesWith(GONE).includes(file) ? [file] : [])])]
    expect(filesWith(GONE)).toEqual(left.toSorted())
    expect(leaving()).toEqual([GONE])
    await (await started()).stop(isGone)
    expect(filesWith(GONE)).toEqual(STAYS.toSorted())
    expect(leaving()).toEqual([])
  })

  it('endet Minimap nach irgendeinem Schreiben, führt der nächste Start das Löschen zu Ende', async () => {
    let writes = Infinity
    for (let stop = 1; stop <= writes; stop++) {
      rmSync(run.folder, { recursive: true, force: true })
      layOut('main-efcb', run.folder)
      fill()
      // Der Umzug und was der erste Start sonst schreibt, liegt davor.
      await (await started()).stop()
      let done = 0
      let isRemoving = false
      const failed = { ok: false, reason: 'io' } as const
      const dying = <T>(write: () => T): T | typeof failed => {
        if (isRemoving && ++done > stop) return failed
        return write()
      }
      const app = await started((own) => ({
        ...own,
        setKey: (...one) => dying(() => own.setKey(...one)),
        update: (...one) => dying(() => own.update(...one))
      }))
      isRemoving = true
      app.remove(GONE)
      await app.stop()
      writes = Math.min(writes, done > stop ? Infinity : stop)
      const next = await started()
      expect(next.ids, `nach ${stop}`).not.toContain(GONE)
      await next.stop(isGone)
      expect(filesWith(GONE), `nach ${stop}`).toEqual(STAYS.toSorted())
    }
    expect(writes).toBeGreaterThan(10)
  }, 60_000)
})
