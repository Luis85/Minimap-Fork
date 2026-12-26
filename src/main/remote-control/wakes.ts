/**
 * Weckt Chats (remote-control/124): Ändert sich die Datei, die ein Mensch für den Chat gewählt hat, geht dessen fester
 * Text als Auftrag ab, sobald der Chat frei ist. Gilt, solange die Freigabe läuft; was sich dazwischen änderte, fällt beim
 * nächsten Beginn auf, weil der gemeldete Inhalt gespeichert ist.
 *
 * Eigene Änderungen wecken nicht: Minimap erkennt sie daran, dass im Chat gerade ein Werkzeug diese Datei schreibt oder ein
 * Befehl sie nennt. Was es so nicht erkennt, begrenzt `MOST`.
 */
import { createHash, randomUUID } from 'node:crypto'
import { basename, dirname, join, resolve } from 'node:path'
import { childEntry, ROOT_ENTRY, type AbsolutePath } from '../../shared/brands'
import type { RemoteAction, RemoteReceipt, RemoteView } from '../../shared/remote'
import type { NativeEvent } from '../../shared/sessions/native-session'
import type { ChatWake, ChatWakes } from '../ports/chat-wakes'
import type { Disposable } from '../ports/disposable'
import type { FileWatch } from '../ports/file-watcher'
import type { NativeItem, RemoteSources } from './sources'
import type { StartWaiting } from './waiting-messages'

/** So viele Weckungen ohne Nachricht eines Menschen, dann hält das Wecken an. */
const MOST = 5
/** So lange muss die Datei ruhen: Mehrere Änderungen kurz nacheinander ergeben eine Nachricht. */
export const QUIET_MS = 2_000
/** So lange nach dem Ende eines Werkzeugs gilt eine Änderung noch als seine: Der Wächter meldet sie etwas später. */
const TAIL_MS = 1_000

type ToolEvent = Extract<NativeEvent, { kind: 'tool' }>['tool']
type Order = Extract<RemoteAction, { decision: 'wake' }>

interface WakeParts {
  store: ChatWakes
  sources: Pick<RemoteSources, 'files' | 'watcher' | 'log'>
  /** Die nativen Chats der offenen Projekte unter ihrer Kennung. */
  find(session: string): NativeItem | undefined
  /** Übergibt den Text wie eine wartende Nachricht (64). */
  starter(item: NativeItem, prompt: string): StartWaiting
  /** Es warten noch Nachrichten eines Menschen; sie gehen vor. */
  waits(item: NativeItem): boolean
  /** Ob die Freigabe noch läuft. */
  current(): boolean
}

interface Followed extends Disposable {
  item: NativeItem
  file: string
  look(): void
}

/** Der Pfad ab dem Projekt; ein vollständiger darf auch genannt sein. */
function withinProject(root: AbsolutePath, file: string): string[] | undefined {
  const inside = file.startsWith(root + '/') ? file.slice(root.length + 1) : file
  const parts = inside.split('/').filter((part) => part && part !== '.')
  return !parts.length || inside.startsWith('/') || parts.includes('..') ? undefined : parts
}

/** So viele Aufträge am Ende des Verlaufs waren Weckungen. */
function wokenInRow({ entry }: NativeItem, { ids }: ChatWake): number {
  const { history } = entry.conversation
  return history.length - 1 - history.findLastIndex(({ commandId }) => !ids.includes(commandId))
}

/** Warum gerade nichts ginge: zu oft geweckt, oder der letzte Lauf endete nicht mit einer Antwort. */
function haltOf(item: NativeItem, wake: ChatWake): 'limit' | 'run' | undefined {
  if (wokenInRow(item, wake) >= MOST) return 'limit'
  const { phase, lastRun } = item.snapshot
  return phase !== 'active' && lastRun && lastRun.result.kind !== 'completed' ? 'run' : undefined
}

