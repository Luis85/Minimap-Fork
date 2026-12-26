/**
 * Ein Weckruf des Agenten bemerkt ein Projektprofil mit seiner Kennung vielleicht vor dem Scan der Inbox. Verschwindet
 * es wieder, bevor ein Scan es sah, ist dessen Stand vorher und nachher gleich; der Agent erfährt es trotzdem (AG1).
 * Der echte Leser der Inbox, die echte Zustellung und der Port `AgentChats` über Dateien im Speicher.
 */
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import { createInboxDelivery, createInboxReadModel, type InboxCoordinator } from '@src/main/agent-inbox'
import { inboxAgentChats } from '@src/main/ipc/plugins/inbox/agent-chats'
import { SHIPPED_AGENT_ID } from '@src/shared/agent-profiles/shipped-agent'
import { absolutePath, entryPath, type AbsolutePath } from '@src/shared/brands'
import { fakeFileWatcher } from '@tests/fakes/file-watcher'
import { memoryFiles } from '@tests/fakes/memory-files'

const ROOT = absolutePath('/projects/demo')
const PROFILE = entryPath('.minimap', 'agents', `${SHIPPED_AGENT_ID}.md`)
const LATER = 5_000

describe('Ein kurz vorhandenes Projektprofil', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => void vi.useRealTimers())

  function setup() {
    const files = memoryFiles({ 'README.md': '# Demo' }, [], ['.minimap/agents', '.minimap/chats'])
    /** So lange braucht die Antwort des Agenten auf seine Frage nach dem Profil; sie gilt dem Stand bei der Frage. */
    let slow = () => 0
    const late = async <T>(entry: string, found: T): Promise<T> => {
      const ms = entry === PROFILE ? slow() : 0
      if (ms) await new Promise((resolve) => setTimeout(resolve, ms))
      return found
    }
    const asking: typeof files = {
      ...files,
      kind: async (root, entry, ...options) => {
        const found = await files.kind(root, entry, ...options)
        return typeof found === 'string' ? found : late(entry, found)
      },
      readText: async (root, entry, ...options) => late(entry, await files.readText(root, entry, ...options))
    }
    const watcher = fakeFileWatcher()
    const log = { error: vi.fn() }
    const inbox = createInboxReadModel({ files, watcher, branchOf: async () => null, log })
    const delivery = createInboxDelivery({
      openJournal: async () => ({ reason: 'unavailable' }),
      watchInbox: (root, listener) => inbox.subscribe(root, listener),
      provider: { authStatus: async () => 'signed-in' },
      now: Date.now,
      uuid: () => crypto.randomUUID(),
      log
    })
    const coordinator = { owned: async (value: AbsolutePath) => ({ value }) } as unknown as InboxCoordinator
    const chats = inboxAgentChats({ coordinator, files: asking, delivery })
    const changed = vi.fn()
    chats.follow({ changed, emergency: () => undefined })
    const window = delivery.subscribe(ROOT, () => undefined)
    const end = async () => {
      window.dispose()
      await delivery.shutdown()
      inbox.dispose()
    }
    onTestFinished(end)
    return {
      end,
      ...{ changed, log },
      /** Was der Agent beim Nachsehen erfährt: Gehört die Adresse ihm? */
      isOwn: async () => (await chats.rootOf(ROOT, SHIPPED_AGENT_ID)) === ROOT,
      slowly: (next: () => number) => void (slow = next),
      appears: async () => void (await files.writeText(ROOT, PROFILE, 'kein Profil', 'any')),
      vanishes: async () => void (await files.remove(ROOT, PROFILE)),
      exists: async () => (await files.kind(ROOT, PROFILE)) === 'file',
      /** Der Wächter meldet die Datei; der Scan folgt nach seiner Ruhezeit. */
      reported: () => watcher.at(ROOT)!.touch(PROFILE)
    }
  }

  it('meldet sein Verschwinden, auch wenn nur ein Weckruf es sah und kein Scan', async () => {
    const bench = setup()
    await vi.advanceTimersByTimeAsync(LATER)
    expect(await bench.isOwn()).toBe(true)
    await bench.appears()
    // Die Antwort auf die Frage des Weckrufs kommt erst, wenn das Profil schon wieder weg ist: Kein Scan kann es sehen.
    bench.slowly(() => 100)
    const asked = bench.isOwn()
    await vi.advanceTimersByTimeAsync(0)
    await bench.vanishes()
    bench.reported()
    bench.changed.mockClear()
    await vi.advanceTimersByTimeAsync(100)
    expect(await asked).toBe(false)
    await vi.advanceTimersByTimeAsync(LATER)
    expect(bench.changed).toHaveBeenCalledWith(ROOT)
    expect(bench.log.error).not.toHaveBeenCalled()
  })

  it('meldet es ebenso, wenn der Scan danach fertig war, bevor der Weckruf es weitergab', async () => {
    const bench = setup()
    await vi.advanceTimersByTimeAsync(LATER)
    await bench.appears()
    bench.slowly(() => LATER)
    const asked = bench.isOwn()
    await vi.advanceTimersByTimeAsync(0)
    await bench.vanishes()
    bench.reported()
    await vi.advanceTimersByTimeAsync(LATER - 1)
    bench.changed.mockClear()
    await vi.advanceTimersByTimeAsync(1)
    expect(await asked).toBe(false)
    await vi.advanceTimersByTimeAsync(LATER)
    expect(bench.changed).toHaveBeenCalledWith(ROOT)
  })

  it('fragt bei einem bleibenden Profil nicht im Kreis und meldet ohne Neues nichts', async () => {
    const bench = setup()
    await vi.advanceTimersByTimeAsync(LATER)
    await bench.appears()
    expect(await bench.isOwn()).toBe(false)
    bench.reported()
    await vi.advanceTimersByTimeAsync(LATER)
    bench.changed.mockClear()
    for (let look = 0; look < 5; look++) {
      expect(await bench.isOwn()).toBe(false)
      bench.reported()
      await vi.advanceTimersByTimeAsync(LATER)
    }
    expect(bench.changed).not.toHaveBeenCalled()
  })

  it('kennt nach zufälligen Folgen am Ende den Stand der Platte, wenn er nur auf Meldungen nachsieht', async () => {
    let state = 11
    const next = (below: number) => (state = (state * 48_271) % 2_147_483_647) % below
    for (let run = 0; run < 150; run++) {
      const bench = setup()
      let own: boolean | undefined
      const look = () => void bench.isOwn().then((found) => (own = found))
      bench.changed.mockImplementation(look)
      if (next(2)) bench.slowly(() => next(3) * next(400))
      look()
      const steps = [
        async () => {
          await ((await bench.exists()) ? bench.vanishes() : bench.appears())
          bench.reported()
        },
        look,
        () => vi.advanceTimersByTimeAsync(next(400))
      ]
      for (let step = 0; step < 14; step++) await steps[next(steps.length)]!()
      await vi.advanceTimersByTimeAsync(4 * LATER)
      expect(own, `Lauf ${run}`).toBe(!(await bench.exists()))
      await bench.end()
    }
  })
})
