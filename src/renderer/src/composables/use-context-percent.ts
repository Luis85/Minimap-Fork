import { computed, type Ref } from 'vue'
import type { NativeSnapshot } from '../../../shared/sessions/native-session'
import { currentLocale } from './use-i18n'
export function useContextPercent(usage: Ref<NativeSnapshot['contextUsage']>) {
  return computed(() => {
    const value = usage.value
    if (!value) return undefined
    const fraction = value.used / value.limit
    if (fraction > 0 && fraction < 0.01) return '<1%'
    return new Intl.NumberFormat(currentLocale(), { style: 'percent', maximumFractionDigits: 0 }).format(fraction)
  })
}
