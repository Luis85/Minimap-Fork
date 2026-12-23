/**
 * Reine Logik der Kontenliste (mehrere-konten/06, Entwurf aus mehrere-konten/05): das Wort des Kontozustands, die
 * Kontingentfenster als Text, der vorgeschlagene Ordner und an welches Feld ein Grund gehört.
 */
import type { AccountReason, AccountState } from '../../../shared/accounts/account'
import type { Messages } from '../../../shared/i18n'
import type { QuotaWindow } from '../../../shared/provider-quota'

type Words = Messages['accounts']
type QuotaWords = Messages['providerSettings']['quotaPanel']

/** Uhrzeit, an einem anderen Tag mit Datum: Ein Wochenlimit endet selten heute. */
function timeWord(at: number, now: number, locale: string): string {
  const today = new Date(at).toDateString() === new Date(now).toDateString()
  return new Intl.DateTimeFormat(locale, {
    ...(!today && { day: 'numeric', month: 'short' }),
    hour: '2-digit',
    minute: '2-digit'
  }).format(at)
}

/** Der Kontozustand als Wort; leer, solange ihn niemand gelesen hat. */
export function stateWord(words: Words, state: AccountState | undefined, locale: string, now = Date.now()): string {
  const states = words.states
  switch (state?.kind) {
    case undefined:
      return ''
    case 'limited':
      return state.until === undefined ? states.limitedOpen : states.limited(timeWord(state.until, now, locale))
    case 'duplicate':
      return states.duplicate(state.name)
    case 'signed-in':
    case 'signed-out':
    case 'unreachable':
      return states[state.kind]
  }
}

/** „Wöchentlich“, „5 Stunden“ oder „90 min“. */
export function quotaPeriod(words: QuotaWords, minutes: number): string {
  if (minutes === 10080) return words.weekly
  return minutes % 60 ? words.minutes(minutes) : words.hours(minutes / 60)
}

/** „5 Stunden 42 % · Wöchentlich 18 %“; ein Fenster einer Modellgruppe nennt sie davor. */
export function quotaText(words: QuotaWords, windows: readonly QuotaWindow[], locale: string): string {
  const percent = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 })
  return windows
    .map(({ group, minutes, used }) =>
      [group, quotaPeriod(words, minutes), percent.format(used / 100)].filter(Boolean).join(' ')
    )
    .join(' · ')
}

/** Der vorgeschlagene Ordner eines neuen Kontos (Q2); leer, solange der Name keinen hergibt. */
export function suggestedFolder(name: string): string {
  const slug = name
    .trim()
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '')
  return slug && `~/.claude-${slug}`
}

const FIELDS: Partial<Record<AccountReason, 'name' | 'folder'>> = {
  'invalid-name': 'name',
  'duplicate-name': 'name',
  'folder-not-absolute': 'folder',
  'folder-missing': 'folder',
  'not-a-folder': 'folder',
  'folder-failed': 'folder',
  'duplicate-folder': 'folder'
}

/** Das Feld, an dem der Grund steht; die übrigen gelten für das ganze Formular. */
export const fieldOf = (reason: AccountReason): 'name' | 'folder' | 'form' => FIELDS[reason] ?? 'form'
