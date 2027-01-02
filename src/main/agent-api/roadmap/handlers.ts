/**
 * Der Handler von „Die Roadmap lesen“ (remote-control/570). Die Tickets kommen vom Dienst `board`, je Aufrufer ohne
 * Minimaps Datenordner (`AgentBoard`), die Roadmap und die Plandateien der Releases über denselben Blick auf den
 * Datei-Port (`agentView`). Gerechnet wird in `src/shared/roadmap/`, mit demselben Code wie `npm run ueberblick`; hier
 * steht nur, was gelesen wird und wie die Antwort heißt. Ein gekoppeltes Gerät bekommt dieselbe Antwort: Sie nennt keinen
 * vollen Pfad.
 */
import type * as v from 'valibot'
import type { roadmapRead } from '../../../shared/agent-api/operations/read-the-roadmap'
import { isOwner } from '../../../shared/agent-api/caller'
import type { AbsolutePath } from '../../../shared/brands'
import { MAX_RELEASE_BYTES } from '../../../shared/releases/change'
import { planEntry } from '../../../shared/releases/folder'
import { readRelease } from '../../../shared/releases/read'
import { isReleaseVersion, releaseFileName } from '../../../shared/releases/version'
import {
  HORIZONS,
  decisionOf,
  readRoadmap,
  ROADMAP_ENTRY,
  undertakingProblems,
  type KnownNames,
  type Roadmap,
  type Undertaking
} from '../../../shared/roadmap/parser'
import {
  undertakingProgress,
  type Progress,
  type ProgressBoard,
  type ReleasePlan
} from '../../../shared/roadmap/progress'
import type { BoardTickets } from '../../ports/board-tickets'
import { agentView } from '../../ports/data-folder'
import type { EnvironmentFiles } from '../../ports/environment-files'
import type { EnvironmentServices, KernelServices } from '../../ports/environment-services'
import { callerScope, type OperationHandler } from '../gate'

export interface RoadmapHandlerParts {
  services: EnvironmentServices<Pick<KernelServices, 'board'>>
  files: Pick<EnvironmentFiles, 'readText' | 'dataFolder' | 'guarded'>
}

type Answer = v.InferInput<(typeof roadmapRead)['output']>
type Shown = Answer['sections'][number]['undertakings'][number]
type Reading = Awaited<ReturnType<BoardTickets['read']>>

/** Größer ist keine Roadmap, die jemand liest. */
const MAX_ROADMAP_BYTES = 256 * 1024
/** So viele Vorhaben rechnet eine Antwort höchstens; die Roadmap von Minimap hat 16. */
const MAX_UNDERTAKINGS = 200
/** So lange rechnet der Hauptprozess am Stück, dann kommt anderes an die Reihe. */
const SLICE_MS = 10

/** Gibt den Hauptprozess frei, wenn seit dem letzten Mal genug Zeit verging. */
function createBreather(): () => Promise<void> {
  let since = performance.now()
  return async () => {
    if (performance.now() - since < SLICE_MS) return
    await new Promise<void>((resolve) => setImmediate(resolve))
    since = performance.now()
  }
}

async function readPlan(
  files: RoadmapHandlerParts['files'],
  environment: AbsolutePath,
  root: string,
  version: string,
  /** Nur der Besitzer erfährt, dass ein Verweis hinausführt. */
  owner: boolean
): Promise<ReleasePlan> {
  const entry = planEntry(root, version)
  const read = entry && (await files.readText(environment, entry, { maxBytes: MAX_RELEASE_BYTES }))
  if (!read) return { state: 'missing' }
  // Außerhalb liegt für einen Agenten auch, was ihm verborgen ist: Es gibt die Datei für ihn nicht.
  if ('reason' in read && (read.reason === 'missing' || (read.reason === 'outside' && !owner)))
    return { state: 'missing' }
  return 'reason' in read ? { state: 'unreadable' } : readRelease(releaseFileName(version), read.text)
}

