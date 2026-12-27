/** Warum eine Akte beschädigt ist und was sie verhindert, in Worten (native-pull-requests/29). */
import type { pullRequestMessages } from '../../../shared/i18n/pull-requests'
import type { PrDamage } from '../../../shared/pull-requests'

type DamageTexts = (typeof pullRequestMessages)['de']['pullRequests']['damage']

/** Art und Ort des Fehlers, etwa „Schlüssel im Kopf doppelt, gemeldet in Zeile 4“. */
export function damageReason({ kind, line, field }: PrDamage, words: DamageTexts): string {
  const reason = words.reasons[kind] + (field ? ` (${field})` : '')
  return line === undefined ? reason : `${reason}, ${words.line(line)}`
}

/** Warum neben dieser Akte für denselben Branch kein zweiter Pull Request entsteht (E298), mit Datei und Grund. */
export function notCreatedText(damage: PrDamage, words: DamageTexts): string {
  const { kind, file, folder } = damage
  // Eine zu neue Fassung ist kein Schaden: Zu reparieren gibt es nichts.
  const { notCreated } = kind === 'newer-version' ? words.newer : words
  return notCreated(folder ? `${file} · ${folder}` : file, damageReason(damage, words))
}
