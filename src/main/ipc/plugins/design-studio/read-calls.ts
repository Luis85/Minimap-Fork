/** Aufgelöste Studio-Quellen und die Freigabe des Prüftabs am Tor (design-studio/30). */
import { join } from 'node:path'
import { maskText } from '../../../../shared/util/mask-secrets'
import { isOwner, type Caller } from '../../../../shared/agent-api/caller'
import type { AbsolutePath } from '../../../../shared/brands'
import type { ResolvedSource } from '../../../../shared/contract/studio'
import type { Refused } from '../../../../shared/file-problem'
import type { studioCallOperations } from '../../../../shared/plugins/design-studio/operations'
import type { CheckTabState } from '../../../../shared/studio/check-tab'
import { readPrototypeText } from '../../../../shared/studio/prototype-file'
import { sourceUrl } from '../../../../shared/studio/source'
import { callerScope, type StreamSource } from '../../../agent-api'
import type { ConnectionScope, ScopeOf } from '../../../page/connection-scope'
import type { WindowConnection } from '../../../ports/connection'
import { closedAt, projectFileView, RECIPIENT } from '../../../ports/data-folder'
import type { EnvironmentFiles } from '../../../ports/environment-files'
import type { StudioProfile } from '../../../ports/studio-profile'
import type { WindowRegistry } from '../../../ports/window-registry'
import type { Sessions } from '../../../sessions'
import {
  createStudioSources,
  prototypeEntry,
  type CheckApprovals,
  type StudioSources,
  type StudioTool
} from '../../../studio'
import type { WhichWindow } from '../../../../shared/agent-api/which-window'
import type { HandlersOf } from '../core-operations'

type Checks = Pick<CheckApprovals, 'state' | 'onChange'>
export interface StudioWindows {
  windowFor(environment: AbsolutePath, windowId?: string): WhichWindow
  snapshotOf(windowId: string): { included: boolean } | undefined
}

interface Parts {
  files: EnvironmentFiles
  studioProfile: Pick<StudioProfile, 'assignments' | 'sessions'>
  sessions: Pick<Sessions, 'environmentSessions'>
  registry: Pick<WindowRegistry, 'environmentPages'>
  views: StudioWindows
  scopeOf: ScopeOf
  studioTool: { resultWay: StudioTool['resultWay']; checks: Checks }
}

type Handlers = HandlersOf<typeof studioCallOperations>

/** Erst bei der Prüfung das Fenster wählen. Ein Fokuswechsel zwischen Prüfung und Abonnement ändert es nicht. */
function checkStream({ views, registry, studioTool, scopeOf }: Parts): Handlers['design-studio.check'] {
  const selected = new WeakMap<object, { page: WindowConnection; connection: ConnectionScope }>()
  const absent = { reason: 'no-window' } as const
  return {
    scope({ caller, input }) {
      const { environment } = caller
      const owner = isOwner(caller) && 'window' in caller ? caller.window : undefined
      const which = owner ? { window: { windowId: owner } } : views.windowFor(environment, input.window)
      if ('reason' in which) return which
      const { windowId } = which.window
      const entry = registry.environmentPages().find(({ page }) => page.id === windowId)
      if (!entry || entry.page.isClosed()) return absent
      if (entry.environment.path !== environment) return { reason: 'outside-scope' }
      const scope = { environment, pageIncluded: views.snapshotOf(windowId)?.included ?? false }
      selected.set(scope, { page: entry.page, connection: scopeOf(entry.page) })
      return scope
    },
    async open({ scope, caller }) {
      const target = selected.get(scope)
      if (!target?.connection.alive || target.page.isClosed()) return absent
      return changesOf(studioTool.checks, target.connection, target.page, isOwner(caller))
    }
  }
}

function changesOf(
  checks: Checks,
  scope: ConnectionScope,
  page: WindowConnection,
  owner: boolean
): StreamSource<CheckTabState | null, CheckTabState | null> {
  function visible(value: CheckTabState | null) {
    if (!value || owner) return value
    return { ...value, session: maskText(value.session), tabId: maskText(value.tabId) }
  }
  let seq = 0
  return {
    snapshot: () => ({ seq, value: visible(checks.state(page)) }),
    subscribe: (listener) => checks.onChange(page, (value) => listener({ seq: ++seq, value: visible(value) })),
    onEnd(listener) {
      const end = scope.own({ dispose: () => listener() })
      return { dispose: () => scope.disown(end) }
    }
  }
}

/** Auch die Quelle selbst darf nicht auf Minimaps Daten oder Zugangsdaten verweisen. */
async function hidden(files: EnvironmentFiles, caller: Caller, root: string, path: string) {
  return (
    (!isOwner(caller) && (maskText(path) !== path || maskText(root) !== root)) ||
    (files.dataFolder &&
      (await closedAt(files.dataFolder, RECIPIENT)(join(root, path), { content: true, projects: [root] })))
  )
}

async function resolveSource(
  files: EnvironmentFiles,
  sources: StudioSources,
  caller: Caller,
  environment: AbsolutePath,
  id: string
): Promise<ResolvedSource | Refused<'gone'>> {
  const entry = prototypeEntry(id)
  const read = entry && (await files.readText(environment, entry))
  const parsed = !read || 'reason' in read ? undefined : readPrototypeText(read.text)
  if (!parsed || 'reason' in parsed || parsed.kind !== 'ok') return { reason: 'gone' }
  const { source } = parsed.prototype
  if (!source) return { kind: 'none' }
  if (source.kind === 'url') {
    const url = sourceUrl(source)
    return !isOwner(caller) && maskText(url) !== url ? { reason: 'gone' } : { kind: 'url', url }
  }
  const { root, where } = await sources.fileRoot(environment, id)
  if (await hidden(files, caller, root, source.path)) return { reason: 'gone' }
  return { kind: 'file', root, path: source.path, where }
}

/** Beide Abfragen sehen dieselben Dateien wie das Register des Aufrufers. */
export function studioCalls(parts: Parts): Handlers {
  const { studioProfile, sessions, studioTool } = parts
  function sourcesOf(files: EnvironmentFiles) {
    return createStudioSources({
      files,
      assignments: studioProfile.assignments,
      sessionsOf: (root) => sessions.environmentSessions(root)
    })
  }
  return {
    'design-studio.check': checkStream(parts),
    'design-studio.resolve-source': {
      scope: callerScope,
      async run({ caller, scope: { environment }, input: { id } }) {
        const files = projectFileView(parts.files, caller)
        return { ok: true, value: await resolveSource(files, sourcesOf(files), caller, environment, id) }
      }
    },
    'design-studio.dev-target': {
      scope: callerScope,
      async run({ caller, scope: { environment }, input: { session } }) {
        const files = projectFileView(parts.files, caller)
        const sources = sourcesOf(files)
        const target = await sources.sessionTarget(environment, session)
        if ('reason' in target) return { ok: true, value: target }
        if (target.source.kind === 'file') {
          const { root } = await sources.fileRoot(environment, target.prototypeId)
          if (await hidden(files, caller, root, target.source.path))
            return { ok: true, value: { reason: 'no-prototype' } }
        } else if (!isOwner(caller) && maskText(target.source.route) !== target.source.route)
          return { ok: true, value: { reason: 'no-prototype' } }
        const saved = studioProfile.sessions()[session]
        const via =
          saved && saved.environment !== environment
            ? ({ kind: 'file', reason: 'not-studio-started' } as const)
            : studioTool.resultWay(session)
        return { ok: true, value: { ...target, via } }
      }
    }
  }
}
