/**
 * Die neuen Texte des Reiters „Prompt-Texte“ (cli-aufrufe/24), de und en. Beim Bau (cli-aufrufe/25) ziehen sie in den
 * Katalog `src/shared/i18n/de|en/` unter `workflow.promptTexts` (Name ist Vorschlag); bis dahin liest der Entwurf sie
 * mit `usePromptWords()`, das der Sprache der App folgt. Die Gründe sind die geschlossene Menge `OVERRIDE_REASONS` aus
 * `src/shared/prompts/catalogue.ts` und `unsaved` aus dem Vertrag `prompts.override.set`.
 */
import { computed } from 'vue'
import { currentLanguage } from '@src/renderer/src/composables/use-i18n'

const de = {
  tabs: { templates: 'Vorlagen', prompts: 'Prompt-Texte', variables: 'Variablen' },
  tabsLabel: 'Vorlagen',
  machineScope: 'Dieser Rechner',
  filter: 'Prompttexte filtern',
  noMatch: 'Kein Treffer',
  languages: { de: 'Deutsch', en: 'English' },
  language: 'Sprache des Texts',
  text: 'Text',
  save: 'Speichern',
  discard: 'Verwerfen',
  reset: 'Zurücksetzen',
  locked: 'Gesperrt',
  placeholders: 'Platzhalter',
  parts: 'Gesperrte Teile',
  missing: 'fehlt',
  unknown: 'unbekannt',
  showDefault: 'Vorgabe',
  showNewDefault: 'Neue Vorgabe',
  chars: 'Zeichen',
  states: {
    default: 'Vorgabe',
    overridden: 'geändert',
    'default-changed': 'Vorgabe geändert',
    fixed: 'gesperrt',
    draft: 'Entwurf'
  },
  reasons: {
    empty: 'leer',
    'too-large': 'zu lang',
    'control-character': 'Steuerzeichen',
    'placeholder-missing': 'Platzhalter fehlt',
    'placeholder-unknown': 'Platzhalter unbekannt',
    'locked-part': 'gesperrter Teil geändert',
    unsaved: 'nicht gespeichert'
  },
  groups: {
    block: 'Bausteine',
    turn: 'Agenten-Turn',
    inbox: 'Inbox',
    review: 'Unabhängige Prüfung',
    delivery: 'Umsetzung',
    mail: 'Mail',
    studio: 'Studio',
    assistant: 'Workflow-Assistent',
    commit: 'Commit-Vorschlag',
    'document-review': 'Dokument-Prüfung',
    ollama: 'Ollama',
    claude: 'Claude Code'
  } as Record<string, string>
}

const en: typeof de = {
  tabs: { templates: 'Templates', prompts: 'Prompt texts', variables: 'Variables' },
  tabsLabel: 'Templates',
  machineScope: 'This computer',
  filter: 'Filter prompt texts',
  noMatch: 'No match',
  languages: { de: 'Deutsch', en: 'English' },
  language: 'Language of the text',
  text: 'Text',
  save: 'Save',
  discard: 'Discard',
  reset: 'Reset',
  locked: 'Locked',
  placeholders: 'Placeholders',
  parts: 'Locked parts',
  missing: 'missing',
  unknown: 'unknown',
  showDefault: 'Default',
  showNewDefault: 'New default',
  chars: 'characters',
  states: {
    default: 'Default',
    overridden: 'changed',
    'default-changed': 'Default changed',
    fixed: 'locked',
    draft: 'Draft'
  },
  reasons: {
    empty: 'empty',
    'too-large': 'too long',
    'control-character': 'control character',
    'placeholder-missing': 'placeholder missing',
    'placeholder-unknown': 'unknown placeholder',
    'locked-part': 'locked part changed',
    unsaved: 'not saved'
  },
  groups: {
    block: 'Building blocks',
    turn: 'Agent turn',
    inbox: 'Inbox',
    review: 'Independent review',
    delivery: 'Delivery',
    mail: 'Mail',
    studio: 'Studio',
    assistant: 'Workflow assistant',
    commit: 'Commit suggestion',
    'document-review': 'Document review',
    ollama: 'Ollama',
    claude: 'Claude Code'
  }
}

const WORDS = { de, en }

export type PromptWords = typeof de
export type ReasonWord = keyof PromptWords['reasons']

/** Die Texte des Reiters in der Sprache der App; folgt einem Wechsel. */
export const usePromptWords = () => computed(() => WORDS[currentLanguage()])
