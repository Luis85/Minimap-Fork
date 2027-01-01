/**
 * Die Interaktionsseiten im Hauptprozess (agent-driven-interactions/02): der Controller über dem Speicher mit Doku,
 * Katalog und Prüfungen davor, die Aktivierung je Umgebung und ein kleiner Controller auf dem Buch aus 01 für Tests.
 * Agenten erreichen ihn über die Operationen `interactions.*` des Servers `minimap` (agenten-zugriff/26).
 */
export { agentRefusal } from './app-only'
export { createBookController } from './book-controller'
export { createCatalog } from './catalog'
export { createTemplateLibrary, type TemplateLibrary } from './template-library'
export { createComponentLibrary, type ComponentLibrary } from './component-library'
export { createComponents } from './components'
export { createComponentUses } from './component-uses'
export { createAnswerHolds, type AnswerHolds } from './answer-holds'
export { answersFromComputer, asksUser } from './answer-origin'
export { createDocs } from './docs'
export { createLiveState } from './live-state'
export { createInteractionSettings, interactionAccessOf, type InteractionAccess } from './settings'
export { createPageRetention, pageKeeping, type PageRetentionControl, type RetentionSetting } from './retention'
export { createStoredController, type StoredController } from './stored-controller'
export { createPublication, repeatsInController, type Publication } from './publication'
