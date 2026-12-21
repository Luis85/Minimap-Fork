import type { PullRequest } from '../../../shared/pull-requests'
import type { AbsolutePath } from '../../../shared/brands'
import { effectiveOptions, type PrOptionReply, type PrOptionRequest } from '../../../shared/autopilot/pr-options'
import { readOptions, writeOptions } from '../../autopilot'
import type { PrBatch, PrRefusal } from '../../../shared/autopilot/pull-request'
import { relativePath } from '../../../shared/workflow/paths'
import { createPullRequests, type PrParts } from '../../pull-requests'

/** Der Nutzer benennt nur den PR. Der Hauptprozess prüft Arbeitskopie, Kontext und Branch beim Start erneut. */
export function prAutomation(parts: PrParts) {
  const prs = createPullRequests(parts)
  async function options(root: AbsolutePath, id: string, save?: PrOptionRequest): Promise<PrOptionReply> {
    const project = await parts.workContexts.projectId(root)
    if (!('value' in project)) return { reason: 'unavailable' }
    const result = await prs.list(root)
    const pr = 'value' in result ? result.value.items.find((p) => p.id === id) : undefined
    if (!pr) return { reason: 'unavailable' }
    if (!save) return readOptions(parts.prProfile, project.value, id, pr.contextId)
    if (save.contextId !== pr.contextId || save.id !== id) return { reason: 'stale' }
    return writeOptions(parts.prProfile, project.value, save)
  }
  async function target(root: AbsolutePath, id: string, batch?: PrBatch) {
    const result = await prs.list(root)
    if ('reason' in result) return refuse('unavailable')
    const pr = result.value.items.find((p) => p.id === id)
    if (!available(pr)) return refuse('blocked')
    if (!assigned(pr)) return refuse('wrongBranch')
    const { contextId, branch, worktree } = pr
    if (!(await active(parts, root, contextId))) return refuse('inactive')
    const denied = batch && (await admission(parts, root, batch))
    if (denied) return denied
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
  return { target, options }
}

async function admission(parts: PrParts, root: AbsolutePath, batch: PrBatch) {
  const project = await parts.workContexts.projectId(root)
  if (!('value' in project)) return refuse('unavailable')
  const options = readOptions(parts.prProfile, project.value, batch.binding.id, batch.binding.contextId)
  if (!('value' in options) || options.value.revision !== batch.optionsRevision) return refuse('stale')
  const policy = effectiveOptions(options.value)
  if (policy.mode === 'assisted') return refuse('blocked')
  const limit = policy.mode === 'manual' ? 1 : policy.parallel
  if (batch.tickets.length > limit || (batch.startMinutes ?? 15) > policy.startMinutes) return refuse('capacity')
  return undefined
}

function refuse(reason: PrRefusal['reason']): PrRefusal {
  return { reason }
}

function assigned(pr: PullRequest): pr is PullRequest & { contextId: string; branch: string; worktree: string } {
  return !!pr.contextId && !!pr.branch && !!pr.worktree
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
