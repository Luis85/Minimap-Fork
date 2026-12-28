/** Was eine Weckung (`wakes.ts`) hinausschickt, und der Stand, der sie vorher als unterwegs vermerkt. */
import type { PromptTextOf } from '../../shared/prompts/text-of'
import type { WokenBy } from '../../shared/sessions/woken-by'
import type { ChatWake, EventWakes } from '../ports/chat-wakes'
import { MOST, MOST_A_DAY } from './wake-limits'
import { newsText } from './wake-line'

/** Was jetzt hinausgeht. */
export interface Due {
  content?: string | undefined
  news?: EventWakes['news'] | undefined
  daily?: boolean | undefined
}

/** Der Stand, solange offen ist, ob die Weckung `id` ankommt. */
export function marked(
  { file, events, daily }: ChatWake,
  { content, news, daily: rings }: Due,
  { id, at }: { id: string; at: number }
): ChatWake {
  return {
    file: file && { ...file, ...(content && { sent: { id, content }, ids: [...file.ids, id].slice(-MOST) }) },
    daily: daily && {
      ...daily,
      ...(rings && { sent: { id, at }, woken: [...daily.woken, { id, at }].slice(-MOST_A_DAY) })
    },
    events: events && {
      ...events,
      ...(news && {
        sent: { id, news: news.map((one) => one.id) },
        woken: [...events.woken, { id, at }].slice(-MOST_A_DAY)
      })
    }
  }
}

/** Der Auftrag und warum Minimap den Chat weckt; jeder Grund einmal. */
export function messageFor(
  { file, daily }: ChatWake,
  { content, news, daily: rings }: Due,
  text: PromptTextOf
): { prompt: string; woken: WokenBy[] } {
  const parts: string[] = []
  const woken: WokenBy[] = []
  if (content && file) {
    parts.push(file.text)
    woken.push({ by: 'file', file: file.file })
  }
  if (rings && daily) {
    parts.push(daily.text)
    woken.push({ by: 'daily', time: daily.time })
  }
  if (news) {
    parts.push(
      newsText(
        news.map(({ line }) => line),
        text
      )
    )
    woken.push(...new Map(news.map(({ line, by }) => [line, by ?? { by: 'event' as const }])).values())
  }
  return { prompt: parts.join('\n\n'), woken }
}
