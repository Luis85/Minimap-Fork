import * as v from 'valibot'
import { isSafeRefName } from './git/ref-name'

const reference = v.pipe(v.string(), v.trim(), v.nonEmpty(), v.maxLength(512), v.regex(/^[^\r\n\0]+$/))
export const prDependencySchema = v.union([
  v.object({ op: v.literal('retarget'), base: reference }),
  v.object({ op: v.literal('blockers'), refs: v.pipe(v.array(reference), v.maxLength(200)) })
])
export type PrDependency = v.InferOutput<typeof prDependencySchema>

interface Node {
  id: string
  base: string | null
  branch: string | null
  blockers: string[]
  github: { number: number } | null
}

/** Nur der vom bearbeiteten PR erreichbare Teil zählt. Externe Blocker ohne lokale Zuordnung sind zulässig. */
export function validDependencies(pr: Node, items: readonly Node[], request: PrDependency): boolean {
  if (request.op === 'retarget' && !isSafeRefName(request.base)) return false
  const byBranch = new Map<string, Node | null>()
  const byRef = new Map<string, Node | null>()
  for (const item of items) {
    if (item.branch) byBranch.set(item.branch, byBranch.has(item.branch) ? null : item)
    byRef.set(item.id, byRef.has(item.id) ? null : item)
    if (item.github) {
      const number = '#' + item.github.number
      byRef.set(number, byRef.has(number) ? null : item)
    }
  }
  if (byRef.get(pr.id) === null) return false
  const changed = request.op === 'retarget' ? { ...pr, base: request.base } : { ...pr, blockers: request.refs }
  const pending: [Node, boolean][] = [[changed, false]]
  const active = new Set<string>()
  const done = new Set<string>()
  while (pending.length) {
    const [item, leave] = pending.pop()!
    if (leave) {
      active.delete(item.id)
      done.add(item.id)
      continue
    }
    if (active.has(item.id)) return false
    if (done.has(item.id)) continue
    active.add(item.id)
    pending.push([item, true])
    const next = item.blockers.map((ref) => byRef.get(ref))
    if (item.base) next.push(byBranch.get(item.base))
    for (const dependency of next) {
      if (dependency === null) return false
      if (dependency) pending.push([dependency, false])
    }
  }
  return true
}
