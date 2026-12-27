/**
 * Das Register der Zugriffe im Zusammenbau (agenten-zugriff/17): eine Instanz je Start mit Uhr, Zeitgeber, Sink der
 * Ereignisse und den vorab erteilten Zugriffen aus der Einstellung `agentApiAccess`. Jede Änderung geht mit dem neuen Stand an
 * die Fenster der betroffenen Umgebung (`agent-access.changed`). Das Tor der Agenten-API (Ticket 14) bekommt
 * dieselbe Instanz (`access`).
 *
 * Gibt es ein Journal der Erteilungen (`journal`, agenten-zugriff/45), steht jede Änderung an `agentApiAccess` darin, bevor
 * sie gilt; was am Register vorbei gesetzt wird, trägt der Zuhörer der Einstellung nach. Beim Start gleicht er beide ab.
 *
 * Ein Worktree ohne eigenen Eintrag erbt die Stufen seines Hauptordners (`applied`, app-rahmen/133, E324). Das Register und
 * das Fenster sehen, was gilt; Journal und Einstellung führen nur, was der Nutzer in einem Ordner selbst gewählt hat.
 */
import { projectAgents } from '../agents'
import type { AccessLevel } from '../../shared/agent-api/access'
import { profileAgentId } from '../../shared/agent-api/caller-tokens'
import { holderKey, type AccessHolder, type AgentId, type ClientId } from '../../shared/agent-api/caller'
import type { GrantWay } from '../../shared/agent-api/grant-journal'
import { storedLevels, withoutGains } from '../../shared/agent-api/stored-access'
import type { AbsolutePath } from '../../shared/brands'
import { agentAccess as contract } from '../../shared/contract/agent-access'
import { pathPlatformFor, sameFolderKey, type PathPlatform } from '../../shared/path-containment'
import type { HostPlatform } from '../ports/host-platform'
import * as v from 'valibot'
import {
  createAccessRegister,
  createWindowAccess,
  holderId,
  type AccessRegister,
  type GrantJournal,
  type PreGrantedAccess,
  type Stored,
  type WindowAccessService
} from '../agent-api'
import type { AgentAccessRouteParts } from '../ipc/routes/agent-access'
import { publish } from '../page/publish'
import type { Disposable } from '../ports/disposable'
import type { EventSink } from '../ports/event-sink'
import type { WindowRegistry } from '../ports/window-registry'
import type { OpenedSettings, Settings } from '../settings'

interface AccessSources {
  events: EventSink
  platform: HostPlatform['id']
  settings: Pick<Settings, 'get' | 'setAtGate' | 'onSet'> &
    Partial<Pick<Settings, 'readAsStored' | 'isSaved' | 'applied'>> &
    Partial<Pick<OpenedSettings, 'retireAgentAccess'>>
  files: Parameters<typeof projectAgents>[0]
  registry: Pick<WindowRegistry, 'pages' | 'environmentOf'>
  own: <R extends Disposable>(resource: R) => R
  /** Der Name eines Halters; Ticket 15 setzt für Clients den Namen des Client-Tokens ein. Vorgabe: die Kennung. */
  nameOf?: ((holder: AccessHolder) => string) | undefined
  /** Die Clients mit Client-Token für eine Umgebung (Ticket 15): Sie stehen unter „Vorab erteilt“. */
  clientsIn?: ((environment: AbsolutePath) => readonly ClientId[]) | undefined
  /** Das Journal der Erteilungen (agenten-zugriff/45); ohne wird nichts eingetragen. */
  journal?: GrantJournal | undefined
}

/** Zeitgeber, der das Beenden der App nicht aufhält. */
function timer(ms: number, done: () => void): Disposable {
  const handle = setTimeout(done, ms)
  handle.unref?.()
  return { dispose: () => clearTimeout(handle) }
}

const KEY = 'agentApiAccess'

/** Was gilt, auch in Worktrees ohne eigenen Eintrag. */
const appliedAccess = (settings: AccessSources['settings']): PreGrantedAccess =>
  settings.applied?.(KEY) ?? settings.get(KEY)

