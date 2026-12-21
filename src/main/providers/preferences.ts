import * as v from 'valibot'
import { isDeepStrictEqual } from 'node:util'
import { APP_FILES, type AppData } from '../ports/app-data'
import {
  executableFile,
  globalPreferences,
  preferences,
  sameTarget,
  targets,
  type SavePreferences,
  type executableAction,
  type executableReply,
  type preferencesReply
} from '../../shared/provider-settings'
import type { ProviderTarget } from '../../shared/sessions/provider-offer'
import type { ProviderUse } from '../../shared/sessions/provider-policy'
import type { AbsolutePath } from '../../shared/brands'

type Data = Pick<AppData, 'readChecked' | 'setKey'>
type Defaults = v.InferOutput<typeof globalPreferences>
type Reply = v.InferOutput<typeof preferencesReply>
type Located = { file: string } | { reason: 'program-missing' | 'program-incompatible' }
/**
 * Das Programm von Codex aus der einen Programmsuche (`ProgramLookup` im Startdienst, cli-aufrufe/07): Der gewählte
 * Pfad steht in `cli-calls.json` (`programs.codex`), nicht mehr hier (`file` in `provider-settings.json`).
 */
export interface CodexProgram {
  chosen(): string | undefined
  locate(): Promise<Located>
  choose(file: string): Promise<Located | { reason: 'unsaved' }>
  reset(): Promise<{ saved: true } | { reason: 'unsaved' }>
}
const storage = { reason: 'storage' } as const
const invalid = { reason: 'invalid-options' } as const
const canceled = { reason: 'canceled' } as const
const file = APP_FILES.providerSettings
function permitted(settings: Defaults, target: Pick<ProviderUse, 'instanceId' | 'kind'>) {
  if (settings.disabled.some((id) => id === target.instanceId)) return false
  return target.kind !== 'terminal' || target.instanceId !== targets.direct.instanceId || settings.direct
}
function read(data: Data, name: typeof file | typeof APP_FILES.providerPolicy): Record<string, unknown> | undefined {
  const state = data.readChecked(name)
  return state.ok ? (state.value ?? {}) : undefined
}
function defaults(raw: Record<string, unknown>, fallback: () => ProviderTarget): Defaults | undefined {
  if (raw['defaults'] === undefined) return { primary: fallback(), direct: false, remember: false, disabled: [] }
  const result = v.safeParse(globalPreferences, raw['defaults'])
  if (result.success) return result.output
}

export function createProviderPreferences(
  data: Data,
  fallback: () => ProviderTarget,
  registered: () => ProviderTarget[],
  program?: CodexProgram
) {
  const known = (target: ProviderTarget) => registered().some((item) => sameTarget(item, target))
  const current = () => {
    const raw = read(data, file)
    return raw && defaults(raw, fallback)
  }
  function get(root: AbsolutePath): Reply {
    const raw = read(data, file),
      rules = read(data, APP_FILES.providerPolicy)
    if (!raw || !rules) return storage
    const settings = defaults(raw, fallback)
    if (!settings) return storage
    const parsed = v.safeParse(preferences, {
      ...settings,
      folder: raw['folder:' + root] ?? null,
      last: settings.remember ? (raw['last:' + root] ?? null) : null,
      file: program?.chosen() ?? null,
      policy: rules[root] ?? null
    })
    return parsed.success ? { value: parsed.output } : storage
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
    const { folder, policy, confirm, expected, ...next } = input
    if (!isDeepStrictEqual(expected, baseline)) return { reason: 'stale' }
    if (!validTargets(input)) return invalid
    const disables =
      next.disabled.some((id) => !previous.value.disabled.includes(id)) || (!next.direct && previous.value.direct)
    if (disables && !confirm) return { reason: 'confirm-disable' }
    try {
      data.setKey(file, 'defaults', next)
      data.setKey(file, 'folder:' + root, folder ?? undefined)
      if (!next.remember) data.setKey(file, 'last:' + root, undefined)
      if (JSON.stringify(previous.value.policy) !== JSON.stringify(policy))
        data.setKey(APP_FILES.providerPolicy, root, policy ?? undefined)
      return get(root)
    } catch {
      return storage
    }
  }
  function remember(root: AbsolutePath, target: ProviderTarget): Reply {
    const settings = get(root)
    if ('reason' in settings || !settings.value.remember) return settings
    if (!known(target) || !permitted(settings.value, target)) return invalid
    try {
      data.setKey(file, 'last:' + root, target)
      return get(root)
    } catch {
      return storage
    }
  }
  function active(instanceId: string) {
    const settings = current()
    return !!settings && !settings.disabled.some((id) => id === instanceId)
  }
  function enabled(use: ProviderUse) {
    const settings = current()
    return !!settings && permitted(settings, use)
  }
  function codexTerminal(): { enabled: boolean } {
    return { enabled: enabled(targets.direct) }
  }
  function reply(result: Located | { reason: 'unsaved' }): v.InferOutput<typeof executableReply> {
    if ('file' in result) return v.is(executableFile, result.file) ? { value: result.file } : { reason: 'incompatible' }
    if (result.reason === 'unsaved') return storage
    return { reason: result.reason === 'program-missing' ? 'not-installed' : 'incompatible' }
  }
  // Die Seite benennt nie ein Programm. Nur der lokale Dateidialog darf den Pfad liefern.
  async function executable(
    action: v.InferOutput<typeof executableAction>,
    choose: () => Promise<string | null>,
    live: () => boolean
  ): Promise<v.InferOutput<typeof executableReply>> {
    try {
      if (!read(data, file)) return storage
      if (!program) return { reason: 'unavailable' }
      if (action === 'reset') return 'reason' in (await program.reset()) ? storage : { value: null }
      if (action === 'test') return reply(await program.locate())
      const selected = await choose()
      if (selected === null || !live()) return canceled
      if (!v.is(executableFile, selected)) return { reason: 'incompatible' }
      return reply(await program.choose(selected))
    } catch {
      return { reason: 'unavailable' }
    }
  }
  return { get, save, remember, enabled, active, codexTerminal, executable, registered }
}
export type ProviderPreferencesPort = ReturnType<typeof createProviderPreferences>
