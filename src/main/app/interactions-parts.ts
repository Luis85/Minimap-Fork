/**
 * Die Interaktionsseiten im Zusammenbau (agent-driven-interactions/04): der
 * Controller v1 über dem Speicher aus 06, das Gateway und die Vorbereitung je
 * Lauf aus 02 für den nativen Claude-Adapter, und der App-Rahmen mit dem
 * eigenen Browser-Host aus 03. Die Aktivierung je Umgebung bleibt aus, bis der
 * Nutzer sie einschaltet (Q75; die Einstellung folgt mit Ticket 10).
 */
import { randomBytes, randomUUID } from 'node:crypto'
import { realpath } from 'node:fs/promises'
import type { AbsolutePath } from '../../shared/brands'
import type { EventEntry, ValueOf } from '../../shared/contract/define'
import { interactions } from '../../shared/contract/interactions'
import type { GuestProposal } from '../../shared/interactions/guest-bridge'
import * as v from 'valibot'
import { interactionEventIdSchema, interactionIdSchema } from '../../shared/interactions/ids'
import { pathPlatformFor, sameFolder } from '../../shared/path-containment'
import type { AppFiles } from '../host'
import { createInteractionFrame, type InteractionFrame } from '../interaction-frame'
import {
  createInteractionGateway,
  createInteractionLaunch,
  createInteractionSettings,
  createStoredController,
  environmentOfRun,
  type RunPlaces,
  type StoredController
} from '../interaction-mcp'
import type { ScopeOf } from '../page/connection-scope'
import type { AppData } from '../ports/app-data'
import type { BrowserHost } from '../ports/browser-host'
import type { HostPlatform } from '../ports/host-platform'
import type { InteractionPackages } from '../ports/interaction-packages'
import type { InteractionStore } from '../ports/interaction-store'
import type { Logger } from '../ports/logger'
import type { WindowConnection } from '../ports/connection'
import type { LocalToolHost } from '../ports/studio-tool'
import type { createLifecycle } from './lifecycle'

/** Was die Hülle für die Interaktionsseiten beisteuert. */
export interface InteractionAppParts {
  /**
   * Der Speicher der Interaktionen in den App-Daten (`APP_FILES.interactions`);
   * `sameEnvironment` findet den Eintrag einer Umgebung in jeder Schreibung.
   */
  interactionStore(appData: AppData, sameEnvironment: (stored: string, asked: string) => boolean): InteractionStore
  /** Pipe und Dateien für `--mcp-config` des Servers `minimap-interactions`; ohne bleibt die Fähigkeit aus. */
  interactionsTool?(appFiles: AppFiles): LocalToolHost
  /** Der Browser-Host der Interaktionsseiten (Policy aus 03); `proposals` bekommt, was ein Gast vorschlägt. */
  interactionGuests?(
    log: Pick<Logger, 'error'>,
    proposals: (instance: string, proposal: GuestProposal) => void
  ): BrowserHost
  /** Die unveränderlichen Stände der Pakete in den App-Daten; ohne öffnet kein Gast. */
  interactionPackages?(appFiles: AppFiles): InteractionPackages
}

type Own = ReturnType<typeof createLifecycle>['own']

/** Eine Kennung nach `ID_PATTERN` aus einer zufälligen UUID, mit Vorsilbe. */
const fresh = (prefix: string): string => `${prefix}${randomUUID().replaceAll('-', '')}`

/** Woher die Umgebungen eines Laufs kommen: offene Fenster, die Liste der letzten und ihre Worktrees. */
interface PlaceSources {
  registry: { environmentPages(): readonly { environment: { path: AbsolutePath } }[] }
  opener: { recentEnvironments(): readonly { path: AbsolutePath }[] }
  worktrees: { rootsOf(environmentPath: string): readonly string[] }
}

/** Die Umgebungen, unter denen ein Lauf seine sucht (`environmentOfRun`). */
export const placesOf = ({ registry, opener, worktrees }: PlaceSources): RunPlaces => ({
  environments: [
    ...registry.environmentPages().map(({ environment }) => environment.path),
    ...opener.recentEnvironments().map(({ path }) => path)
  ],
  rootsOf: (environmentPath) => worktrees.rootsOf(environmentPath)
})

