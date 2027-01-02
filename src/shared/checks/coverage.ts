/** Welche Checks die geänderten Dateien eines Pull Requests abdecken und welche keinen haben (checks/22). Rein. */
import { fitsPattern } from '../path-pattern'
import type { CheckDefinition, RemoteCheck } from './model'

/** So viele Dateien nennt eine Liste höchstens. */
const MOST = 500

export function coverage(checks: readonly (CheckDefinition | RemoteCheck)[], files: readonly string[]) {
  const covered = new Set<string>()
  const found = checks.flatMap(({ name, title, required, pull, covers = [] }) => {
    const mine = files.filter((path) => covers.some((pattern) => fitsPattern(pattern, path)))
    for (const path of mine) covered.add(path)
    if (!mine.length) return []
    return [{ ...{ name, title, required }, ...(pull !== undefined && { pull }), files: mine.slice(0, MOST) }]
  })
  return { checks: found, uncovered: files.filter((path) => !covered.has(path)).slice(0, MOST), total: files.length }
}
