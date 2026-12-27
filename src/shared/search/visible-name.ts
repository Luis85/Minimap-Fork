/** Wie die App einen Namen mit Zeichen zeigt, die nicht in ein Terminal dürfen. */
import { UNSAFE_IN_TERMINAL } from '../terminal/shell-quote'

/** Für die Anzeige eines Dateinamens: Solche Zeichen stehen als „�“ da. */
export function visibleName(text: string): string {
  return text.replace(new RegExp(UNSAFE_IN_TERMINAL, 'gu'), '\ufffd')
}
