import { computed, ref, provide, watch, type InjectionKey } from 'vue'
import type { SessionId } from '../../../shared/brands'
import { useSettingsStore } from '../stores/settings'
import { useRightSidebarStore } from '../stores/right-sidebar'

export type Companion = 'preview' | 'changes' | 'team' | 'plan'
export const deskKey: InjectionKey<{ show: (id: Companion | 'terminal', trigger?: HTMLElement | null) => void }> =
  Symbol()
export function useNativeDesk(id: SessionId, cwd: () => string | undefined, hasPlan: () => boolean) {
  const settings = useSettingsStore()
  const side = useRightSidebarStore()
  const selected = ref<Companion>()
  const visited = ref<Companion[]>([])
  const collapsed = ref(false)
  let touched = false
  let trigger: HTMLElement | undefined
  function choose(value: Companion | undefined) {
    if (selected.value === 'preview') visited.value = visited.value.filter((k) => k !== 'preview')
    selected.value = value
    if (value && !visited.value.includes(value)) visited.value.push(value)
    collapsed.value = false
  }
  watch(
    () => settings.values.nativeCompanions?.[id],
    (value) => {
      if (!touched && value) choose(value)
    },
    { immediate: true }
  )
  function save(value?: Companion) {
    touched = true
    const entries = { ...settings.values.nativeCompanions }
    delete entries[id]
    if (value) entries[id] = value
    settings.set('nativeCompanions', Object.fromEntries(Object.entries(entries).slice(-200)))
  }
  function show(value: Companion | 'terminal', button?: HTMLElement | null) {
    if (value === 'terminal') {
      side.createChatShell(cwd())
      return
    }
    if (button) trigger = button
    choose(value)
    save(value)
  }
  function close(value: Companion) {
    visited.value = visited.value.filter((item) => item !== value)
    if (selected.value !== value) return
    const last = visited.value.at(-1)
    choose(last)
    save(last)
    trigger?.focus({ preventScroll: true })
  }
  const active = computed(() => (selected.value === 'plan' && !hasPlan() ? undefined : selected.value))
  provide(deskKey, { show })
  return { active, collapsed, visited, show, close }
}
