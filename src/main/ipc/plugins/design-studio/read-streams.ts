/** Leseströme des Studios (design-studio/30). Jeder Aufrufer sieht ausschließlich den eigenen Ordner.
 * Nur das Fenster übernimmt neue Clickdummies und führt die bestehenden Aufträge nach. */
import * as v from 'valibot'
import { isOwner, type CallerInEnvironment } from '../../../../shared/agent-api/caller'
import type { AbsolutePath } from '../../../../shared/brands'
import { Failed } from '../../../../shared/failure'
import { LANGUAGES, messagesFor } from '../../../../shared/i18n'
import {
  studioHandoffsStream,
  studioNotesStream,
  studioPrototypesStream,
  type studioStreamOperations
} from '../../../../shared/plugins/design-studio/operations'
import type { HandoffsSnapshot } from '../../../../shared/studio/handoff'
import { maskText } from '../../../../shared/util/mask-secrets'
import { callerScope, type StreamSource } from '../../../agent-api'
import { createStateSource, type StateSource } from '../../../page/state-source'
import { projectFileView, RECIPIENT } from '../../../ports/data-folder'
import type { Disposable } from '../../../ports/disposable'
import type { EnvironmentFiles } from '../../../ports/environment-files'
import type { FileWatcher } from '../../../ports/file-watcher'
import type { Logger } from '../../../ports/logger'
import type { StudioProfile } from '../../../ports/studio-profile'
import type { Sessions } from '../../../sessions'
import { createStudioWatch, createStudioSources, createNotesWatch, createHandoffResults } from '../../../studio'
import type { HandlersOf } from '../core-operations'
import { WindowPart } from '../../../page/connection-scope'
import type { WindowConnection } from '../../../ports/connection'
import type { AgentOperationParts } from '../../routes/agent-operations'

type Kind = 'prototypes' | 'notes' | 'handoffs'
type Reader = Disposable & { refresh(): Promise<void> }
interface Parts {
  files: EnvironmentFiles
  watcher: FileWatcher
  log: Pick<Logger, 'error'>
  studioProfile: StudioProfile
  list: Pick<Sessions, 'environmentSessions'>
  reads: ReturnType<typeof createStudioReads>
}

/** Nach einem eigenen Schreiben liest jeder betroffene Wächter sofort in seiner eigenen Sicht neu. */
export function createStudioReads() {
  const windows = {
    prototypes: new WindowPart<Subscription>(),
    notes: new WindowPart<Subscription>(),
    handoffs: new WindowPart<Subscription>()
  }
  const closed = createStateSource<[AbsolutePath | undefined]>()
  const sources = {
    prototypes: sharedSource(studioPrototypesStream.snapshot, closed),
    notes: sharedSource(studioNotesStream.snapshot, closed),
    handoffs: sharedSource(studioHandoffsStream.snapshot, closed)
  }
  let visible: ((root: AbsolutePath, send: (snapshot: HandoffsSnapshot) => void) => Reader) | undefined
  let journal: ((root: AbsolutePath) => HandoffsSnapshot['handoffs']) | undefined
  return {
    sources,
    windows,
    // Die bloße Abfrage am Tor aktiviert weder die Übernahme noch die Nachführung des Journals.
    showing(caller: CallerInEnvironment, kind: Kind) {
      return (
        isOwner(caller) &&
        'window' in caller &&
        windows[kind]
          .all()
          .some(({ current }) => current?.window === caller.window && current?.environment === caller.environment)
      )
    },
    handoffs: (root: AbsolutePath) => journal?.(root),
    visible: (root: AbsolutePath, send: (snapshot: HandoffsSnapshot) => void) => visible?.(root, send),
    provide(read: NonNullable<typeof journal>, watch: NonNullable<typeof visible>) {
      visible = watch
      journal = read
      return {
        dispose() {
          if (journal === read) {
            journal = undefined
            visible = undefined
          }
        }
      }
    },
    async refresh(root: AbsolutePath, kind: Kind) {
      await sources[kind].refresh(root)
    },
    end(root: AbsolutePath) {
      closed.emit(root)
    },
    dispose() {
      for (const parts of Object.values(windows)) parts.dispose()
      closed.emit(undefined)
    }
  }
}

type View = 'window' | 'owner' | 'recipient'
type Start<T> = (send: (value: T) => void, failed: () => void) => Reader

/** Ein Leser je Umgebung und Sicht. Der Dateiport trennt Besitzer und Empfänger.
 * Nur das gezeigte Studio führt Aufträge und Clickdummies nach. Der letzte Abonnent gibt den Leser frei. */
