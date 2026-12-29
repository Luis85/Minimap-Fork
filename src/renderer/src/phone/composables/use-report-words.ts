/** Die Wörter eines Berichts. Direkt aus dem Katalog: Das Handy liest Berichte auch ohne die Erweiterung `interactions` am Rechner. */
import { computed } from 'vue'
import { interactions as de } from '../../../../shared/i18n/de/interactions'
import { interactions as en } from '../../../../shared/i18n/en/interactions'
import { currentLanguage } from '../../composables/use-i18n'

const catalog = { de: de.report, en: en.report }
const words = computed(() => catalog[currentLanguage()])

export function useReportWords() {
  return words
}
