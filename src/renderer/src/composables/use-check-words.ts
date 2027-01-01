import { computed } from 'vue'
import { checkDurations as de } from '../../../shared/i18n/de/check-durations'
import { checkDurations as en } from '../../../shared/i18n/en/check-durations'
import { currentLanguage } from './use-i18n'

const catalog = { de, en }
const words = computed(() => catalog[currentLanguage()])

/** Die Texte der Seite der Laufzeiten; im Einstieg steht nur ihr Titel. */
export const useCheckWords = () => words