function sharedSource<T extends { revision: number }>(
  schema: v.GenericSchema<unknown, T>,
  closed: StateSource<[AbsolutePath | undefined]>
) {
  type Item = { seq: number; value: T }
  function begin(view: View, start: Start<T>) {
    const changes = createStateSource<[Item | undefined]>()
    let current: Item | undefined
    const reader = start(
      (state) => {
        // Nur Freitext maskieren, niemals Struktur durch Ersetzungen in serialisiertem JSON verändern.
        const value =
          view !== 'recipient'
            ? state
            : v.parse(
                schema,
                JSON.parse(
                  JSON.stringify(state, (_key, item: unknown) => (typeof item === 'string' ? maskText(item) : item))
                )
              )
        current = { seq: state.revision, value }
        changes.emit(current)
      },
      () => changes.emit(undefined)
    )
    const refresh = () => reader.refresh().catch(() => changes.emit(undefined))
    return { reader, refresh, changes, current: () => current, count: 0 }
  }
  const group = () => new Map<AbsolutePath, ReturnType<typeof begin>>()
  const active = { window: group(), owner: group(), recipient: group() }

  return {
    async refresh(root: AbsolutePath) {
      // Das Schreiben im Fenster wartet nur auf dessen eigenen neuen Stand.
      void active.recipient.get(root)?.refresh()
      void active.owner.get(root)?.refresh()
      await active.window.get(root)?.refresh()
    },
    open(environment: AbsolutePath, view: View, start: Start<T>): StreamSource<T, T> {
      const readers = active[view]
      let first = (): void => undefined
      let current: Item | undefined
      const ready = new Promise<void>((resolve) => {
        first = resolve
      })
      return {
        async snapshot() {
          await ready
          if (!current) throw new Failed('unexpected')
          return current
        },
        onEnd: (end) =>
          closed.on((root) => {
            if (!root || root === environment) end()
          }),
        subscribe(listener, fail) {
          const shared = readers.get(environment) ?? begin(view, start)
          readers.set(environment, shared)
          shared.count++
          current = shared.current()
          if (current) first()
          const changes = shared.changes.on((item) => {
            const initial = !current
            current = item
            if (initial) first()
            if (!item) fail?.()
            else if (!initial) listener(item)
          })
          let disposed = false
          return {
            dispose() {
              if (disposed) return
              disposed = true
              first()
              changes.dispose()
              if (--shared.count === 0) {
                readers.delete(environment)
                shared.reader.dispose()
              }
            }
          }
        }
      }
    }
  }
}

function handoffReader(
  parts: Parts,
  environment: AbsolutePath,
  send: (value: HandoffsSnapshot) => void,
  failed: () => void
): Reader {
  const {
    files,
    watcher,
    studioProfile: { journal },
    reads,
    log,
    list
  } = parts
  let revision = 0
  function publish() {
    if (!results.ready(environment)) return
    send({
      revision: ++revision,
      handoffs:
        reads.handoffs(environment) ??
        journal
          .of(environment)
          .map((record) => (record.state === 'waiting' ? { ...record, state: 'held' as const } : record)),
      files: results.views(environment)
    })
  }
  const results = createHandoffResults({
    files,
    watcher,
    journal,
    log,
    readOnly: true,
    failed,
    sessionsOf: (root) => list.environmentSessions(root),
    interruptedNow: async () => false,
    words: () => LANGUAGES.map((language) => messagesFor(language).studio.handoff.document),
    changed: publish
  })
  results.show(environment)
  return {
    refresh: async () => {
      publish()
      results.touch(environment)
    },
    dispose: () => results.dispose()
  }
}

export function studioStreams(parts: Parts): HandlersOf<typeof studioStreamOperations> {
  const {
    files,
    watcher,
    log,
    reads,
    studioProfile: { assignments },
    list
  } = parts
  function viewOf(caller: CallerInEnvironment, kind: Kind): View {
    if (!isOwner(caller)) return 'recipient'
    return reads.showing(caller, kind) ? 'window' : 'owner'
  }
  const filesFor = (view: View) => (view === 'recipient' ? projectFileView(files, RECIPIENT) : files)
  return {
    'design-studio.prototypes': {
      scope: callerScope,
      async open({ caller, scope: { environment } }) {
        const view = viewOf(caller, 'prototypes')
        return reads.sources.prototypes.open(environment, view, (send, fail) => {
          const visible = filesFor(view)
          const sources = createStudioSources({
            files: visible,
            assignments,
            sessionsOf: (root) => list.environmentSessions(root)
          })
          return createStudioWatch(environment, {
            files: visible,
            watcher,
            assignments,
            log,
            send,
            fail,
            ...(view === 'window' && { sources })
          })
        })
      }
    },
    'design-studio.notes': {
      scope: callerScope,
      async open({ caller, scope: { environment } }) {
        const view = viewOf(caller, 'notes')
        return reads.sources.notes.open(environment, view, (send, fail) =>
          createNotesWatch(environment, { files: filesFor(view), watcher, log, send, fail })
        )
      }
    },
    'design-studio.handoffs': {
      scope: callerScope,
      async open({ caller, scope: { environment } }) {
        const view = viewOf(caller, 'handoffs')
        return reads.sources.handoffs.open(
          environment,
          view,
          (send, fail) =>
            (view === 'window' ? reads.visible(environment, send) : undefined) ??
            handoffReader({ ...parts, files: filesFor(view) }, environment, send, fail)
        )
      }
    }
  }
}

export interface ReadParts extends AgentOperationParts {
  reads: ReturnType<typeof createStudioReads>
}

class Subscription implements Disposable {
  current?: Disposable & { environment: AbsolutePath; window: WindowConnection['id'] }
  dispose() {
    this.current?.dispose()
    delete this.current
  }
}

/** Ein Abonnement je Fenster und Eintrag. Ein Ordnerwechsel beendet auch eine noch ausstehende erste Antwort. */
export function showStudio<T extends { revision: number }>(
  parts: ReadParts,
  follow: (
    input: Record<string, never>,
    sender: WindowConnection,
    each: (value: T) => void,
    refused: () => void
  ) => Disposable,
  notify: (sender: WindowConnection, value: T) => void,
  kind: Kind
) {
  const windows = parts.reads.windows[kind]
  let revision = 0
  return (_: unknown, sender: WindowConnection) => {
    const scope = parts.scopeOf(sender)
    const environment = parts.registry.environmentOf(sender)?.path
    const active = windows.of(scope, () => new Subscription())
    if (environment && active.current?.environment === environment) return parts.reads.refresh(environment, kind)
    active.dispose()
    if (!environment || !scope.alive) return
    active.current = {
      environment,
      window: sender.id,
      ...follow(
        {},
        sender,
        (value) => notify(sender, { ...value, revision: ++revision }),
        () => active.dispose()
      )
    }
  }
}
