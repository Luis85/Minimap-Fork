/**
 * Der Handler von „Die Roadmap lesen“ (remote-control/570). Die Tickets kommen vom Dienst `board`, je Aufrufer ohne
 * Minimaps Datenordner (`AgentBoard`), die Roadmap und die Plandateien der Releases über denselben Blick auf den
 * Datei-Port (`agentView`). Gerechnet wird in `src/shared/roadmap/`, mit demselben Code wie `npm run ueberblick`; hier
 * steht nur, was gelesen wird und wie die Antwort heißt. Ein gekoppeltes Gerät bekommt dieselbe Antwort: Sie nennt keinen
 * vollen Pfad.
 */
import type * as v from 'valibot'
import type { roadmapRead } from '../../../shared/agent-api/operations/read-the-roadmap'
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
import { undertakingProgress, type ProgressBoard, type ReleasePlan } from '../../../shared/roadmap/progress'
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
  version: string
): Promise<ReleasePlan> {
  const entry = planEntry(root, version)
  const read = entry && (await files.readText(environment, entry, { maxBytes: MAX_RELEASE_BYTES }))
  // Außerhalb liegt für einen Agenten auch, was ihm verborgen ist: Es gibt die Datei für ihn nicht.
  if (!read || ('reason' in read && (read.reason === 'missing' || read.reason === 'outside')))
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
  const { title, why, doneWhen, waitsFor, release, references } = undertaking
  return {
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
  /** Die Abschnitte mit ihren Vorhaben; zwischen zwei Vorhaben kommt der Hauptprozess zu anderem. */
  async function sectionsOf(
    { undertakings }: Roadmap,
    { config, snapshot }: Reading,
    planOf: (version: string) => Promise<ReleasePlan>
  ): Promise<Answer['sections']> {
    const sections: Answer['sections'] = HORIZONS.map((horizon) => ({ horizon, undertakings: [] }))
    const readable = !snapshot.problem
    const board: ProgressBoard = { config, areas: snapshot.features, tickets: snapshot.tickets }
    const known = readable
      ? { epics: new Set(config.epics.map(({ id }) => id)), areas: new Set(snapshot.features.map(({ id }) => id)) }
      : undefined
    const plans = new Map<string, ReleasePlan>()
    const breathe = createBreather()
    for (const undertaking of undertakings) {
      const { horizon, release } = undertaking
      if (readable && isReleaseVersion(release) && !plans.has(release)) plans.set(release, await planOf(release))
      await breathe()
      const progress = readable
        ? undertakingProgress(undertaking, board, plans.get(release))
        : ({ basis: 'tickets-unavailable' } as const)
      sections
        .find((section) => section.horizon === horizon)
        ?.undertakings.push(shownUndertaking(undertaking, known, progress))
    }
    return sections
  }

  const read: OperationHandler<typeof roadmapRead> = {
    device: true,
    scope: callerScope,
    run: ({ caller, scope: { environment } }) =>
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
        const board = await tickets.read(environment)
        const planOf = (version: string) => readPlan(files, environment, board.config.root, version)
        return {
          ok: true,
          value: {
            sections: await sectionsOf(roadmap, board, planOf),
            unknownSections: roadmap.unknownSections,
            missingSources: missingSources(board)
          }
        }
      })
  }
  return { 'roadmap.read': read } as const
}