/** Controller, Gateway und Vorbereitung je Lauf; vor den Anbietern gebaut, weil der native Claude-Adapter sie braucht. */
export function composeInteractions(
  parts: InteractionAppParts & { platform: Pick<HostPlatform, 'id'> },
  {
    appData,
    appFiles,
    log,
    own,
    places
  }: {
    appData: AppData
    appFiles: AppFiles
    log: Logger
    own: Own
    /** Die Umgebungen und ihre Worktrees; erst beim Start eines Laufs gefragt, sie entstehen später im Zusammenbau. */
    places: () => RunPlaces
  }
) {
  const platform = pathPlatformFor(parts.platform.id)
  const controller = own(
    createStoredController(
      {
        now: Date.now,
        newId: () => v.parse(interactionIdSchema, fresh('i')),
        newEventId: () => v.parse(interactionEventIdSchema, fresh('e'))
      },
      parts.interactionStore(appData, (stored, asked) => sameFolder(stored, asked, platform))
    )
  )
  const settings = createInteractionSettings(appData, log, platform)
  const host = parts.interactionsTool?.(appFiles)
  const gateway = createInteractionGateway({
    now: Date.now,
    token: () => randomBytes(32).toString('base64url'),
    platform,
    canonical: (path) => realpath(path).catch(() => undefined),
    controller
  })
  const launch =
    host &&
    own(
      createInteractionLaunch({
        environmentOf: (cwd) => environmentOfRun(cwd, places(), platform),
        enabled: settings.enabled,
        host,
        gateway,
        principal: 'claude',
        log
      })
    )
  /**
   * Der App-Rahmen braucht die Bereiche der Fenster und das Senden; beides entsteht erst später im Zusammenbau.
   * `isGuest` gilt für Gäste beider Browser-Hosts: Sie setzen ihre Policy selbst, den Schutz der App-Seiten
   * bekommen sie nicht.
   */
  function frame({ scopeOf, browser, later }: FrameLater) {
    const broadcast: FrameSources['broadcast'] = (entry, value) => later().broadcast(entry, value)
    const packages = parts.interactionPackages?.(appFiles)
    const built = composeInteractionFrame({ parts, controller, log, own, packages, scopeOf, broadcast })
    const isGuest = (page: Pick<WindowConnection, 'pageId'>) => browser.isGuest(page) || built.isGuest(page)
    return { frame: built, isGuest }
  }
  return { controller, launch, frame }
}

/** Was der App-Rahmen später im Zusammenbau bekommt: Bereiche, die Gäste des Studios und das Senden. */
interface FrameLater {
  scopeOf: ScopeOf
  browser: { isGuest(page: Pick<WindowConnection, 'pageId'>): boolean }
  /** Erst beim Senden gefragt: Das Senden an alle Fenster entsteht nach dem Rahmen. */
  later: () => Pick<FrameSources, 'broadcast'>
}

interface FrameSources {
  parts: InteractionAppParts
  controller: StoredController
  log: Logger
  scopeOf: ScopeOf
  own: Own
  broadcast: <E extends EventEntry<unknown>>(entry: E, value: ValueOf<E>) => void
  packages: InteractionPackages | undefined
}

/** So lange sammelt der Zusammenbau Änderungen, bevor er `interactions.changed` sendet. */
export const CHANGE_BATCH_MS = 100

/**
 * Der App-Rahmen mit seinem Browser-Host. Ein Fenster, das endet, nimmt seine
 * Gäste mit. Änderungen gehen gesammelt, höchstens einmal je `CHANGE_BATCH_MS`,
 * als `interactions.changed` ohne Pfad an alle Fenster: Jedes liest seine Fragen
 * selbst, und kein Fenster erfährt, welche andere Umgebung sich änderte.
 */
function composeInteractionFrame(sources: FrameSources): InteractionFrame {
  const { parts, controller, log, scopeOf, own, broadcast, packages } = sources
  // Vorschläge kommen erst, wenn ein Gast lädt, also nach dem Anlegen des Rahmens.
  const host = parts.interactionGuests?.(log, (instance, proposal) => frame.propose(instance, proposal))
  const tracked = new WeakSet<object>()
  const track = (owner: Pick<WindowConnection, 'id' | 'kind' | 'pageId' | 'isClosed'>) => {
    const scope = scopeOf(owner)
    if (tracked.has(scope)) return
    tracked.add(scope)
    scope.own({
      dispose: () =>
        void frame.closeScope(owner).catch((error: unknown) => log.error('Interaktionsgäste schließen', error))
    })
  }
  const frame = own(
    createInteractionFrame({
      controller,
      ...(host && { host }),
      ...(packages && { packages }),
      newInstance: () => fresh('g'),
      opened: track
    })
  )
  let batch: ReturnType<typeof setTimeout> | undefined
  own(
    frame.onChange(() => {
      batch ??= setTimeout(() => {
        batch = undefined
        broadcast(interactions.changed, {})
      }, CHANGE_BATCH_MS)
    })
  )
  own({ dispose: () => clearTimeout(batch) })
  return frame
}
