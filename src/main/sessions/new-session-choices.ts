import type { AbsolutePath } from '../../shared/brands'
import type { NewSessionChoices } from '../../shared/new-session'
import { resolveFolder } from '../environment'
import { toChoices, type SessionChoices } from '../ports/session-choices'
import type { EnvironmentFiles } from '../ports/environment-files'
export { toChoices }

/** Ohne gemerkten Eintrag steht überall „Standard“. */
export function rememberedChoices(data: SessionChoices, environmentPath: AbsolutePath): NewSessionChoices {
  const read = data.load(environmentPath)
  const choices = 'reason' in read ? toChoices(undefined) : read.value
  // Auch beim Lesen: Die Datei lässt sich von Hand ändern.
  return choices.permissionMode === 'bypassPermissions' ? { ...choices, permissionMode: undefined } : choices
}

/**
 * `bypassPermissions` gilt nur für den einen Start. Gemerkt bleibt dann der
 * Modus von vorher, sonst fiele der Schnellstart auf „Standard“ zurück.
 */
export function rememberChoices(data: SessionChoices, environmentPath: AbsolutePath, choices: NewSessionChoices) {
  const next = toChoices(choices)
  if (next.permissionMode === 'bypassPermissions') {
    const previous = data.load(environmentPath)
    if ('reason' in previous) return previous
    const mode = previous.value.permissionMode
    next.permissionMode = mode === 'bypassPermissions' ? undefined : mode
  }
  return data.save(environmentPath, next)
}

/** „Zurücksetzen“ im Dialog: Ab jetzt gilt überall wieder „Standard“ (U10). */
export function forgetChoices(data: SessionChoices, environmentPath: AbsolutePath) {
  return data.save(environmentPath, undefined)
}

/**
 * Womit Schnellstart und Dialog beginnen. Fehlt der gemerkte Startordner
 * inzwischen, gilt die Umgebung.
 */
export async function startChoices(
  data: SessionChoices,
  files: EnvironmentFiles,
  environmentPath: AbsolutePath
): Promise<NewSessionChoices> {
  const choices = rememberedChoices(data, environmentPath)
  const folderExists = await resolveFolder(files, environmentPath, choices.folder)
  return folderExists ? choices : { ...choices, folder: '' }
}