export function chatWakes({ store, sources, find, starter, waits, current }: WakeParts) {
  const followed = new Map<string, Followed>()
  const listeners = new Set<() => void>()
  const changed = (): void => listeners.forEach((listener) => listener())

  async function contentOf(item: NativeItem, file: string): Promise<string | undefined> {
    const parts = withinProject(item.entry.environment, file)
    const entry = parts && childEntry(ROOT_ENTRY, ...parts)
    const read = entry && (await sources.files.readText(item.entry.environment, entry))
    if (!read || 'reason' in read) return undefined
    return createHash('sha256').update(read.text).digest('hex')
  }

  function follow(session: string, item: NativeItem, { file }: ChatWake): Followed {
    const path = join(item.entry.environment, ...(withinProject(item.entry.environment, file) ?? []))
    const name = basename(path)
    /** Die laufenden und eben beendeten Werkzeuge des Chats, die an die Datei gehen. */
    const own = new Map<string, ReturnType<typeof setTimeout> | undefined>()
    let timer: ReturnType<typeof setTimeout> | undefined
    let disposed = false
    let sending = false

    const touches = ({ action, target, cwd }: ToolEvent): boolean =>
      target !== undefined &&
      ((action === 'command' && target.includes(name)) ||
        (action === 'file' && resolve(cwd ?? item.entry.cwd, target) === path))
    function noteTool(tool: ToolEvent): void {
      const { actionId } = tool
      if (!own.has(actionId) && !touches(tool)) return
      clearTimeout(own.get(actionId))
      own.set(actionId, tool.status === 'running' ? undefined : setTimeout(() => own.delete(actionId), TAIL_MS))
    }
    function look(): void {
      if (disposed) return
      clearTimeout(timer)
      timer = setTimeout(() => void run(check), QUIET_MS)
    }
    async function run(work: () => Promise<void>): Promise<void> {
      await work().catch((error: unknown) => sources.log.error('remote-control.wake', error))
    }
    /** Diesen Inhalt schrieb der Chat selbst: Er gilt als gemeldet. */
    async function keepOwn(): Promise<void> {
      const content = await contentOf(item, file)
      const wake = store.of(session)
      if (!disposed && wake && content !== undefined && content !== wake.seen)
        store.save(session, { ...wake, seen: content })
    }
    async function check(): Promise<void> {
      if (sending || !current()) return
      const content = await contentOf(item, file)
      const wake = store.of(session)
      if (disposed || !wake || content === undefined || content === wake.seen) return
      // Nach dem Lauf, nach einer Nachricht oder nach dem nächsten Schreiben sieht `look` wieder nach.
      if (item.snapshot.phase === 'active' || waits(item) || haltOf(item, wake)) return changed()
      sending = true
      await wakeUp(wake, content).finally(() => (sending = false))
      changed()
    }
    async function wakeUp(wake: ChatWake, content: string): Promise<void> {
      const id = randomUUID()
      const sent = { ...wake, sent: { id, content }, ids: [...wake.ids, id].slice(-MOST) }
      // Lässt es sich nicht speichern, ginge dieselbe Weckung nach einem Neustart noch einmal ab.
      if (!store.save(session, sent)) return
      const outcome = await starter(item, wake.text)(id, undefined).catch(() => 'unclear' as const)
      const now = store.of(session)
      if (now?.sent?.id !== id) return
      const { sent: _sent, ...rest } = now
      // Ob sie ankam, ist bei `unclear` offen: Dann geht sie wie jede Nachricht nicht von selbst noch einmal ab.
      if (outcome === 'sent' || outcome === 'unclear') store.save(session, { ...rest, seen: content })
      else store.save(session, { ...rest, ids: wake.ids })
      if (outcome === 'early') look()
    }

    const listening = item.subscribe(
      (event) => {
        if (event.kind === 'tool') noteTool(event.tool)
        else if (item.snapshot.phase !== 'active') look()
      },
      () => look()
    )
    const watch: FileWatch = sources.watcher.watch(
      dirname(path),
      { depth: 0, keep: [{ depth: 0, name }] },
      (event) => {
        if (event.kind === 'error') return
        if (event.kind === 'touched' && own.size) void run(keepOwn)
        else look()
      },
      { environment: item.entry.environment, owner: undefined }
    )
    look()
    return {
      item,
      file,
      look,
      dispose() {
        disposed = true
        clearTimeout(timer)
        own.forEach((tail) => clearTimeout(tail))
        watch.close()
        listening.dispose()
      }
    }
  }

  /** Nach einem Absturz: War die letzte Weckung angekommen, gilt ihr Inhalt als gemeldet. */
  function settle(session: string, item: NativeItem): ChatWake | undefined {
    const wake = store.of(session)
    if (!wake?.sent) return wake
    const { sent, ...rest } = wake
    const arrived = item.entry.conversation.history.some(({ commandId }) => commandId === sent.id)
    store.save(session, arrived ? { ...rest, seen: sent.content } : rest)
    return store.of(session)
  }

  /** Folgt jedem geweckten Chat, dessen Projekt offen ist, und keinem anderen mehr. */
  function sync(): void {
    const live = current() ? store.sessions() : []
    for (const [session, one] of followed)
      if (!live.includes(session) || find(session) !== one.item || store.of(session)?.file !== one.file) {
        one.dispose()
        followed.delete(session)
      }
    for (const session of live) {
      const item = followed.has(session) ? undefined : find(session)
      const wake = item && settle(session, item)
      if (item && wake) followed.set(session, follow(session, item, wake))
    }
  }

  return {
    store,
    sync,
    onChanged(listener: () => void): Disposable {
      listeners.add(listener)
      return { dispose: () => void listeners.delete(listener) }
    },
    async set(item: NativeItem, { on }: Order): Promise<RemoteReceipt> {
      const session = item.snapshot.sessionId
      const file = on && withinProject(item.entry.environment, on.file)?.join('/')
      const seen = file && (await contentOf(item, file))
      if (on && (!file || !seen)) return { reason: 'no-file' }
      if (!current()) return { reason: 'gone' }
      const wake = on && file && seen ? { file, text: on.text, seen, ids: [] } : undefined
      if (!store.save(session, wake)) return { reason: 'failed' }
      sync()
      changed()
      return { value: true }
    },
    viewOf(item: NativeItem): Pick<RemoteView, 'wake'> {
      const wake = store.of(item.snapshot.sessionId)
      if (!wake) return {}
      const halted = haltOf(item, wake)
      return { wake: { file: wake.file, text: wake.text, ...(halted && { halted }) } }
    },
    dispose(): void {
      followed.forEach((one) => one.dispose())
      followed.clear()
    }
  }
}
export type Wakes = ReturnType<typeof chatWakes>
