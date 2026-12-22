import { defineStore } from 'pinia'
import { shallowRef } from 'vue'
import type { Language } from '../../../shared/i18n'
import type { PromptTextView } from '../../../shared/prompts/prompt-file'
import { viewTexts, type PromptTextOf } from '../../../shared/prompts/text-of'
import { api } from '../app/api'
import { followOnce } from '../composables/use-followers'

/**
 * Die wirksamen Prompttexte für Vorlagen, die die Oberfläche füllt (cli-aufrufe/23): Bausteine `{{baustein:…}}` in
 * Sitzungsvorlagen nehmen sie, mit den Abweichungen des Nutzers. Gelesen beim ersten Gebrauch aus dem Vertrag
 * `prompts.texts`, neu nach jedem `prompts.changed`; bis dahin oder wenn das Lesen scheitert gelten die Vorgaben.
 * Die Texte sind reaktiv: Eine Vorschau folgt einer Abweichung, die eben ankam.
 */
export const usePromptTextsStore = defineStore('prompt-texts', () => {
  const views = shallowRef<readonly PromptTextView[]>([])

  async function load(): Promise<void> {
    const read = await Promise.resolve()
      .then(() => api.prompts.texts())
      .catch(() => undefined)
    if (read?.texts) views.value = read.texts
  }

  const follow = followOnce(() => {
    void load()
    return [api.prompts.onChanged(() => void load())]
  })

  /** Die Texte in `language`; beim ersten Aufruf beginnt das Lesen. */
  function textsOf(language: Language): PromptTextOf {
    follow()
    return viewTexts(views.value, language)
  }

  /** Alle Sichten beider Sprachen, für den Reiter „Prompt-Texte“ (cli-aufrufe/25); beginnt das Lesen wie `textsOf`. */
  function allViews(): readonly PromptTextView[] {
    follow()
    return views.value
  }

  return { textsOf, allViews, load }
})