/** Kam die letzte Änderung an `agentApiAccess` in der Datei an? */
const arrived = (settings: AccessSources['settings']): boolean => settings.isSaved?.(KEY) ?? true

/**
 * Setzt `agentApiAccess`, sobald jede neue Stufe darin im Journal steht. Steht sie dort nicht (`not-recorded`) oder lässt es
 * sich nicht speichern (`not-saved`), gilt keine neue oder höhere Stufe daraus; was es nimmt, wirkt trotzdem, ohne
 * Speichern, bis es nachgeholt ist. `held` ist, was gerade gilt; ohne Angabe, was die Einstellung hält. `seen` ist der Stand
 * der Einstellung, aus dem `access` entstand: Nur der Unterschied dazu kommt in die Datei, ein „Aus“ darin, das hier noch
 * niemand las, bleibt.
 */
export function accessWriter(
  { settings, journal }: Pick<AccessSources, 'settings' | 'journal'>,
  platform: PathPlatform
) {
  return (access: PreGrantedAccess, way: GrantWay = 'settings', held = settings.get(KEY), seen = held): Stored => {
    /** Was statt `access` gelten darf; nimmt es nichts, bleibt die Einstellung, wie sie war. */
    const allowed = (): PreGrantedAccess => {
      const kept = withoutGains(access, held, platform)
      return kept === held ? seen : kept
    }
    const recorded = journal?.storing(access, way, held) ?? { ok: true, gives: false }
    if ('reason' in recorded) {
      const rest = allowed()
      if (rest === seen) return recorded
      journal?.storing(rest, way, held)
      settings.setAtGate(KEY, rest, seen)
      return recorded
    }
    settings.setAtGate(KEY, access, seen)
    if (!recorded.gives || arrived(settings)) return { ok: true }
    settings.setAtGate(KEY, allowed(), access)
    return { reason: 'not-saved' }
  }
}
type AccessWriter = ReturnType<typeof accessWriter>

/** `access` ohne den Halter in den Ordnern, die `inFolder` meint; ein Ordner ohne Halter bleibt leer stehen. */
function withoutHolder(
  access: PreGrantedAccess,
  holder: string,
  inFolder: (folder: string) => boolean = () => true
): PreGrantedAccess {
  return Object.fromEntries(
    Object.entries(access).map(([folder, byHolder]) => {
      const rest = Object.entries(byHolder).filter(([one]) => one !== holder || !inFolder(folder))
      return [folder, Object.fromEntries(rest)] as const
    })
  )
}

/**
 * Schreibt einen vorab erteilten Zugriff; der Ordner der Einstellung zählt nach denselben Regeln wie im Register. Steht er
 * in mehreren Schreibweisen darin (von Hand), wird daraus eine, je Halter mit der höheren Stufe, wie sie galt: Sonst
 * überstünde eine Stufe das „Beenden“ unter der zweiten. Ist der Halter hier in diesem Lauf widerrufen (`revoked`), gilt
 * für ihn nichts, auch wenn die Einstellung seitdem wieder eine Stufe hält: Sie wieder in Kraft zu setzen, erteilt sie.
 *
 * Erbte der Ordner bisher, bekommt er mit der ersten Wahl einen eigenen Eintrag mit allem, was dort galt: Sonst verlören
 * die übrigen Halter ihre Stufe. Er bleibt auch leer stehen, sobald dort etwas galt: Ohne ihn erbte der Ordner nach dem
 * Neustart wieder, was der Nutzer eben beendet hat. Ein widerrufenes Token fällt schon beim Hauptordner weg.
 */
