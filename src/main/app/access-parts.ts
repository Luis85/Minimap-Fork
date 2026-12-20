/**
 * Das Register der Zugriffe im Zusammenbau (agenten-zugriff/17): eine Instanz je Start mit Uhr, Zeitgeber, Sink der
 * Ereignisse und den Vorab-Freigaben aus der Einstellung `agentApiAccess`. Jede Änderung geht mit dem neuen Stand an
 * die Fenster der betroffenen Umgebung (`agent-access.changed`). Das Tor der Agenten-API (Ticket 14) bekommt
 * dieselbe Instanz (`access`).
 */
import { agentProfileDir } from '../../shared/agent-profiles/files'
import type { AccessLevel } from '../../shared/agent-api/access'
import { agentIdSchema, holderKey, type AccessHolder, type AgentId } from '../../shared/agent-api/caller'
import type { AbsolutePath } from '../../shared/brands'
import { agentAccess as contract } from '../../shared/contract/agent-access'
import { pathPlatformFor, sameFolder, type PathPlatform } from '../../shared/path-containment'
import type { HostPlatform } from '../ports/host-platform'
import * as v from 'valibot'
import { createAccessRegister, createWindowAccess, holderId, type AccessRegister } from '../agent-api'
import type { AgentAccessRouteParts } from '../ipc/routes/agent-access'
import { publish } from '../page/publish'
import type { Disposable } from '../ports/disposable'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { EventSink } from '../ports/event-sink'
import type { WindowRegistry } from '../ports/window-registry'
import type { Settings } from '../settings'

interface AccessSources {
  events: EventSink
  platform: HostPlatform['id']
  settings: Pick<Settings, 'get' | 'set' | 'onSet'>
  files: Pick<EnvironmentFiles, 'list'>
  registry: Pick<WindowRegistry, 'pages' | 'environmentOf'>
  own: <R extends Disposable>(resource: R) => R
  /** Der Name eines Halters; Ticket 15 setzt für Clients den Namen des Client-Tokens ein. Vorgabe: die Kennung. */
  nameOf?: ((holder: AccessHolder) => string) | undefined
}

/** Zeitgeber, der das Beenden der App nicht aufhält. */
function timer(ms: number, done: () => void): Disposable {
  const handle = setTimeout(done, ms)
  handle.unref?.()
  return { dispose: () => clearTimeout(handle) }
}

/** Schreibt eine Vorab-Freigabe; der Ordner der Einstellung zählt nach denselben Regeln wie im Register. */
function preGrantWriter(settings: AccessSources['settings'], platform: PathPlatform) {
  return (environment: AbsolutePath, holder: AccessHolder, level: AccessLevel | undefined): void => {
    const all = settings.get('agentApiAccess')
    const folder = Object.keys(all).find((key) => sameFolder(key, environment, platform)) ?? environment
    const key = holderKey(holder)
    const others = Object.entries(all[folder] ?? {}).filter(([one]) => one !== key)
    const byHolder = Object.fromEntries(level === undefined ? others : [...others, [key, level]])
    const rest = Object.entries(all).filter(([one]) => one !== folder)
    settings.set(
      'agentApiAccess',
      Object.fromEntries(Object.keys(byHolder).length ? [...rest, [folder, byHolder]] : rest)
    )
  }
}

/** Die Minimap-Agenten der Umgebung: je gültigem Profil `.minimap/agents/<id>.md` einer. */
async function agentsIn(files: AccessSources['files'], environment: AbsolutePath): Promise<AgentId[]> {
  const entries = await files.list(environment, agentProfileDir)
  if ('reason' in entries) return []
  return entries.flatMap(({ name, kind }) => {
    if (kind !== 'file' || !name.endsWith('.md')) return []
    const id = v.safeParse(agentIdSchema, name.slice(0, -'.md'.length))
    return id.success ? [id.output] : []
  })
}

export function composeAccess(sources: AccessSources): {
  access: AccessRegister
  agentAccess: AgentAccessRouteParts
} {
  const { settings, registry, own } = sources
  const platform = pathPlatformFor(sources.platform)
  const access = createAccessRegister({
    now: () => Date.now(),
    timer,
    events: sources.events,
    platform,
    preGranted: () => settings.get('agentApiAccess'),
    writePreGrant: preGrantWriter(settings, platform)
  })
  own(access)
  const window = createWindowAccess({
    register: access,
    nameOf: sources.nameOf ?? holderId,
    preGranted: () => settings.get('agentApiAccess'),
    agentsIn: (environment) => agentsIn(sources.files, environment),
    platform
  })
  own(
    access.onChange(() => {
      for (const page of registry.pages()) {
        const environment = registry.environmentOf(page)?.path
        if (environment) publish(page, contract.changed, window.list(environment))
      }
    })
  )
  const stop = settings.onSet((key) => {
    if (key === 'agentApiAccess') access.preGrantsChanged()
  })
  own({ dispose: stop })
  return { access, agentAccess: { register: access, window } }
}
