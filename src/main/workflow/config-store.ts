/** Merkt sich die Workflow-Einstellungen je Umgebung in einer JSON-Datei. */
import type { AbsolutePath } from '../../shared/brands'
import type { Language } from '../../shared/i18n'
import { messagesFor } from '../../shared/i18n'
import { defaultConfig, normalizeConfig } from '../../shared/workflow/config'
import type { WorkflowConfig } from '../../shared/workflow/model'
import { defaultBoardPrompts, defaultFeaturePrompts, defaultPrompts } from '../../shared/workflow/prompt'
import { Failed } from '../../shared/failure'
import type { BoardConfig } from '../ports/board-config'

/** Was gilt, bis der Nutzer etwas speichert. Spaltennamen und Vorlage folgen der Sprache. */
export function workflowDefaults(language: Language): WorkflowConfig {
  return defaultConfig(
    messagesFor(language).workflow.defaultColumns,
    defaultPrompts[language],
    defaultFeaturePrompts[language],
    defaultBoardPrompts[language]
  )
}

/**
 * Ohne gespeicherten oder lesbaren Eintrag gilt die Vorgabe. Von Hand Geändertes wird geprüft. `entry` ist der Eintrag, aus
 * dem `config` entstand, wie er in der Datei steht; `unread`: Die Datei ließ sich nicht lesen, `config` ist nur die Vorgabe.
 */
export function workflowConfig(
  data: BoardConfig,
  environmentPath: AbsolutePath,
  language: Language
): { config: WorkflowConfig; entry: unknown; unread?: true } {
  const defaults = workflowDefaults(language)
  const read = data.read(environmentPath, defaults)
  return 'reason' in read
    ? { config: defaults, entry: undefined, unread: true }
    : { config: read.value, entry: read.entry }
}

/**
 * Speichert die geprüfte Konfiguration. Schlüssel des bisherigen Eintrags,
 * die die App nicht kennt, bleiben dahinter stehen, auch in den Einträgen von
 * `epics` (workflow-board/48); zurück kommt nur die geprüfte Konfiguration.
 * Mit `holds` nur über einen Eintrag, den es annimmt, geprüft im selben Zug; sonst `changed` (workflow-board/95).
 */
export function saveWorkflowConfig(
  data: BoardConfig,
  environmentPath: AbsolutePath,
  config: WorkflowConfig,
  language: Language
): WorkflowConfig
export function saveWorkflowConfig(
  data: BoardConfig,
  environmentPath: AbsolutePath,
  config: WorkflowConfig,
  language: Language,
  holds: (entry: unknown) => boolean
): WorkflowConfig | { reason: 'changed' }
export function saveWorkflowConfig(
  data: BoardConfig,
  environmentPath: AbsolutePath,
  config: WorkflowConfig,
  language: Language,
  holds?: (entry: unknown) => boolean
): WorkflowConfig | { reason: 'changed' } {
  const next = normalizeConfig(config, workflowDefaults(language))
  const refused = data.save(environmentPath, next, holds)
  if (refused?.reason === 'changed') return { reason: 'changed' }
  if (refused) throw new Failed('unexpected')
  return next
}
