/** Die Zeilen des Abschnitts „Aktivität“ (remote-control/242). Ohne Wert steht dort „unbekannt“, nie 0. */
import type { remoteText } from '../../../../shared/i18n/remote'
import type { RemoteActivity } from '../../../../shared/remote/about'
import { currentLocale } from '../../composables/use-i18n'

/** Wohin eine Zahl führt: zu den Chats des Gesprächs oder zu den Abos. */
export type DoingsPlace = 'map' | 'events'
/** Die Reiter von „Mehr zum Chat“. */
export type FactsTab = 'state' | 'history' | 'setup'
interface DoingRow {
  name: string
  value: string | undefined
  /** Woraus sich die Zahl zusammensetzt. */
  parts?: string | undefined
  to?: DoingsPlace | undefined
}
interface Words {
  words: ReturnType<typeof remoteText>['about']
  tools: Record<keyof RemoteActivity['tools'], string>
}

export function doingRows(
  { tools, failed, begun, approvals, compactions, wakes }: RemoteActivity,
  subscriptions: number,
  { words: { activity: words }, tools: names }: Words
): DoingRow[] {
  const count = new Intl.NumberFormat(currentLocale())
  const kinds = (['command', 'file', 'read', 'other'] as const).filter((kind) => tools[kind])
  const all = tools.command + tools.file + tools.read + tools.other
  return [
    {
      name: words.tools,
      value: count.format(all),
      // Name und Zahl bleiben in einer Zeile.
      parts: kinds.map((kind) => `${names[kind]}\u00a0${count.format(tools[kind])}`).join(' · ')
    },
    { name: words.failed, value: count.format(failed) },
    // Kein Anbieter meldet sie bisher als solche.
    { name: words.subagents, value: undefined },
    { name: words.begun, value: count.format(begun), to: begun ? 'map' : undefined },
    { name: words.approvals, value: count.format(approvals) },
    { name: words.compactions, value: count.format(compactions) },
    { name: words.subscriptions, value: count.format(subscriptions), to: subscriptions ? 'events' : undefined },
    { name: words.wakes, value: count.format(wakes) }
  ]
}
