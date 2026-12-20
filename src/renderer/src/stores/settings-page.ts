import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { SectionId } from '../settings/settings-sections'

/**
 * Die Seite „Einstellungen“ (app-rahmen/84): welcher Abschnitt gezeigt wird, was im Filter steht, zu welcher Zeile ein
 * Treffer springt und ob der Fokus in den Filter soll (Strg+, bzw. Cmd+,). Gliederung, Auswahlfeld und Seite lesen und
 * setzen den Abschnitt hier; er ist kein Schritt für Zurück und Vor und bleibt für das nächste Öffnen.
 */
export const useSettingsPageStore = defineStore('settings-page', () => {
  const section = ref<SectionId>('general')
  const query = ref('')
  /** Die Zeile (`data-setting`), zu der der letzte Treffer springt; die Seite löst sie einmal ein. */
  const target = ref<{ setting: string }>()
  /** Der Fokus soll in den Filter; der sichtbare Filter löst das einmal ein. */
  const filterFocus = ref(false)

  /** Zeigt einen Abschnitt; mit `setting` springt die Seite zu dieser Zeile und markiert sie kurz. */
  function open(next: SectionId, setting?: string): void {
    section.value = next
    target.value = setting === undefined ? undefined : { setting }
  }

  /** Die offene Zeile, nur einmal. */
  function takeTarget(): string | undefined {
    const setting = target.value?.setting
    target.value = undefined
    return setting
  }

  function requestFilter(): void {
    filterFocus.value = true
  }

  /** Ob der Fokus in den Filter soll, nur einmal. */
  function takeFilter(): boolean {
    const wanted = filterFocus.value
    filterFocus.value = false
    return wanted
  }

  return { section, query, target, filterFocus, open, takeTarget, requestFilter, takeFilter }
})
