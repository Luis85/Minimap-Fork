/**
 * Die eine Stelle, an der Ticket cli-aufrufe/25 den Reiter „Prompt-Texte“ in Einstellungen › Workflow › Vorlagen
 * einträgt. Fehlt sein Inhalt, bleibt der Reiter ausgeblendet (Q38, Q39); eingetragen, steht er zwischen „Vorlagen“ und
 * „Variablen“, mit Pfeiltasten und `KeepAlive` wie die anderen. Er lädt erst, wenn er zum ersten Mal gewählt wird.
 */
import { defineAsyncComponent, type Component } from 'vue'

export const PROMPT_TEXTS_PANEL: Component | undefined = defineAsyncComponent(
  () => import('../components/workflow/PromptTextsTab.vue')
)