/** Was in den Zahlen fehlt. Merges und offene Pull Requests liest diese Fassung nie. */
function missingSources({ snapshot, worktreesKnown }: Reading): Answer['missingSources'] {
  const partly = snapshot.unreadable.length > 0 || snapshot.truncated !== undefined
  return [
    ...(snapshot.problem ? (['tickets'] as const) : []),
    ...(partly ? (['some-tickets'] as const) : []),
    ...(worktreesKnown ? [] : (['worktrees'] as const)),
    'merged-pull-requests',
    'open-pull-requests'
  ]
}

const shownUndertaking = (
  undertaking: Undertaking,
  known: KnownNames | undefined,
  progress: Shown['progress']
): Shown => {
  const { id, title, why, doneWhen, waitsFor, release, references } = undertaking
  return {
    id,
    title,
    why: why || null,
    doneWhen: doneWhen || null,
    decision: decisionOf(undertaking),
    waitsFor: waitsFor || null,
    release: release || null,
    references,
    progress,
    problems: undertakingProblems(undertaking, known)
  }
}

export function roadmapHandlers({ services, files: given }: RoadmapHandlerParts) {
  /** Die Abschnitte mit ihren Vorhaben; zwischen zwei Vorhaben kommt anderes an die Reihe. `undefined`: abgebrochen. */
  async function sectionsOf(
    { undertakings }: Roadmap,
    { config, snapshot }: Reading,
    planOf: (version: string) => Promise<ReleasePlan>,
    signal: AbortSignal
  ): Promise<Answer['sections'] | undefined> {
    const sections: Answer['sections'] = HORIZONS.map((horizon) => ({ horizon, undertakings: [] }))
    const readable = !snapshot.problem
    const board: ProgressBoard = { config, areas: snapshot.features, tickets: snapshot.tickets }
    const known = readable
      ? { epics: new Set(config.epics.map(({ id }) => id)), areas: new Set(snapshot.features.map(({ id }) => id)) }
      : undefined
    /** Je Version einmal: Viele Vorhaben dürfen dasselbe Release nennen. */
    const ofRelease = new Map<string, Progress>()
    const breathe = createBreather()
    async function progressOf(undertaking: Undertaking): Promise<Shown['progress']> {
      const { release } = undertaking
      if (!readable) return { basis: 'tickets-unavailable' }
      const counted = ofRelease.get(release)
      if (counted) return counted
      const plan = isReleaseVersion(release) ? await planOf(release) : undefined
      await breathe()
      const progress = undertakingProgress(undertaking, board, plan)
      if (plan) ofRelease.set(release, progress)
      return progress
    }
    for (const undertaking of undertakings) {
      await breathe()
      if (signal.aborted) return undefined
      const { horizon } = undertaking
      const progress = await progressOf(undertaking)
      sections
        .find((section) => section.horizon === horizon)
        ?.undertakings.push(shownUndertaking(undertaking, known, progress))
    }
    return sections
  }

  const read: OperationHandler<typeof roadmapRead> = {
    device: true,
    scope: callerScope,
    run: ({ caller, scope: { environment }, signal }) =>
      services.use('board', { caller, environment }, async (tickets) => {
        const files = agentView(given, caller)
        const found = await files.readText(environment, ROADMAP_ENTRY, { maxBytes: MAX_ROADMAP_BYTES })
        if ('reason' in found) {
          const { reason } = found
          if (reason === 'missing') return { reason: 'roadmap-missing' }
          if (reason === 'outside') return { reason: 'outside-scope' }
          if (reason === 'credential-file') return { reason }
          return { reason: 'roadmap-unreadable', detail: { file: { reason, entry: ROADMAP_ENTRY } } }
        }
        const roadmap = readRoadmap(found.text)
        if (roadmap.undertakings.length > MAX_UNDERTAKINGS) return { reason: 'too-many-undertakings' }
        const board = await tickets.read(environment)
        const planOf = (version: string) => readPlan(files, environment, board.config.root, version, isOwner(caller))
        const sections = await sectionsOf(roadmap, board, planOf, signal)
        // Niemand wartet mehr darauf; das Tor gibt seinen eigenen Grund.
        if (!sections) return { reason: 'operation-failed' }
        return {
          ok: true,
          value: {
            sections,
            unknownSections: roadmap.unknownSections,
            missingSources: missingSources(board)
          }
        }
      })
  }
  return { 'roadmap.read': read } as const
}
