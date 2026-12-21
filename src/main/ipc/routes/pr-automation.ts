import type { AbsolutePath } from '../../../shared/brands'
import type { PrRefusal } from '../../../shared/autopilot/pull-request'
import { relativePath } from '../../../shared/workflow/paths'
import { createPullRequests, type PrParts } from '../../pull-requests'

/** Der Nutzer benennt nur den PR. Der Hauptprozess prüft Arbeitskopie, Kontext und Branch beim Start erneut. */
export function prAutomation(parts: PrParts) {
  const prs = createPullRequests(parts)
  return async function target(root: AbsolutePath, id: string) {
    const result = await prs.list(root)
    if ('reason' in result) return refuse('unavailable')
    const pr = result.value.items.find((p) => p.id === id)
    if (!pr?.local || pr.closed || pr.merged || pr.blockers.length) return refuse('blocked')
    if (!pr.contextId || !pr.branch || !pr.worktree) return refuse('wrongBranch')
    const { contextId, branch, worktree } = pr
    const [context, folders, current, head, checkout] = await Promise.all([
      parts.workContexts.as({ kind: 'user' }).read(root, contextId),
      parts.git.nativeFolders.list(root),
      parts.git.workflow.currentBranch(worktree),
      parts.git.workflow.head(worktree),
      parts.git.checkout.status(worktree)
    ])
    if ('reason' in context || (context.value.state ?? 'active') !== 'active') return refuse('inactive')
    if ('reason' in folders || 'reason' in head || 'reason' in current || 'reason' in checkout)
      return refuse('unavailable')
    const source = folders.value.find((item) => item.path === worktree)?.path
    if (!source || current.value.trim() !== branch || !/^([a-f0-9]{40}|[a-f0-9]{64})$/.test(head.value.trim()))
      return refuse('wrongBranch')
    if (checkout.value.conflicts || checkout.value.operation) return refuse('busy')
    return {
      binding: { id, contextId, branch, head: head.value.trim() },
      paths: pr.tickets,
      async link(session: string) {
        const latest = await prs.list(root)
        if ('reason' in latest) return false
        const currentPr = latest.value.items.find((p) => p.id === id)
        if (!currentPr || currentPr.contextId !== contextId || currentPr.branch !== branch) return false
        const linked = await prs.change(root, latest.value.revision, { kind: 'link-session', id, session })
        return 'value' in linked && !!linked.value.items.find((p) => p.id === id)?.sessions?.includes(session)
      },
      async verify(path: string, hash: string) {
        const entry = relativePath(path)
        if (!entry) return false
        const read = await parts.files.readText(source, entry)
        return 'version' in read && read.version === hash
      }
    }
  }
}

function refuse(reason: PrRefusal['reason']): PrRefusal {
  return { reason }
}
