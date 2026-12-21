import * as v from 'valibot'
import { pullRequestSchema, type PullRequest, type PrSnapshot } from '../../shared/pull-requests'
import type { AppData } from '../ports/app-data'

const localSchema = v.object({
  revision: v.number(),
  syncedAt: v.nullable(v.number()),
  login: v.nullable(v.string()),
  order: v.array(v.string()),
  remote: v.array(pullRequestSchema),
  personal: v.record(
    v.string(),
    v.object({
      favorite: v.boolean(),
      sessions: v.optional(v.array(v.string()), []),
      notes: pullRequestSchema.entries.notes,
      approval: v.nullable(v.string()),
      approvedAt: v.nullish(v.number(), null),
      assignments: pullRequestSchema.entries.assignments,
      contextId: v.nullable(v.string()),
      stage: pullRequestSchema.entries.stage
    })
  )
})
export type ProjectState = v.InferOutput<typeof localSchema>
const path = 'extension-data/pull-requests/data.json'
export function loadState(data: AppData, project: string): ProjectState | undefined {
  const read = data.readChecked(path)
  if (!read.ok) return
  const stored = read.value?.[project]
  if (stored === undefined) return { revision: 0, order: [], remote: [], personal: {}, syncedAt: null, login: null }
  const decoded = v.safeParse(localSchema, stored)
  if (decoded.success) return decoded.output
}

export function saveState(data: AppData, project: string, state: ProjectState) {
  let saved = false
  data.update(
    path,
    (raw) => {
      const value = v.safeParse(v.record(v.string(), v.unknown()), raw ?? {})
      if (!value.success) return
      const prev = value.output[project]
      if (prev !== undefined) {
        const decoded = v.safeParse(localSchema, prev)
        if (!decoded.success || decoded.output.revision !== state.revision) return
      }
      saved = true
      return { ...value.output, [project]: { ...state, revision: state.revision + 1 } }
    },
    { onCorrupt: 'preserve' }
  )
  return saved
}

export function reorder(order: string[], ids: string[]) {
  const selected = new Set(ids)
  if (selected.size !== ids.length) return
  let i = 0
  const next = order.map((id) => (selected.has(id) ? ids[i++]! : id))
  return i === ids.length ? next : undefined
}

function linkKey(p: PullRequest) {
  return p.github?.repository ? p.github.repository.toLowerCase() + '#' + p.github.number : undefined
}

export function remember(state: ProjectState, p: PullRequest) {
  const { favorite, approval, notes, contextId, stage } = p
  state.personal[p.id] = {
    favorite,
    approval,
    notes,
    contextId,
    stage,
    sessions: p.sessions ?? [],
    approvedAt: p.approvedAt ?? null,
    assignments: p.assignments ?? []
  }
}

/** Lokale Identität hat Vorrang. Beim Verknüpfen bleibt auch ein bisher nur auf GitHub markierter Stern erhalten. */
export function combine(state: ProjectState, local: PullRequest[]): PullRequest[] {
  const remote = new Map(state.remote.map((p) => [linkKey(p), p]))
  const items = local.map((p) => {
    const key = linkKey(p)
    const linked = key ? remote.get(key) : undefined
    if (!linked) return p
    remote.delete(key)
    const seen = state.personal[linked.id]
    if (seen && !state.personal[p.id]) {
      state.personal[p.id] = { ...seen, contextId: p.contextId, stage: p.stage }
      state.order = state.order.map((id) => (id === linked.id ? p.id : id))
    }
    return { ...p, github: linked.github, merged: p.merged || linked.merged, closed: p.closed || linked.closed }
  })
  for (const p of remote.values()) if (!items.some((x) => x.id === p.id)) items.push(p)
  return items.map((p) => {
    const personal = state.personal[p.id]
    if (!personal) return p
    const { favorite, notes, approval, sessions, approvedAt, assignments = [] } = personal
    return p.local ? { ...p, favorite, notes, approval, sessions, approvedAt, assignments } : { ...p, ...personal }
  })
}

export function snapshot(state: ProjectState, items: PullRequest[], invalid: number, revision: number): PrSnapshot {
  const rank = new Map(state.order.map((id, i) => [id, i]))
  const position = (p: PullRequest) => (p.closed || p.merged ? Infinity : (rank.get(p.id) ?? rank.size))
  items.sort((a, b) => position(a) - position(b))
  return { items, revision, invalid, syncedAt: state.syncedAt, login: state.login }
}
