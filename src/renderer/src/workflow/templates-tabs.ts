/**
 * Reiter und Anker in Einstellungen › Workflow › Vorlagen (cli-aufrufe/38, Q13, Q38, Q40), ohne Abhängigkeiten: Den
 * Store der Seite lädt das Fenster früh, das Verzeichnis der Variablen erst mit dem Abschnitt.
 */

/** Die Reiter des Abschnitts. */
export type TemplatesTab = 'templates' | 'prompts' | 'variables'

/** Die Reiter in ihrer Folge; „Prompt-Texte“ nur, wenn sein Inhalt eingetragen ist (bis cli-aufrufe/25 nicht). */
export const templatesTabs = (prompts: boolean): TemplatesTab[] =>
  prompts ? ['templates', 'prompts', 'variables'] : ['templates', 'variables']

/** Der Anker eines Eintrags im Katalog: `id` und `data-setting`, Ziel von `page.open('workflow-templates', …)` (Q40). */
export const VARIABLE_ANCHOR = 'variable-'
export const anchorOf = (id: string): string => `${VARIABLE_ANCHOR}${id}`
