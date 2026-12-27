/**
 * Der Kern für eine Erweiterung, die nur für Agenten liest (agenten-zugriff/65): Was Inbox, Studio, Assistenten und
 * Interaktionsseiten lesen, geht in Aufträge und Seiten. Minimaps Datenordner liegt darum für jeden ihrer Wege außerhalb,
 * auch wenn das Fenster ihn auslöst.
 */
import { agentView, type KnowsDataFolder } from '../../ports/data-folder'

/** `core` mit allen Feldern, auch später gefüllten; nur seine Dateien sehen aus wie für einen Agenten. */
export function forAgents<C extends { files: KnowsDataFolder }>(core: C): C {
  // Ein Teil, den der Kern noch nicht füllt, ist `undefined` (`core-fields.ts`), auch wenn sein Typ das nicht sagt.
  const files = () => (core.files as KnowsDataFolder | undefined) && agentView(core.files)
  return Object.defineProperties(
    {},
    { ...Object.getOwnPropertyDescriptors(core), files: { enumerable: true, configurable: true, get: files } }
  ) as C
}
