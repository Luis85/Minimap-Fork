import { onMounted, watch, type ShallowRef } from 'vue'
import { isSettingsGroup, SETTINGS_GROUPS, settingsGroupId, visibleGroup } from '../settings/settings-groups'
import { useSettingsPageStore } from '../stores/settings-page'

/** Ab wo von oben ein Abschnitt als sichtbar gilt: ein Drittel der Höhe des Scrollbereichs. */
const VISIBLE_LINE = 1 / 3

/**
 * Die Abschnitte der Seite „Einstellungen“ (app-rahmen/75): Ein Sprung (`openSettings` mit
 * Gruppe) rollt zum Abschnitt und gibt seinem `h2` den Fokus; beim Rollen merkt der Store,
 * welche Gruppe sichtbar ist, für die Gliederung in der Seitenleiste. `body` ist der
 * Scrollbereich der Seite. Gibt den Zuhörer für sein `scroll` zurück.
 */
export function useSettingsSections(body: Readonly<ShallowRef<HTMLElement | null>>): { onScroll(): void } {
  const store = useSettingsPageStore()

  function sections(): HTMLElement[] {
    return [...(body.value?.querySelectorAll<HTMLElement>('section[data-group]') ?? [])]
  }

  /** Löst einen offenen Sprung ein. */
  function consume(): void {
    const group = store.take()
    const heading = group && body.value?.querySelector<HTMLElement>(`#${settingsGroupId(group)}-heading`)
    if (!heading) return
    heading.closest('section')?.scrollIntoView({ block: 'start' })
    heading.focus({ preventScroll: true })
  }

  function onScroll(): void {
    const scroller = body.value
    if (!scroller) return
    const origin = scroller.getBoundingClientRect().top
    const tops = sections().flatMap((section) => {
      const group = section.dataset['group'] ?? ''
      return isSettingsGroup(group) ? [{ group, top: section.getBoundingClientRect().top - origin }] : []
    })
    const atEnd = scroller.scrollTop > 0 && scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2
    store.visible = visibleGroup(tops, scroller.clientHeight * VISIBLE_LINE, atEnd) ?? store.visible
  }

  onMounted(() => {
    // Ohne Sprung steht die Seite oben.
    if (!store.jump) store.visible = SETTINGS_GROUPS[0]
    consume()
  })
  watch(() => store.jump, consume, { flush: 'post' })

  return { onScroll }
}
