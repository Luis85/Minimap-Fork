/**
 * Der Dienst hinter dem Port „Features und Epics des Boards“ (`ports/board-features.ts`, workflow-board/80), je
 * Umgebung. Er schreibt mit denselben Schreibern wie bisher das Fenster, über die Dateien, wie der Aufrufer sie sieht,
 * und hält selbst nichts: Gedächtnis und Warteschlange gehören dem `Board`.
 */
import { childEntry, type AbsolutePath } from '../../shared/brands'
import { relativePath } from '../../shared/workflow/paths'
import type { BoardFeatures, Revised } from '../ports/board-features'
import type { CostProfile } from '../ports/cost-profile'
import { agentView } from '../ports/data-folder'
import type { EnvironmentFiles, UpdateResult } from '../ports/environment-files'
import type { ServiceViewer } from '../ports/environment-services'
import { queueKey, type BoardWrite } from './board'
import { boardWriteOf, knownFolder, lookedFolder, type BoardTicketsParts } from './board-tickets'
import { createFeature } from './write-feature'
import { setFeatureMark } from './write-marks'
import { assignEpic, editFeature, linkFeatureSession, unlinkFeatureSession } from './write-spec'
import { setFeatureSunset } from './write-sunset'

export interface BoardFeaturesParts extends BoardTicketsParts {
  costProfile: Pick<CostProfile, 'epics'>
}

/**
 * Derselbe Port, der sich merkt, mit welchem Stand ein Schreiben je Datei endete. So nennt die Antwort genau den Stand
 * dieses Aufrufs: Läse sie ihn danach, wäre es vielleicht schon der eines anderen, und der nächste Schritt überschriebe ihn.
 */
function remembering(files: EnvironmentFiles) {
  const versions = new Map<string, string>()
  const remember = <Result extends object>(entry: string, result: Result): Result => {
    if ('version' in result && typeof result.version === 'string') versions.set(entry, result.version)
    return result
  }
  const update = async (
    ...[environment, entry, change, options]: Parameters<EnvironmentFiles['update']>
  ): Promise<UpdateResult> => remember(entry, await files.update(environment, entry, change, options))
  const seen: EnvironmentFiles = {
    ...files,
    // `Parameters` nennt nur die weitere der zwei Formen; weitergereicht wird jede, wie sie kam.
    update: update as EnvironmentFiles['update'],
    createExclusive: async (...given) => remember(given[1], await files.createExclusive(...given))
  }
  return { files: seen, versions }
}

/** Ergibt den Dienst je Umgebung und Aufrufer. */
export const createBoardFeatures =
  (parts: BoardFeaturesParts, environment: AbsolutePath) =>
  (viewer: ServiceViewer): BoardFeatures => {
    const { board } = parts
    const files = agentView(parts.files, viewer)

    /** Schreibt mit `run`, frischt das Board auf und nennt am Gespeicherten den Stand der `spec.md`. */
    async function write<Result>(
      run: (write: BoardWrite, revisionOf: (feature: string) => string) => Promise<Result>
    ): Promise<Result> {
      const folder = await lookedFolder(parts, environment)
      const seen = remembering(files)
      const base = await boardWriteOf({ ...parts, files: seen.files }, folder)
      const revisionOf = (feature: string): string => {
        const root = relativePath(base.config.root)
        const spec = root && childEntry(root, feature, 'spec.md')
        return (spec !== undefined && seen.versions.get(spec)) || ''
      }
      const result = await run(base, revisionOf)
      board.watch.refresh(folder)
      return result
    }
    const revised = <Result extends { kind: string }>(result: Result, revision: string): Revised<Result> =>
      (result.kind === 'saved' || result.kind === 'created' ? { ...result, revision } : result) as Revised<Result>
    /**
     * Eine Änderung an genau einem Feature. Sie wartet, bis die davor fertig ist, auch wenn sie mehrere Dateien berührt:
     * Zwei zugleich ergäben sonst einen Stand, den keiner wollte. Der Schlüssel ist kein Pfad, denn das erste Ticket eines
     * neuen Features wartet darin noch auf die Nummern (`numbersKey`).
     */
    const inTurn = <Result>(base: BoardWrite, feature: string, run: () => Promise<Result>) =>
      base.state.serially(`feature:${queueKey(base.environmentPath, `${base.config.root}/${feature}`)}`, run)
    const change = <Result extends { kind: string }>(feature: string, run: (base: BoardWrite) => Promise<Result>) =>
      write((base, revisionOf) =>
        inTurn(base, feature, async () => revised(await run(base), revisionOf(feature)))
      )

    return {
      worktreesKnown: () => board.state.worktreesKnown?.(knownFolder(parts, environment)) ?? false,
      create: (input) => change(input.slug, (base) => createFeature(base, input)),
      edit: (input) => change(input.feature, (base) => editFeature(base, input)),
      assignEpic: (epic, features) =>
        write(async (base, revisionOf) =>
          (await assignEpic(base, { epic, features })).map(({ feature, result }) => ({
            feature,
            result: revised(result, revisionOf(feature))
          }))
        ),
      mark: (mark, on, target) =>
        write(async (base, revisionOf) => {
          const results = await setFeatureMark(base, mark, on, target, (feature, run) => inTurn(base, feature, run))
          return results.map(({ feature, result }) => ({ feature, result: revised(result, revisionOf(feature)) }))
        }),
      sunset: (feature, reason) => change(feature, (base) => setFeatureSunset(base, { feature, reason })),
      revive: (feature, restoreTickets) =>
        change(feature, (base) => setFeatureSunset(base, { feature, restoreTickets })),
      linkSession: (feature, sessionId) => change(feature, (base) => linkFeatureSession(base, { feature, sessionId })),
      unlinkSessions: (feature, sessionIds) =>
        change(feature, (base) => unlinkFeatureSession(base, { feature, sessionIds })),
      linkEpicSession: (epic, session) => parts.costProfile.epics.link(environment, epic, session)
    }
  }
