/**
 * Die Dienste je Umgebung im Zusammenbau (agenten-zugriff/54). Ein neuer Dienst braucht hier seine Definition und in
 * `KernelServices` seinen Namen; Tor, Tür und Fensterrouten bekommen den ganzen Auflöser, dort ändert sich nichts.
 */
import { createEnvironmentServices } from '../environment'
import type { AbsolutePath } from '../../shared/brands'
import type { KernelServices, ServiceDefinitions, ServiceViewer, SharedService } from '../ports/environment-services'
import { createProjectMaps, type ProjectMapParts } from '../project-map'
import {
  createAgentBoard,
  createBoardDecisions,
  createBoardFeatures,
  createBoardFeeds,
  createBoardLookups,
  createBoardSettings,
  createQuickAcceptances,
  createRequirementsImports,
  createReviewReadings,
  createReviewWriting,
  createTicketImages,
  type BoardDecisionsParts,
  type BoardFeaturesParts,
  type BoardSettingsParts,
  type EnvironmentRuns,
  type ReviewReadingParts
} from '../workflow'
import { readAgentProfile } from '../agent-profiles'
import {
  createWorkflowAssistants,
  createWorkflowReadings,
  createWorkflowWritings,
  type WorkflowAssistantParts,
  type WorkflowWritingParts
} from '../workflows'

interface ServiceSources {
  board: BoardFeaturesParts & BoardSettingsParts & Pick<BoardDecisionsParts, 'registry' | 'workflows'> & Parameters<typeof createBoardFeeds>[0]
  projectMap: ProjectMapParts
  reviewReading: ReviewReadingParts
  requirementsImport: Parameters<typeof createRequirementsImports>[0]
  /** Anbieter und Leasing des Assistenten der Workflows; sie entstehen erst mit den Routen. */
  assistant: WorkflowAssistantParts['runtime']
  /** Die Warteschlange je Projekt für Bibliothek, Skills und Einrichtung. */
  projectWrites: WorkflowWritingParts['projectWrites']
  /** Entsteht erst mit den Routen, darum erst beim Anlegen gefragt. */
  workflowRuns: EnvironmentRuns['create']
}

const hasAgent: WorkflowAssistantParts['hasAgent'] = async (files, environment, id) => {
  const read = await readAgentProfile(files, environment, id)
  return 'profile' in read && !!read.profile
}

/** Je Name, wie der Dienst entsteht. */
function kernelServices({
  assistant,
  board,
  projectMap,
  projectWrites,
  requirementsImport,
  reviewReading,
  workflowRuns
}: ServiceSources): ServiceDefinitions<KernelServices> {
  const createImports = createRequirementsImports(requirementsImport)
  /** Die Worktrees der Umgebung gelten auch ohne Fenster, solange der Dienst lebt (workflow-board/71). */
  const withWorktrees = <T>(environment: AbsolutePath, seen: (caller: ServiceViewer) => T): SharedService<T> => {
    const worktrees = board.board.state.followWorktrees?.(environment)
    return { for: seen, dispose: () => worktrees?.dispose() }
  }
  return {
    // Hält selbst nur die Worktrees: Gedächtnis und Warteschlange der Nummern gehören dem Board.
    board: { create: (environment) => withWorktrees(environment, createAgentBoard(board)) },
    // Hält auch nur die Worktrees; entschieden wird in der Warteschlange der Prüfung.
    boardDecisions: {
      create: (environment) =>
        withWorktrees(environment, createBoardDecisions({ ...reviewReading, ...board }, environment))
    },
    // Hält ebenso nur die Worktrees; geschrieben wird in der Warteschlange des Boards.
    boardFeatures: { create: (environment) => withWorktrees(environment, createBoardFeatures(board, environment)) },
    // Beobachtet nur, solange jemand zuhört, einmal für alle.
    boardFeed: { create: createBoardFeeds(board) },
    // Hält nichts: Jede Frage liest neu.
    boardLookup: { create: createBoardLookups(board) },
    // Hält nichts; Konfiguration und Vorlagen schreiben je Umgebung nacheinander.
    boardSettings: { create: createBoardSettings(board) },
    projectMap: { create: createProjectMaps(projectMap) },
    // Hält nichts; was gespeichert ist, steht im Profil.
    reviewReading: { create: createReviewReadings(reviewReading) },
    // Hält wieder nur die Worktrees; geschrieben wird in der Warteschlange der Prüfung.
    reviewWriting: {
      create: (environment) =>
        withWorktrees(environment, createReviewWriting({ ...board, ...reviewReading, board: board.board }, environment))
    },
    // Hält auch nur die Worktrees: Jeder Aufruf liest das Bild neu.
    images: { create: (environment) => withWorktrees(environment, createTicketImages(board, environment)) },
    // Hält die gelesenen Quellen, bis ihr Import fertig ist, und die Worktrees, aus denen importiert werden darf.
    requirementsImport: {
      create(environment) {
        const imports = createImports(environment)
        const followed = withWorktrees(environment, (caller) => imports.for(caller))
        return {
          for: followed.for,
          dispose() {
            followed.dispose?.()
            imports.dispose?.()
          }
        }
      }
    },
    // Hält je Abnahme den Text des Tickets davor, bis ihre Frist um ist.
    quickAcceptance: { create: createQuickAcceptances(board) },
    // Hält nichts: Jede Frage ist ein eigener Lauf, der mit ihrem Aufrufer endet.
    workflowAssistant: { create: createWorkflowAssistants({ files: board.files, runtime: assistant, hasAgent }) },
    // Hält nichts: Jede Frage liest die Bibliothek neu.
    workflowReading: { create: createWorkflowReadings(board) },
    // Hält nichts; geschrieben wird in der Warteschlange des Projekts.
    workflowWriting: { create: createWorkflowWritings({ files: board.files, projectWrites, hasAgent }) },
    // Hält den Laufmonitor: Er tickt, solange die Umgebung offen ist, auch wenn niemand fragt.
    workflowRuns: { fromOpening: true, create: workflowRuns }
  }
}

type ResolverParts = Omit<Parameters<typeof createEnvironmentServices<KernelServices>>[0], 'services'>

export const composeEnvironmentServices = (sources: ServiceSources, parts: ResolverParts) =>
  createEnvironmentServices({ ...parts, services: kernelServices(sources) })