function preGrantWriter(settings: AccessSources['settings'], write: AccessWriter, platform: PathPlatform) {
  return (
    environment: AbsolutePath,
    holder: AccessHolder,
    level: AccessLevel | undefined,
    way?: GrantWay,
    revoked = false
  ) => {
    const stored = settings.get(KEY)
    const all = Object.entries(stored)
    // Über den Schlüssel, wie das Journal: Er kennt auch einen Ordner wieder, für den es keine Pfadregel gibt.
    const here = sameFolderKey(environment, platform)
    const isHere = (folder: string): boolean => sameFolderKey(folder, platform) === here
    const isInherited = !all.some(([folder]) => isHere(folder))
    if (isInherited && way === 'token-revoked') return { ok: true } as const
    const spellings = (isInherited ? Object.entries(appliedAccess(settings)) : all).filter(([folder]) => isHere(folder))
    const held = storedLevels(Object.fromEntries(spellings), platform).values()
    const byHolder = new Map([...held].map((one) => [one.holder, one.level]))
    byHolder.delete(holderKey(holder))
    if (level !== undefined) byHolder.set(holderKey(holder), level)
    const folder = spellings[0]?.[0] ?? environment
    const merged = byHolder.size || spellings.length ? [[folder, Object.fromEntries(byHolder)] as const] : []
    const next = Object.fromEntries([...all.filter(([one]) => !isHere(one)), ...merged])
    const before = { ...stored, ...Object.fromEntries(spellings) }
    return write(next, way, revoked ? withoutHolder(before, holderKey(holder), isHere) : before, stored)
  }
}

/** Nur eindeutige, gültige Projektprofile zur Auswahl anbieten. Gespeicherte Rechte bleiben separat widerrufbar. */
async function agentsIn(files: AccessSources['files'], environment: AbsolutePath): Promise<AgentId[]> {
  const profiles = await projectAgents(files, environment)
  return profiles.flatMap((row) => {
    const id = v.safeParse(profileAgentId, row.id)
    return 'definition' in row && id.success ? [id.output] : []
  })
}

/** Nimmt jeden vorab erteilten Zugriff eines Clients aus der Einstellung, in jedem Ordner (sein Client-Token ist widerrufen). */
function forgetClientIn(settings: AccessSources['settings'], write: AccessWriter, clientId: ClientId): void {
  const key = holderKey({ kind: 'client', clientId })
  const all = settings.get(KEY)
  if (!Object.values(all).some((byHolder) => key in byHolder)) return
  write(withoutHolder(all, key), 'token-revoked')
}

export function composeAccess(sources: AccessSources): {
  access: AccessRegister
  agentAccess: AgentAccessRouteParts & { register: AccessRegister; window: WindowAccessService }
  /** Schickt jedem Fenster den Stand seiner Umgebung neu, etwa nach einem neuen Client-Token. */
  refresh(): void
  /** Ein Client-Token ist widerrufen: Seine vorab erteilten Zugriffe fallen aus der Einstellung. */
  forgetClient(clientId: ClientId): void
} {
  const { settings, registry, own, journal } = sources
  const platform = pathPlatformFor(sources.platform)
  const write = accessWriter(sources, platform)
  const trusted = settings.readAsStored?.(KEY) ?? true
  journal?.start(trusted ? settings.get(KEY) : undefined)
  const access = createAccessRegister({
    now: () => Date.now(),
    timer,
    events: sources.events,
    platform,
    preGranted: () => appliedAccess(settings),
    writePreGrant: preGrantWriter(settings, write, platform),
    journal
  })
  own(access)
  const window = createWindowAccess({
    register: access,
    nameOf: sources.nameOf ?? holderId,
    preGranted: () => appliedAccess(settings),
    agentsIn: (environment) => agentsIn(sources.files, environment),
    clientsIn: sources.clientsIn,
    platform
  })
  const refresh = (): void => {
    for (const page of registry.pages()) {
      const environment = registry.environmentOf(page)?.path
      if (environment) publish(page, contract.changed, window.list(environment))
    }
  }
  own(access.onChange(refresh))
  const stop = settings.onSet((key) => {
    if (key !== KEY) return
    if (arrived(settings)) journal?.stored(settings.get(KEY))
    else journal?.unsaved()
    access.preGrantsChanged()
  })
  own({ dispose: stop })
  settings.retireAgentAccess?.((next, before) => write(next, 'settings', before))
  return {
    access,
    agentAccess: { register: access, window },
    refresh,
    forgetClient: (clientId) => forgetClientIn(settings, write, clientId)
  }
}
