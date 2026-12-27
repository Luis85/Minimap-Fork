/**
 * Minimaps Datenordner bleibt für alle außer dem Besitzer zu (agenten-zugriff/65). Hier steht die Entscheidung; wer
 * Dateien weitergibt, fragt sie über `agentView` und den Port `ports/data-folder.ts`.
 */
export { createDataFolder } from './rule'
export { closedEvents } from './events'
