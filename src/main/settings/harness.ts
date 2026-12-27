/** Weder der Projektordner noch ein Agent darf Grenzen oder Schwärzmuster im Profil ändern (E133, E153). */
import type { AbsolutePath } from '../../shared/brands'
import { sameJson } from '../../shared/interactions/canonical-json'
import { stricterLimits, type HarnessRules } from '../../shared/sessions/harness-rules'
import type { HarnessChange, HarnessValues } from '../../shared/sessions/harness-settings'
import type { WindowConnection } from '../ports/connection'
import type { CoreSettingsLayer } from './moves'

const keys = {
  all: 'core.harnessLimits',
  folder: 'core.harnessFolderLimits',
  patterns: 'core.harnessPatterns'
} as const

export function harnessSettingsIn(layer: Pick<CoreSettingsLayer, 'current' | 'setNow'>) {
  function read(root?: AbsolutePath): HarnessValues {
    return {
      all: layer.current(keys.all),
      ...(root && { folder: layer.current(keys.folder, root) }),
      patterns: layer.current(keys.patterns)
    }
  }

  function rules(root: AbsolutePath): HarnessRules {
    const blocked = { limits: {}, patterns: undefined }
    try {
      const { all, folder, patterns } = read(root)
      return all && folder && patterns ? { limits: stricterLimits(all, folder), patterns } : blocked
    } catch {
      return blocked
    }
  }

  function save(change: HarnessChange, caller: WindowConnection, root?: AbsolutePath) {
    const { scope, value, seen } = change
    if (scope === 'folder' && !root) return { reason: 'no-folder' } as const
    if (!sameJson(read(root)[scope], seen)) return { reason: 'stale' } as const
    const saved = layer.setNow(keys[scope], value, { caller, folder: scope === 'folder' ? root : undefined })
    return 'reason' in saved ? ({ reason: 'failed' } as const) : ({ ok: true } as const)
  }
  return { read, rules, save }
}
