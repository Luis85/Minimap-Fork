/**
 * Die gespeicherten Stufen aus `agentApiAccess` je Halter und Ordner (agenten-zugriff/45). Steht ein Ordner von Hand in zwei
 * Schreibweisen in der Einstellung, gilt überall dieselbe Regel, die höhere Stufe: im Register, in „Vorab erteilt“, am
 * Terminal und im Journal der Erteilungen. Rein.
 */
import * as v from 'valibot'
import type { AbsolutePath } from '../brands'
import { sameFolderKey, type PathPlatform } from '../path-containment'
import { covers, type AccessLevel } from './access'
import { holderFromKey } from './caller'
import { grantFolderSchema, holdingKey, type HeldLevel, type StoredLevels } from './grant-journal'

/** Vorab erteilte Zugriffe, wie die Einstellung `agentApiAccess` sie hält: Umgebung → Halter → Stufe. */
export type PreGrantedAccess = Readonly<Record<string, Readonly<Record<string, AccessLevel>>>>

/** Je Halter und Ordner (`holdingKey`) die Stufe, die gilt, auch „Aus“; was kein Halter oder Ordner ist, fehlt. */
export function storedLevels(access: PreGrantedAccess, platform: PathPlatform): StoredLevels {
  const levels = new Map<string, HeldLevel<AccessLevel>>()
  for (const [folder, byHolder] of Object.entries(access)) {
    const environment = v.safeParse(grantFolderSchema, folder)
    if (!environment.success) continue
    for (const [holder, level] of Object.entries(byHolder)) {
      if (!holderFromKey(holder)) continue
      const one = { holder, environment: environment.output, level }
      const key = holdingKey(one, platform)
      const same = levels.get(key)
      if (!same || !covers(same.level, level)) levels.set(key, one)
    }
  }
  return levels
}

/** Gibt oder hebt `level` etwas gegenüber dem, was gilt? Kein Eintrag gibt so wenig wie „Aus“. */
export const isGain = (level: AccessLevel, held: AccessLevel | undefined): boolean => !covers(held ?? 'off', level)

const sameLevels = (one: StoredLevels, other: StoredLevels): boolean =>
  one.size === other.size && [...one].every(([key, { level }]) => other.get(key)?.level === level)

/**
 * `next` ohne das, was es gegenüber `held` neu gibt oder hebt: Dort bleibt, was galt. Jedes Ende und jede Senkung darin
 * bleibt. Nimmt es nichts, ist es `held` selbst. Ein Ordner, in dem nichts bleibt, behält einen leeren Eintrag, wenn dort
 * etwas galt oder er schon leer war: Ohne ihn erbte ein Worktree wieder von seinem Hauptordner (app-rahmen/133).
 */
export function withoutGains(next: PreGrantedAccess, held: PreGrantedAccess, platform: PathPlatform): PreGrantedAccess {
  const before = storedLevels(held, platform)
  const keptIn = (folder: string, byHolder: PreGrantedAccess[string]) =>
    Object.entries(byHolder).flatMap(([holder, level]) => {
      const now = before.get(holdingKey({ holder, environment: folder as AbsolutePath }, platform))?.level
      const stays = isGain(level, now) ? now : level
      return stays ? [[holder, stays] as const] : []
    })
  const folders = new Set([...before.values()].map(({ environment }) => sameFolderKey(environment, platform)))
  const kept = Object.fromEntries(
    Object.entries(next).flatMap(([folder, byHolder]) => {
      const levels = keptIn(folder, byHolder)
      const isKept =
        levels.length > 0 || Object.keys(byHolder).length === 0 || folders.has(sameFolderKey(folder, platform))
      return isKept ? [[folder, Object.fromEntries(levels)] as const] : []
    })
  )
  return sameLevels(storedLevels(kept, platform), before) ? held : kept
}
