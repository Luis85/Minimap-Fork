import { computed, type Ref } from 'vue'
import { contextView, selectedModel } from '../../../shared/sessions/native-context-usage'
import type { NativeSnapshot } from '../../../shared/sessions/native-session'
import type { Draft } from '../stores/native-chat'
import { currentLocale } from './use-i18n'
import { useSettingsStore } from '../stores/settings'

export function useContextView(snapshot: Ref<NativeSnapshot>, draft: Ref<Pick<Draft, 'options'> | undefined>) {
  const settings = useSettingsStore()
  const view = computed(() =>
    contextView(
      snapshot.value.contextUsage,
      selectedModel(snapshot.value, draft.value?.options?.model),
      settings.values.contextThresholds
    )
  )
  const percent = computed(() => {
    const fraction = view.value.fraction
    if (fraction === undefined) return undefined
    if (fraction > 0 && fraction < 0.01) return '<1%'
    return new Intl.NumberFormat(currentLocale(), { style: 'percent', maximumFractionDigits: 0 }).format(fraction)
  })
  const format = (value: number) => new Intl.NumberFormat(currentLocale()).format(value)
  return { view, percent, format }
}
