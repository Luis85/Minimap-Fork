import * as v from 'valibot'
import type { AbsolutePath } from '../../shared/brands'
import { providerId } from '../../shared/sessions/native-values'
import { columnOf, isReviewColumn, isOpenWork } from '../../shared/workflow/board'
import type { Ticket, WorkflowConfig } from '../../shared/workflow/model'
import { independentReport, type IndependentState } from '../../shared/workflow/independent-review'
import { APP_FILES, type AppData } from '../ports/app-data'
import type { NativeSessions } from '../sessions'

type Material = { brief: string; head: string; revision: string }
interface Parts {
  appData: AppData
  finding?: (root: AbsolutePath, path: string) => void
  review: NativeSessions['review']
  material: (root: AbsolutePath, ticket: Ticket) => Promise<Material | undefined>
  notify: (root: AbsolutePath, path: string) => void
}
const file = APP_FILES.independentReviews
const key = (root: string, path: string) => JSON.stringify([root, path])
const stored = v.object({
  head: v.string(),
  revision: v.string(),
  hash: v.string(),
  report: v.nullable(independentReport)
})
const claude = v.parse(providerId, 'claude')
const empty = { state: 'idle', head: null, report: null } as const

function phase(item: Ticket, config: WorkflowConfig) {
  if (!isOpenWork(item) || !['task', 'bug'].includes(item.type)) return
  const col = columnOf(item, config)
  if (isReviewColumn(col, config)) return 'review'
  if (col === config.mapping.claimed || col === config.sessionTarget) return 'build'
  return
}

export function createAutomaticReview({ appData, review, material, notify, finding }: Parts) {
  const last = new Map<AbsolutePath, Map<string, Ticket>>()
  const running = new Map<string, AbortController>()
  const revisions = new Map<string, string>()
  const failed = new Set<string>()
  const enabled = (root: AbsolutePath) => {
    const data = appData.readChecked(file)
    return data.ok && data.value?.[root] === true
  }
  function set(root: AbsolutePath, on: boolean) {
    if (!on) for (const path of last.get(root)?.keys() ?? []) running.get(key(root, path))?.abort()
    try {
      if (!appData.readChecked(file).ok) return false
      appData.setKey(file, root, on)
      notify(root, '')
      return enabled(root) === on
    } catch {
      return false
    }
  }

  async function read(root: AbsolutePath, path: string, expectedHash?: string): Promise<IndependentState> {
    const id = key(root, path)
    const state = { ...empty, enabled: enabled(root) }
    if (running.has(id)) return { ...state, state: 'running' }
    const data = appData.readChecked(file)
    if (!data.ok || failed.has(id)) return { ...state, state: 'unavailable' }
    const saved = v.safeParse(stored, data.value?.[id])
    if (!saved.success) return state
    const { head, hash, revision, report } = saved.output
    if (expectedHash !== undefined && hash !== expectedHash) return { ...state, state: 'stale' }
    if (!report || report.revision !== revision) return { ...state, head, state: 'incomplete' }
    const current = last.get(root)?.get(path)
    const live = current?.hash === hash && (await material(root, current))?.revision === revision
    return { ...state, head, report, state: !live ? 'stale' : report.unchecked.length ? 'incomplete' : 'complete' }
  }

  function reserve(root: AbsolutePath, item: Ticket, { head, revision }: Material) {
    const claim = JSON.stringify([root, item.path, revision])
    const data = appData.readChecked(file)
    if (!data.ok || data.value?.[claim]) return false
    // Vor dem Start dauerhaft reservieren, auch wenn die App während der Prüfung endet.
    appData.setKey(file, claim, true)
    appData.setKey(file, key(root, item.path), { head, revision, hash: item.hash, report: null })
    return true
  }
  async function run(root: AbsolutePath, item: Ticket) {
    const id = key(root, item.path)
    if (running.has(id)) return
    const controller = new AbortController()
    running.set(id, controller)
    failed.delete(id)
    const { signal } = controller
    const allowed = () => !signal.aborted && enabled(root) && last.get(root)?.get(item.path)?.hash === item.hash
    try {
      const input = await material(root, item)
      if (!input || !allowed()) {
        failed.add(id)
        return
      }
      const { brief, revision, head } = input
      if (!reserve(root, item, input)) return
      revisions.set(id, revision)
      notify(root, item.path)
      const result = await review(root, {
        providerId: claude,
        model: 'default',
        brief,
        revision,
        reads: [],
        signal,
        allowed
      })
      if ('reason' in result || result.value.revision !== revision || !allowed()) return
      const current = await material(root, item)
      if (!allowed() || current?.revision !== revision) return
      appData.setKey(file, id, { head, revision, hash: item.hash, report: result.value })
      if (result.value.verdict.verdict === 'return') finding?.(root, item.path)
    } catch {
      failed.add(id)
    } finally {
      running.delete(id)
      revisions.delete(id)
      notify(root, item.path)
    }
  }

  async function observe(root: AbsolutePath, tickets: Ticket[], config: WorkflowConfig) {
    const before = last.get(root)
    const current = new Map<string, Ticket>(tickets.map((item) => [item.path, item]))
    last.set(root, current)
    if (!before) return
    const work = []
    for (const [path, previous] of before) {
      const item = current.get(path)
      if (item?.hash !== previous.hash || item?.worktree !== previous.worktree) running.get(key(root, path))?.abort()
      if (item && phase(previous, config) === 'build' && phase(item, config) === 'review' && enabled(root))
        work.push(run(root, item))
    }
    await Promise.all(work)
  }
  function recheck(root: AbsolutePath) {
    for (const [path, item] of last.get(root) ?? []) {
      const id = key(root, path)
      const controller = running.get(id)
      const revision = revisions.get(id)
      if (!controller || !revision) continue
      void material(root, item)
        .then((current) => {
          if (current?.revision !== revision) controller.abort()
        })
        .catch(() => controller.abort())
    }
    notify(root, '')
  }
  function dispose() {
    for (const run of running.values()) run.abort()
    last.clear()
  }
  return { read, set, observe, recheck, dispose }
}
