/**
 * Die wirksamen Prompttexte, frisch aus `userData/prompts.json` gelesen (cli-aufrufe/23): für Wege, die den Dienst
 * `createPrompts` im Zusammenbau nicht bekommen, etwa den Start ohne Klick des Autopiloten. Ohne Zwischenspeicher, darum
 * nie veraltet; liest einmal je Aufruf. Ist die Datei nicht lesbar, kaputt oder von einer neueren Fassung, gelten die
 * Vorgaben; ungültige Einträge fallen einzeln auf die Vorgabe. Das Protokoll (`prompts.invalid`) schreibt der Dienst.
 */
import type { Language } from '../../shared/i18n'
import { PROMPT_CATALOGUE, type PromptCatalogue } from '../../shared/prompts/catalogue'
import { effectivePromptText, readPromptFile } from '../../shared/prompts/prompt-file'
import { withBlocks, type PromptTextOf } from '../../shared/prompts/text-of'
import { APP_FILES, type AppData } from '../ports/app-data'

export function readPromptTexts(
  appData: Pick<AppData, 'readChecked'>,
  language: Language,
  catalogue: PromptCatalogue = PROMPT_CATALOGUE
): PromptTextOf {
  const stored = appData.readChecked(APP_FILES.prompts)
  const overrides = stored.ok ? readPromptFile(stored.value, catalogue).overrides : {}
  return withBlocks((id) => effectivePromptText(catalogue, overrides, id, language))
}
