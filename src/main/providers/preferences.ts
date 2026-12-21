import * as v from 'valibot'
import { isDeepStrictEqual } from 'node:util'
import type { ProviderProfile } from '../ports/provider-profile'
import {
  executableFile,
  globalPreferences,
  sameTarget,
  targets,
  type SavePreferences,
  type executableAction,
  type executableReply,
  type preferencesReply
} from '../../shared/provider-settings'
import type { ProviderTarget } from '../../shared/sessions/provider-target'
import type { ProviderUse } from '../../shared/sessions/provider-policy'
import type { AbsolutePath } from '../../shared/brands'

type Defaults = v.InferOutput<typeof globalPreferences>
type Reply = v.InferOutput<typeof preferencesReply>
export type ResolveExecutable = (
  file?: string
) => Promise<{ value: string } | { reason: 'incompatible' | 'not-installed' }>
const storage = { reason: 'storage' } as const
const invalid = { reason: 'invalid-options' } as const
const canceled = { reason: 'canceled' } as const
function permitted(settings: Defaults, target: Pick<ProviderUse, 'instanceId' | 'kind'>) {
  if (settings.disabled.some((id) => id === target.instanceId)) return false
  return target.kind !== 'terminal' || target.instanceId !== targets.direct.instanceId || settings.direct
}
export function createProviderPreferences(
  data: ProviderProfile,
  fallback: () => ProviderTarget,
  registered: () => ProviderTarget[],
  resolve?: ResolveExecutable
) {
  const known = (target: ProviderTarget) => registered().some((item) => sameTarget(item, target))
  const current = () => data.defaults(fallback)
  function get(root: AbsolutePath): Reply {
    const value = data.load(root, fallback)
    return value ? { value } : storage
  }
  function validTargets({ primary, folder, direct }: SavePreferences) {
    if (!known(primary) || (folder && !known(folder))) return false
    return direct || ![primary, folder].some((target) => target && sameTarget(target, targets.direct))
  }
  function save(root: AbsolutePath, input: SavePreferences): Reply {
    const previous = get(root)
    if ('reason' in previous) return previous
    // Dateiwahl und letzte Auswahl werden separat gespeichert und hier nie überschrieben.
    const { file: _file, last: _last, ...baseline } = previous.value
    const { confirm, expected } = input
    if (!isDeepStrictEqual(expected, baseline)) return { reason: 'stale' }
    if (!validTargets(input)) return invalid
    const disables =
      input.disabled.some((id) => !previous.value.disabled.includes(id)) || (!input.direct && previous.value.direct)
    if (disables && !confirm) return { reason: 'confirm-disable' }
    return data.save(root, input) ?? get(root)
  }
  function remember(root: AbsolutePath, target: ProviderTarget): Reply {
    const settings = get(root)
    if ('reason' in settings || !settings.value.remember) return settings
    if (!known(target) || !permitted(settings.value, target)) return invalid
    return data.remember(root, target) ?? get(root)
  }
  function active(instanceId: string) {
    const settings = current()
    return !!settings && !settings.disabled.some((id) => id === instanceId)
  }
  function enabled(use: ProviderUse) {
    const settings = current()
    return !!settings && permitted(settings, use)
  }
  function codexTerminal(): { enabled: boolean; file?: string } {
    const file = data.executable()
    if (file === undefined) return { enabled: false }
    return { enabled: enabled(targets.direct), ...(file && { file }) }
  }
  // Die Seite benennt nie ein Programm. Nur der lokale Dateidialog darf den Pfad liefern.
  async function executable(
    action: v.InferOutput<typeof executableAction>,
    choose: () => Promise<string | null>,
    live: () => boolean
  ): Promise<v.InferOutput<typeof executableReply>> {
    try {
      if (action === 'reset') return data.setExecutable(undefined) ?? { value: null }
      if (data.executable() === undefined) return storage
      if (!resolve) return { reason: 'unavailable' }
      const selected = action === 'choose' ? await choose() : codexTerminal().file
      if (selected === null || !live()) return canceled
      if (selected !== undefined && !v.is(executableFile, selected)) return { reason: 'incompatible' }
      const result = await resolve(selected)
      if (!live()) return canceled
      if ('reason' in result) return result
      if (!v.is(executableFile, result.value)) return { reason: 'incompatible' }
      return action === 'choose' ? (data.setExecutable(result.value) ?? result) : result
    } catch {
      return { reason: 'unavailable' }
    }
  }
  return { get, save, remember, enabled, active, codexTerminal, executable, registered }
}
export type ProviderPreferencesPort = ReturnType<typeof createProviderPreferences>
