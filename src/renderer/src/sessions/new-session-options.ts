/**
 * Die Auswahl im Dialog „Neue Session“: Werte und Beschriftungen. Die Werte
 * gehen so an `claude` (Art C, .scratch/app-rahmen/specs/i18n.md) und hängen nie an der
 * Sprache. Modelle tragen ihren Namen, Berechtigungen einen Namen und eine
 * Zeile Erklärung aus dem Katalog (U11).
 */
import type { Messages } from '../../../shared/i18n'
import { DEFAULT_PROVIDER_ID, GEMINI_MODES, type GeminiMode } from '../../../shared/agent-provider'
import { confirmsProfile } from './native-options'
import {
  efforts,
  modelAliases,
  models,
  permissionModes,
  type ClaudeDefaults,
  type Effort,
  type Model,
  type NewSessionChoices,
  type NewSessionRequest,
  type PermissionMode,
  type SessionModel
} from '../../../shared/new-session'

export interface Option<Value extends string> {
  /** `''` heißt „Standard“: kein Schalter. */
  value: Value | ''
  label: string
  /** Was die Wahl tut, eine Zeile. Nur bei Berechtigungen und Gemini-Modi. */
  explanation?: string | undefined
  /** Nur bei `bypassPermissions`. */
  warning?: string | undefined
}

export interface NewSessionOptions {
  models: Option<Model>[]
  geminiModels: Option<SessionModel>[]
  efforts: Option<Effort>[]
  permissionModes: Option<PermissionMode>[]
  geminiModes: Option<GeminiMode>[]
}

export function newSessionOptions(messages: Messages, defaults: ClaudeDefaults): NewSessionOptions {
  const text = messages.sessionDialogs.newSession
  const list = <Value extends string>(
    values: readonly Value[],
    nameOf: (value: Value) => string,
    standard: string | undefined
  ): Option<Value>[] => {
    // Was die Einstellungen sagen, kann auch ein Wert sein, den der Dialog nicht kennt.
    const known = values.find((value) => value === standard)
    return [
      // „Standard (aktuell Opus)“, nicht „Standard (opus)“ über „opus“ (U11).
      { value: '', label: text.standard(known ? nameOf(known) : standard) },
      ...values.map((value) => ({ value, label: nameOf(value) }))
    ]
  }
  const modeOf = (mode: PermissionMode) => text.permissionModes[mode]
  const geminiModeOf = (mode: GeminiMode) => text.geminiModes[mode]
  return {
    models: list(models, (model) => modelAliases[model].name, defaults.model),
    geminiModels: [{ value: '', label: text.standard(undefined) }],
    efforts: list(efforts, (effort) => effort, defaults.effort),
    permissionModes: list(permissionModes, (mode) => modeOf(mode).name, defaults.permissionMode).map((option) =>
      option.value === ''
        ? option
        : {
            ...option,
            explanation: modeOf(option.value).explanation,
            ...(option.value === 'bypassPermissions' ? { warning: text.bypassWarning } : {})
          }
    ),
    geminiModes: [
      { value: '', label: text.standard(undefined) },
      ...GEMINI_MODES.map((mode) => ({
        value: mode,
        label: geminiModeOf(mode).name,
        explanation: geminiModeOf(mode).explanation
      }))
    ]
  }
}

/** Ob die gemerkte Wahl irgendwo vom Standard abweicht. */
export const differsFromStandard = (choices: NewSessionChoices): boolean =>
  !!(
    choices.folder ||
    (choices.providerId && choices.providerId !== DEFAULT_PROVIDER_ID) ||
    choices.model ||
    choices.effort ||
    choices.permissionMode ||
    choices.mode
  )

/** Die gemerkte Wahl, blass auf der Karte „Neue Session“ (U10): „opus · plan · src/api“. */
export function choiceSummary(choices: NewSessionChoices): string {
  const provider = choices.providerId && choices.providerId !== DEFAULT_PROVIDER_ID ? choices.providerId : undefined
  return [provider, choices.model, choices.mode, choices.effort, choices.permissionMode, choices.folder]
    .filter(Boolean)
    .join(' · ')
}

/**
 * Das Profil, das ein Start im Terminal mitgibt, soweit es eines der Abbildung ist (Q16): bis der Dialog Profile anbietet
 * (Tickets 28, 31), steht hier ihre Vorgabe `full` → `bypassPermissions` bei Claude und `full` → `auto` bei `agy -i`.
 */
function startProfile(request: Pick<NewSessionRequest, 'permissionMode' | 'mode'>): 'full' | undefined {
  return request.permissionMode === 'bypassPermissions' || request.mode === 'auto' ? 'full' : undefined
}

/**
 * Ob ein Start im Terminal erst nach der Bestätigung an Ort und Stelle losgeht (cli-aufrufe/41, Q16): bei jedem Start
 * mit dem Profil `full`. Entscheidet an der Anfrage selbst, so gehen Frage und Start nie auseinander; eine
 * stehengebliebene Wahl des anderen Anbieters fragt nicht, weil die Anfrage sie nicht mitgibt.
 */
export function confirmsStart(request: Pick<NewSessionRequest, 'permissionMode' | 'mode'>): boolean {
  const profile = startProfile(request)
  return !!profile && confirmsProfile(profile)
}

/** Der Name der Wahl, die bestätigt wird: „Alles erlauben“ bei Claude, „Automatisch“ bei Gemini. */
export function confirmationLabel(messages: Messages, providerId: string): string {
  const text = messages.sessionDialogs.newSession
  return providerId === 'gemini' ? text.geminiModes.auto.name : text.permissionModes.bypassPermissions.name
}
