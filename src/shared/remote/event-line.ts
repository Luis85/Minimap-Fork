/**
 * Ereignisse beim Wecken in Worten (remote-control/138, 233, 235), mit den Namen der Workflows: was ein Agent abonniert
 * hat, die Frage davor und was den Chat weckte. Ohne Namen steht der technische da.
 */
import type { Language } from '../i18n'
import { eventNameTexts } from '../i18n/event-names'
import { remoteText } from '../i18n/remote'
import { branchOf } from '../workflows/required-filter'
import { linkName, type LinkRef } from '../sessions/chat-links'
import type { WokenBy } from '../sessions/woken-by'
import type { RemoteView } from './index'

type Subscribed = Pick<
  NonNullable<RemoteView['events']>['items'][number],
  'event' | 'where' | 'file' | 'links' | 'only' | 'hears'
>

/** Ein Wert vom Agenten steht in einer Zeile und kann seine Anführungszeichen nicht selbst schließen. */
const plain = (value: string): string => value.replace(/[\s\p{Cc}\u2028\u2029]+/gu, ' ').replace(/["„“”]/g, "'")

function nameOf(event: string, language: Language): { group: string | undefined; label: string } {
  const texts = eventNameTexts[language]
  return { group: texts.groups[event.split('.')[0] ?? ''], label: texts.events[event]?.label ?? event }
}

function filtersOf({ event = '', where = {} }: Subscribed, language: Language): string[] {
  const texts = eventNameTexts[language]
  return Object.entries(where).map(([field, value]) => {
    const name = texts.events[event]?.fields?.[field] ?? texts.fields[field] ?? field
    if (typeof value !== 'string') return `${name}: ${texts.prefix(value.prefix)}`
    return texts.values[field]?.[value] ?? `${name}: ${value}`
  })
}

const linkOf = (link: LinkRef, language: Language): string =>
  linkName(remoteText(language).linked.kinds[link.kind], link)

/** Die Frage vor einem Abo auf Verknüpfungen (239): je Ziel eine Zeile mit allem, was wecken wird. */
export function linksQuestion(
  links: 'all' | LinkRef,
  heard: readonly (LinkRef & { events: readonly { event: string }[] })[],
  language: Language
): string {
  const { ask } = remoteText(language).wake
  const rows = heard.map((link) => {
    const labels = new Set(link.events.map(({ event }) => nameOf(event, language).label))
    return `${plain(linkOf(link, language))}: ${[...labels].join(', ')}`
  })
  return [links === 'all' ? ask.allLinks : ask.oneLink, ...rows].join('\n')
}

/** Ein Abo in einer Zeile. */
export function eventLine(item: Subscribed, language: Language): string {
  if (item.file !== undefined) return `${remoteText(language).wake.fileChanged} · ${item.file}`
  if (item.links !== undefined) {
    const { links, only = [], hears = [] } = item
    const { wake } = remoteText(language)
    const named = (links === 'all' ? hears : [links]).map((link) => linkOf(link, language))
    return [
      ...(links === 'all' ? [wake.allLinks] : []),
      ...named,
      ...only.map((one) => nameOf(one, language).label)
    ].join(' · ')
  }
  const { group, label } = nameOf(item.event ?? '', language)
  return [group, label, ...filtersOf(item, language)].filter(Boolean).join(' · ')
}

/** Die Frage an den Menschen vor dem ersten Abo eines Chats. */
export function subscribeQuestion(item: Subscribed, language: Language): string {
  const { ask } = remoteText(language).wake
  if (item.file !== undefined) return ask.file(plain(item.file))
  const { event = '', where: { number, ...rest } = {} } = item
  const branch = branchOf({ event, where: item.where })
  if (branch) {
    const { branch: _named, ...others } = item.where ?? {}
    const also = filtersOf({ event, where: others }, language).map(plain)
    return ask.chat(ask.branch(plain(branch)) + (also.length ? ` (${also.join(' · ')})` : ''))
  }
  const when = Object.entries(ask.when).find(([name]) => name === event)?.[1]
  const said = when && typeof number === 'string'
  const filters = filtersOf({ event, where: said ? rest : item.where }, language).map(plain)
  if (!said) return ask.on([...Object.values(nameOf(event, language)), ...filters].filter(Boolean).join(' · '))
  return ask.chat(when('#' + plain(number)) + (filters.length ? ` (${filters.join(' · ')})` : ''))
}

/** Die Frage vor der ersten Wiedervorlage; der Grund ist vom Agenten und steht darunter in Anführungszeichen. */
export function scheduleQuestion(minutes: number, reason: string, language: Language): string {
  const [count, unit] = minutes % 60 ? ([minutes, 'minute'] as const) : ([minutes / 60, 'hour'] as const)
  const time = new Intl.RelativeTimeFormat(language).format(count, unit)
  return remoteText(language).wake.ask.again(time, plain(reason))
}

/** Was den Chat weckte: `title` wie ein Werkzeug, `what` dahinter, `each` je Anlass eine Zeile. */
export function wokenLine(
  woken: readonly WokenBy[],
  language: Language
): { title: string; what: string; each: string[] } {
  const words = remoteText(language).wake
  const all = woken.map((one): { title: string; what: string } => {
    if (one.by === 'file') return { title: words.fileChanged, what: one.file }
    if (one.by === 'daily') return { title: words.wokenDaily, what: one.time }
    if (one.by === 'again') return { title: words.wokenAgain, what: one.reason }
    if (one.by === 'answer') return { title: words.wokenAnswer, what: one.question }
    const { group, label } = nameOf(one.event ?? '', language)
    const named = one.number === undefined ? [group, label] : [label, '#' + one.number]
    return { title: words.received, what: named.filter(Boolean).join(' · ') }
  })
  const [first] = all
  const each = all.map(({ title, what }) =>
    title === words.received && what ? what : [title, what].filter(Boolean).join(' · ')
  )
  return all.length === 1 && first
    ? { ...first, each }
    : { title: words.receivedMany(all.length), what: each.join(', '), each }
}
