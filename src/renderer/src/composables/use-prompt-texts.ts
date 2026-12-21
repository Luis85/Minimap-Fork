/**
 * Die wirksamen Prompttexte für Prompts, die die Oberfläche selbst baut (Dokument-Prüfprompt; cli-aufrufe/22): aus
 * dem Vertrag `prompts.texts`, mit den Abweichungen des Nutzers, in der Sprache der Oberfläche.
 */
import type { Language } from '../../../shared/i18n'
import { viewTexts, type PromptTextOf } from '../../../shared/prompts/text-of'
import { api } from '../app/api'

export async function usePromptTexts(language: Language): Promise<PromptTextOf> {
  const { texts } = await api.prompts.texts()
  return viewTexts(texts, language)
}
