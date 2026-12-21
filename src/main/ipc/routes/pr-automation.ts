import type { PullRequest } from '../../../shared/pull-requests'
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
    if (!available(pr)) return refuse('blocked')
    if (!pr.contextId || !pr.branch || !pr.worktree) return refuse('wrongBranch')
    const { contextId, branch, worktree } = pr
    if (!(await active(parts, root, contextId))) return refuse('inactive')
    const checked = await validateCheckout(parts, root, branch, worktree)
    if ('reason' in checked) return checked
    const { head, source } = checked
    return {
      binding: { id, contextId, branch, head },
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

function available(pr?: PullRequest): pr is PullRequest {
  return !!pr?.local && !pr.closed && !pr.merged && !pr.blockers.length
}
async function validateCheckout(parts: PrParts, root: AbsolutePath, branch: string, worktree: string) {
  const folders = await parts.git.nativeFolders.list(root)
  if ('reason' in folders) return refuse('unavailable')
  const source = folders.value.find((item) => item.path === worktree)?.path
  if (!source) return refuse('wrongBranch')
  const checkout = await parts.git.checkout.status(source)
  if ('reason' in checkout) return refuse('unavailable')
  if (checkout.value.conflicts || checkout.value.operation) return refuse('busy')
  return checkedHead(parts, source, branch)
}
async function checkedHead(parts: PrParts, source: AbsolutePath, branch: string) {
  const [current, head] = await Promise.all([parts.git.workflow.currentBranch(source), parts.git.workflow.head(source)])
  if ('reason' in current || 'reason' in head) return refuse('unavailable')
  if (current.value.trim() !== branch || !/^([a-f0-9]{40}|[a-f0-9]{64})$/.test(head.value.trim()))
    return refuse('wrongBranch')
  return { source, head: head.value.trim() }
}

async function active(parts: PrParts, root: AbsolutePath, contextId: string) {
  const context = await parts.workContexts.as({ kind: 'user' }).read(root, contextId)
  return 'value' in context && (context.value.state ?? 'active') === 'active'
}
