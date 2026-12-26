/** Was ein Agent abonniert hat, in einer Zeile (remote-control/138), mit den Namen der Workflows; ohne Namen der technische. */
import type { RemoteView } from '../../../../shared/remote'
import { eventNameTexts } from '../../../../shared/i18n/event-names'
import { remoteText } from '../../../../shared/i18n/remote'
import { currentLanguage } from '../../composables/use-i18n'

type Item = NonNullable<RemoteView['events']>['items'][number]

export function eventLine({ event = '', where = {}, file }: Item): string {
  if (file !== undefined) return `${remoteText(currentLanguage()).wake.fileChanged} · ${file}`
  const texts = eventNameTexts[currentLanguage()]
  const { label = event, fields } = texts.events[event] ?? {}
  const filters = Object.entries(where).map(([field, value]) => {
    const name = fields?.[field] ?? texts.fields[field] ?? field
    if (typeof value !== 'string') return `${name}: ${texts.prefix(value.prefix)}`
    return texts.values[field]?.[value] ?? `${name}: ${value}`
  })
  return [texts.groups[event.split('.')[0] ?? ''], label, ...filters].filter(Boolean).join(' · ')
}
