/** Leseströme des Studios (design-studio/30). Jeder Aufrufer sieht ausschließlich den eigenen Ordner.
 * Nur das Fenster übernimmt neue Clickdummies und führt die bestehenden Aufträge nach. */
import * as v from 'valibot'
import { isOwner, type CallerInEnvironment } from '../../../../shared/agent-api/caller'
import type { AbsolutePath } from '../../../../shared/brands'
import { LANGUAGES, messagesFor } from '../../../../shared/i18n'
import {
  studioHandoffs,
  studioNotes,
  studioPrototypes,
  type studioStreamOperations
} from '../../../../shared/plugins/design-studio/operations'
import type { HandoffsSnapshot } from '../../../../shared/studio/handoff'
import { maskText } from '../../../../shared/util/mask-secrets'
import { callerScope, type StreamSource } from '../../../agent-api'
import { createStateSource } from '../../../page/state-source'
import { projectFileView } from '../../../ports/data-folder'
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
  const changed = createStateSource<[AbsolutePath, Kind, Promise<void>[]]>()
  const closed = createStateSource<[AbsolutePath | undefined]>()
  let visible: ((root: AbsolutePath, send: (snapshot: HandoffsSnapshot) => void) => Reader) | undefined
  let journal: ((root: AbsolutePath) => HandoffsSnapshot['handoffs']) | undefined
  return {
    changed,
    closed,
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
      const waiting: Promise<void>[] = []
      changed.emit(root, kind, waiting)
      await Promise.all(waiting)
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

/** Der erste gemeldete Stand ist die Momentaufnahme, danach bleibt der jüngste für langsame Leser abrufbar. */
function source<T extends { revision: number }>(
  reads: Parts['reads'],
  environment: AbsolutePath,
  kind: Kind,
  schema: v.GenericSchema<unknown, T>,
  owner: boolean,
  start: (send: (value: T) => void, failed: () => void) => Reader
): StreamSource<T, T> {
  let first = (): void => undefined
  let current: { seq: number; value: T } | undefined
  const ready = new Promise<void>((resolve) => {
    first = resolve
  })
  return {
    async snapshot() {
      await ready
      if (!current) throw new Error('Studio: Lesen fehlgeschlagen')
      return current
    },
    onEnd: (end) =>
      reads.closed.on((root) => {
        if (!root || root === environment) end()
      }),
    subscribe(listener, fail) {
      const failed = () => {
        first()
        fail?.()
      }
      let initial = true
      const reader = start((state) => {
        // Nur Freitext maskieren, niemals Struktur durch Ersetzungen in serialisiertem JSON verändern.
        const value = owner
          ? state
          : v.parse(
              schema,
              JSON.parse(
                JSON.stringify(state, (_key, item: unknown) => (typeof item === 'string' ? maskText(item) : item))
              )
            )
        const item = { seq: state.revision, value }
        current = item
        if (initial) first()
        else listener(item)
        initial = false
      }, failed)
      const changes = reads.changed.on((root, key, waiting) => {
        if (root === environment && key === kind) waiting.push(reader.refresh())
      })
      return {
        dispose() {
          first()
          changes.dispose()
          reader.dispose()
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
  return {
    'design-studio.prototypes': {
      scope: callerScope,
      async open({ caller, scope: { environment } }) {
        const visible = projectFileView(files, caller)
        const sources = createStudioSources({
          files: visible,
          assignments,
          sessionsOf: (root) => list.environmentSessions(root)
        })
        return source(reads, environment, 'prototypes', studioPrototypes.snapshot, isOwner(caller), (send, fail) =>
          createStudioWatch(environment, {
            files: visible,
            watcher,
            assignments,
            log,
            send,
            fail,
            ...(reads.showing(caller, 'prototypes') && { sources })
          })
        )
      }
    },
    'design-studio.notes': {
      scope: callerScope,
      async open({ caller, scope: { environment } }) {
        return source(reads, environment, 'notes', studioNotes.snapshot, isOwner(caller), (send, fail) =>
          createNotesWatch(environment, { files: projectFileView(files, caller), watcher, log, send, fail })
        )
      }
    },
    'design-studio.handoffs': {
      scope: callerScope,
      async open({ caller, scope: { environment } }) {
        return source(
          reads,
          environment,
          'handoffs',
          studioHandoffs.snapshot,
          isOwner(caller),
          (send, fail) =>
            (reads.showing(caller, 'handoffs') ? reads.visible(environment, send) : undefined) ??
            handoffReader({ ...parts, files: projectFileView(files, caller) }, environment, send, fail)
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
