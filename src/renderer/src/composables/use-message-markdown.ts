/**
 * Die Steckstelle des App-Rahmens für eine Nachricht als Markdown, etwa die Hinweise eines Updates. Der Rahmen kennt die
 * Vorschau nicht (docs/architecture.md, „Rahmen, gemeinsam, Bereich“); `main.ts` setzt ihre Anzeige ein.
 */
import { inject, type Component, type InjectionKey } from 'vue'

/** Eine Komponente mit der Eigenschaft `source`, dem Markdown der Nachricht. */
export const messageMarkdownKey: InjectionKey<Component> = Symbol('message-markdown')

/** Die eingesetzte Anzeige. Ohne sie, etwa in einer Vorschau, zeigt der Aufrufer den reinen Text. */
export const useMessageMarkdown = (): Component | undefined => inject(messageMarkdownKey, undefined)
