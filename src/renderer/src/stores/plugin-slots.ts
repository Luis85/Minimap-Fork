/**
 * Beiträge der Erweiterungen für Stellen außerhalb des Rahmens (erweiterungen/05): Stores, die dem Hauptprozess
 * folgen, Quellen der Suche im Ordner und Verweise unter „Dieser Ordner“ in den Einstellungen. Nur der Rahmen kennt die Renderer-Teile (Zone
 * `renderer-plugins`); er füllt diesen Store im Setup der Umgebung (`providePluginSlots`), die Composables und
 * Komponenten dort lesen ihn. Ohne Erweiterung bleibt er leer.
 */
import { defineStore } from 'pinia'
import { shallowRef } from 'vue'
import type { SearchSource } from '../search/app-search'

export const usePluginSlotsStore = defineStore('plugin-slots', () => {
  /** Je Erweiterung die Fabrik ihrer Stores; `useEnvironmentFollowers` ruft sie im Setup der Umgebung. */
  const followers = shallowRef<readonly (() => readonly { follow(): void }[])[]>([])
  /** Je Erweiterung die Fabrik ihrer Quellen; die Suche ruft sie in ihrem Setup. */
  const searchSources = shallowRef<readonly (() => readonly SearchSource[])[]>([])
  /** Komponenten, je ein Listeneintrag. */
  const folderSettings = shallowRef<readonly object[]>([])
  return { followers, searchSources, folderSettings }
})
