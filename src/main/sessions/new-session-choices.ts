/** Merkt sich in einer JSON-Datei je Umgebung die Wahl aus dem Dialog. */
import type { AbsolutePath } from '../../shared/brands'
import * as v from 'valibot'
import { agentProviderIdSchema, resolveProviderId } from '../../shared/agent-provider'
import { offersStartProfile, profileOfMode } from '../../shared/cli-calls/start-profiles'
import { efforts, sessionModelSchema, type NewSessionChoices } from '../../shared/new-session'
import { resolveFolder } from '../environment'
import { asObject, isRecord } from '../../shared/util/as-object'
import { orUndefined } from '../../shared/util/lenient'
import { APP_FILES, type AppData } from '../ports/app-data'
import type { EnvironmentFiles } from '../ports/environment-files'

/** Nach dem Pfad der Umgebung. */
const readAll = (data: AppData): Record<string, unknown> => asObject(data.read(APP_FILES.newSession))

const choicesSchema = v.object({
  folder: v.optional(v.fallback(v.string(), ''), ''),
  providerId: orUndefined(agentProviderIdSchema),
  model: orUndefined(sessionModelSchema),
  effort: orUndefined(v.picklist(efforts))
})

/**
 * Das Profil (cli-aufrufe/31): `profile`, sonst aus dem alten Wort (`permissionMode` bei Claude, `mode` bei Gemini)
 * nach der Vorgabe der Abbildung; nur eines, das der Start des Anbieters anbietet.
 */
function storedProfile(value: Record<string, unknown>) {
  const providerId = resolveProviderId(value['providerId'])
  const old = providerId === 'gemini' ? value['mode'] : value['permissionMode']
  const profile = value['profile'] ?? profileOfMode(providerId, old)
  return offersStartProfile(providerId, profile) ? profile : undefined
}

/** Übernimmt nur, was der Dialog auch anbietet; alte Einträge mit den Wörtern der CLIs bleiben lesbar. */
export function toChoices(value: unknown): NewSessionChoices {
  const record = isRecord(value) ? value : {}
  const choices: NewSessionChoices = v.parse(choicesSchema, record)
  const profile = storedProfile(record)
  return profile ? { ...choices, profile } : choices
}

/** Ohne gemerkten Eintrag steht überall „Standard“; `full` liest sie nie, die Datei lässt sich von Hand ändern. */
export function rememberedChoices(data: AppData, environmentPath: AbsolutePath): NewSessionChoices {
  const { profile, ...choices } = toChoices(readAll(data)[environmentPath])
  return profile && profile !== 'full' ? { ...choices, profile } : choices
}

/**
 * `full` gilt nur für den einen Start (bei Claude wie bei Gemini, Q11). Gemerkt bleibt dann das Profil von vorher,
 * sonst fiele der Schnellstart auf „Standard“ zurück.
 */
export function rememberChoices(data: AppData, environmentPath: AbsolutePath, choices: NewSessionChoices): void {
  const kept = choices.profile === 'full' ? rememberedChoices(data, environmentPath).profile : choices.profile
  data.setKey(APP_FILES.newSession, environmentPath, toChoices({ ...choices, profile: kept }))
}

/** „Zurücksetzen“ im Dialog: Ab jetzt gilt überall wieder „Standard“ (U10). */
export function forgetChoices(data: AppData, environmentPath: AbsolutePath): void {
  if (!(environmentPath in readAll(data))) return
  data.setKey(APP_FILES.newSession, environmentPath, undefined)
}

/**
 * Womit Schnellstart und Dialog beginnen. Fehlt der gemerkte Startordner
 * inzwischen, gilt die Umgebung.
 */
export async function startChoices(
  data: AppData,
  files: EnvironmentFiles,
  environmentPath: AbsolutePath
): Promise<NewSessionChoices> {
  const choices = rememberedChoices(data, environmentPath)
  const folderExists = await resolveFolder(files, environmentPath, choices.folder)
  return folderExists ? choices : { ...choices, folder: '' }
}
