/**
 * Der Dienst hinter dem Port „Etwas am Board nachschlagen“ (`ports/board-lookup.ts`, workflow-board/71), je Umgebung. Er
 * hält nichts: Jede Frage liest neu, mit den Dateien, wie der Aufrufer sie sieht.
 */
import { join } from 'node:path'
import type { AbsolutePath } from '../../shared/brands'
import { processLanguage } from '../../shared/i18n/current'
import { builtinTemplates } from '../../shared/workflow/builtin-templates'
import { listedTicket } from '../../shared/workflow/board-folders'
import { listedPath } from '../../shared/workflow/paths'
import type { SessionTemplate, TemplateFileOrigin } from '../../shared/workflow/templates'
import type { BoardLookup } from '../ports/board-lookup'
import { agentView } from '../ports/data-folder'
import type { ServiceViewer, SharedService } from '../ports/environment-services'
import type { Board } from './board'
import { ticketClosedFor } from './closed-ticket'
import { existingEntries } from './entries'
import { localTemplates, workflowConfigOf, type ConfigParts } from './follow'
import { resolveRoot } from './read'
import { planBuiltinTemplates, type TemplateStore } from './templates'
import { copyOfTicket } from './worktree-board'

type BoardLookupParts = ConfigParts &
  Parameters<typeof localTemplates>[0] & {
    board: { state: Pick<Board['state'], 'reviewHistory' | 'worktreesOf' | 'worktreesLooked' | 'followWorktrees'> }
  }

/** Wo Vorlagen dieser Herkunft liegen. */
export const templateStore = (
  parts: Parameters<typeof localTemplates>[0],
  origin: TemplateFileOrigin,
  environmentPath: AbsolutePath
): TemplateStore => (origin === 'repo' ? { origin, environmentPath } : localTemplates(parts))

/**
 * Der Satz, der als Dateien angelegt wird: der eingebaute in der Sprache der
 * App, mit den Texten aus `prompt`, `featurePrompt` und `boardPrompt`, auch
 * wenn es schon andere Datei-Vorlagen gibt (sonst gingen eigene Prompts verloren).
 */
export const seedSet = async (parts: ConfigParts, environment: AbsolutePath): Promise<SessionTemplate[]> =>
  builtinTemplates(processLanguage(), await workflowConfigOf(parts, environment))

/** Ergibt den Dienst je Umgebung. */
export const createBoardLookups =
  (parts: BoardLookupParts) =>
  (environment: AbsolutePath): SharedService<BoardLookup> => ({
    for(viewer: ServiceViewer) {
      const files = agentView(parts.files, viewer)
      return {
        async rootProblem(root) {
          const resolved = await resolveRoot(files, environment, root)
          return 'problem' in resolved ? resolved.problem : undefined
        },
        existing: (paths) => existingEntries(files, environment, paths),
        async templatePlan(origin) {
          const store = templateStore(parts, origin, environment)
          // Der Ordner der lokalen Vorlagen liegt im Datenordner: Schon ob es dort etwas gibt, erfährt nur der Besitzer.
          if (store.origin === 'local' && (await files.dataFolder?.closed(store.root, viewer)))
            return { reason: 'outside-scope' }
          return planBuiltinTemplates(files, store, await seedSet({ ...parts, files }, environment))
        },
        async ticketCopy(ticket) {
          const { state } = parts.board
          const entry = listedPath(ticket)
          if (entry === undefined || entry !== ticket) return { reason: 'not-found' }
          const { root } = await workflowConfigOf({ ...parts, files }, environment)
          if (listedTicket(root, entry) === undefined) return { reason: 'not-found' }
          // Ohne den ersten Blick auf die Worktrees gälte immer der Hauptordner; nur diese Frage braucht sie.
          const worktrees = state.followWorktrees?.(environment)
          try {
            await state.worktreesLooked?.(environment)
            if (await ticketClosedFor(viewer, state, parts.files, environment, entry))
              return { reason: 'outside-scope' }
            const worktree = await copyOfTicket(state, files, environment, entry)
            const folder = worktree ?? environment
            if (worktree === undefined && (await files.kind(folder, entry)) !== 'file') return { reason: 'not-found' }
            return { worktree, file: join(folder, ...entry.split('/')) }
          } finally {
            worktrees?.dispose()
          }
        },
        reviewHistory: () => parts.board.state.reviewHistory?.read(environment) ?? { reason: 'unavailable' }
      }
    }
  })
