/**
 * Die Handler von „Etwas am Board nachschlagen“ (workflow-board/71). Gelesen wird über die Dienste der Umgebung, je
 * Aufrufer ohne Minimaps Datenordner; hier steht nur die Form der Antwort.
 */
import type {
  boardCheckFiles,
  boardCheckRoot,
  boardFeaturePlans,
  boardPlanTemplates,
  boardReviewHistory,
  boardTicketCopy,
  boardTicketImage
} from '../../../shared/agent-api/operations/look-something-up-on-the-board'
import type { EnvironmentServices, KernelServices } from '../../ports/environment-services'
import { callerScope, type OperationHandler } from '../gate'
import { fileImage } from '../images'

export interface BoardLookUpHandlerParts {
  services: EnvironmentServices<Pick<KernelServices, 'boardLookup' | 'images' | 'projectMap'>>
}

export function boardLookUpHandlers({ services }: BoardLookUpHandlerParts) {
  const checkRoot: OperationHandler<typeof boardCheckRoot> = {
    scope: callerScope,
    run: ({ caller, scope: { environment }, input: { root } }) =>
      services.use('boardLookup', { caller, environment }, async (lookup) => ({
        ok: true,
        value: { problem: (await lookup.rootProblem(root)) ?? null }
      }))
  }
  const ticketImage: OperationHandler<typeof boardTicketImage> = {
    scope: callerScope,
    run: ({ caller, scope: { environment }, input: { ticket, src } }) =>
      services.use('images', { caller, environment }, async (images) => {
        const image = await images.read(ticket, src)
        if (image.kind !== 'image') return { reason: image.kind === 'tooLarge' ? 'too-large' : image.kind }
        const { data, folder, mimeType } = image
        const worktree = folder === environment ? null : folder
        return {
          ok: true,
          value: { mimeType, bytes: data.byteLength, worktree },
          images: [fileImage(data, mimeType)]
        }
      })
  }
  const planTemplates: OperationHandler<typeof boardPlanTemplates> = {
    scope: callerScope,
    run: ({ caller, scope: { environment }, input: { origin } }) =>
      services.use('boardLookup', { caller, environment }, async (lookup) => {
        const entries = await lookup.templatePlan(origin)
        return 'reason' in entries ? entries : { ok: true, value: { entries } }
      })
  }
  const checkFiles: OperationHandler<typeof boardCheckFiles> = {
    scope: callerScope,
    run: ({ caller, scope: { environment }, input: { paths } }) =>
      services.use('boardLookup', { caller, environment }, async (lookup) => {
        const found = await lookup.existing(paths)
        // Eine Liste statt eines Objekts: Ein Pfad darf auch heißen wie ein Feld jedes Objekts.
        const files = Object.entries(found).map(([path, exists]) => ({ path, exists }))
        return { ok: true, value: { files } }
      })
  }
  const featurePlans: OperationHandler<typeof boardFeaturePlans> = {
    scope: callerScope,
    run: ({ caller, scope: { environment }, input: { feature } }) =>
      services.use('projectMap', { caller, environment }, async (map) => {
        const plans = await map.plans(feature)
        return 'reason' in plans ? plans : { ok: true, value: plans }
      })
  }
  const reviewHistory: OperationHandler<typeof boardReviewHistory> = {
    scope: callerScope,
    run: ({ caller, scope: { environment } }) =>
      services.use('boardLookup', { caller, environment }, async (lookup) => {
        const history = lookup.reviewHistory()
        return 'reason' in history ? history : { ok: true, value: history }
      })
  }
  const ticketCopy: OperationHandler<typeof boardTicketCopy> = {
    scope: callerScope,
    run: ({ caller, scope: { environment }, input: { ticket } }) =>
      services.use('boardLookup', { caller, environment }, async (lookup) => {
        const copy = await lookup.ticketCopy(ticket)
        return 'reason' in copy ? copy : { ok: true, value: { worktree: copy.worktree ?? null, file: copy.file } }
      })
  }
  return {
    'board.check-root': checkRoot,
    'board.ticket-image': ticketImage,
    'board.plan-templates': planTemplates,
    'board.check-files': checkFiles,
    'board.feature-plans': featurePlans,
    'board.review-history': reviewHistory,
    'board.ticket-copy': ticketCopy
  } as const
}
