/**
 * Die Ereignisse im Terminal von `minimap serve` (remote-control/516): was im Server geschieht, in Worten. Sie kommen aus
 * dem Journal der Ereignisse (ADR 0027), das auch Agenten und Workflows weckt. Es nennt nur Kennungen, keine Inhalte;
 * darum steht bei einer Session der Anfang ihrer Kennung.
 *
 * Schübe (hundert geänderte Tickets nach einem Wechsel des Branches) werden zu einer Zeile mit ihrer Zahl. Am Anfang steht
 * nur das Wichtige da; Kleinkram blendet eine Taste ein.
 */
import * as v from 'valibot'
import type { Language } from '../../shared/i18n'
import { eventNameTexts } from '../../shared/i18n/event-names'
import type { ScreenLine } from '../ports/terminal-screen'
import type { Words } from './own-command'
import { readEntry } from './serve-log'
import { clean, clockOf, createRolling } from './serve-rolling'

const event = v.object({ name: v.string(), at: v.number(), payload: v.record(v.string(), v.unknown()) })
type Event = v.InferOutput<typeof event>

/** Kommt oft und in Schüben, und niemand muss etwas tun. */
const SMALL = /^(?:files|git|worktrees|setting|interactions|canvas|work-context)\.|^ticket\.(?:changed|created)$/u
/** Wörter der Nutzlast, bei denen jemand hinsehen sollte. */
const FAILED: readonly unknown[] = ['failed', 'crashed', 'load-failed', 'arisen', 'critical']
const LEFT_OUT: readonly string[] = ['kind', 'parent', 'environment', 'terminalId']

/** Lange Kennungen genügen mit ihrem Anfang. */
const LONG_ID = /^(?:[0-9a-f]{40}|[0-9a-f]{64}|[0-9a-f]{8}-[0-9a-f-]{27})$/u
const short = (value: string): string => (LONG_ID.test(value) ? value.slice(0, 8) : value)

function toneOf({ name, payload }: Event): ScreenLine['tone'] {
  if (name.endsWith('.check-failed') || Object.values(payload).some((value) => FAILED.includes(value))) return 'error'
  return payload['status'] === 'needs-you' || payload['for'] === 'human' ? 'warn' : undefined
}

function describe({ name, payload }: Event, language: Language): string {
  const texts = eventNameTexts[language]
  const label = texts.events[name]?.label
  const title = label ? [texts.groups[name.split('.')[0] ?? ''], label] : [name]
  const details = Object.entries(payload)
    .filter(([field, value]) => !LEFT_OUT.includes(field) && ['string', 'number'].includes(typeof value))
    .map(([field, value]) => {
      const text = String(value)
      return field === 'number' ? `#${text}` : (texts.values[field]?.[text] ?? short(text))
    })
  // Der Ordner heißt wie das Projekt; den ganzen Pfad braucht hier niemand.
  const project = String(payload['environment'] ?? '').split(/[/\\]/u)
  return [...title, ...details, project.at(-1)]
    .filter((part) => part)
    .map((part) => clean(String(part)))
    .join(' · ')
}

export function createServeEvents({ serve, language }: Words, since: Date) {
  const words = serve.menu.events
  const rolling = createRolling(words, { onlyCounting: true })
  let last: { name: string; environment: unknown; times: number } | undefined
  return {
    ...rolling,
    /** `true`, wenn die Zeile ein Ereignis aus diesem Lauf ist. */
    add(line: string): boolean {
      const found = readEntry(event, line)
      if (!found || found.at < since.getTime()) return false
      const { name, at, payload } = found
      const counts = !SMALL.test(name)
      const joins = !counts && last?.name === name && last.environment === payload['environment']
      const times = joins && last ? last.times + 1 : 1
      last = { name, environment: payload['environment'], times }
      const text = `${clockOf(new Date(at))}  ${describe(found, language)}${times > 1 ? `  ${words.times(times)}` : ''}`
      const entry = { text, tone: toneOf(found), counts }
      if (joins) rolling.replaceLast(entry)
      else rolling.add(entry)
      return true
    }
  }
}
