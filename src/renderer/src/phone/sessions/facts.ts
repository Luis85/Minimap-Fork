/** Die Zeilen des Blatts „Mehr zum Chat“ (remote-control/221). Ohne Wert steht dort „unbekannt“, nie 0. */
import type { Messages } from '../../../../shared/i18n'
import type { remoteText } from '../../../../shared/i18n/remote'
import type { RemoteRow } from '../../../../shared/remote'
import type { RemoteAbout } from '../../../../shared/remote/about'
import { currentLocale } from '../../composables/use-i18n'
import { durationWord } from '../pulls/pull-words'

/** `note`: steht klein unter dem Wert. */
type Row = [name: string, value: string | undefined, note?: string]
interface Facts {
  session: Pick<RemoteRow, 'kind' | 'provider' | 'project'>
  /** Fehlt, bis der Rechner geantwortet hat. */
  about: RemoteAbout | undefined
  allowsAll: boolean
  pull: string | undefined
  words: ReturnType<typeof remoteText>['about']
  pullWord: string
}

/** Ein Zeitpunkt mit Tag und Uhrzeit, wie am Rechner. */
export const timeWord = (time: number): string =>
  new Intl.DateTimeFormat(currentLocale(), {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  }).format(time)

const providerNames = (messages: Messages): Record<string, string> => {
  const { claude, codex, gemini, ollama } = messages.providerSettings
  return { claude, codex, gemini, ollama }
}

function accessWord({ about, allowsAll }: Facts, messages: Messages): string | undefined {
  if (allowsAll) return messages.nativeDecision.all
  if (!about?.profile) return undefined
  return about.asksFirst ? messages.nativeOptions.askFirst : messages.nativeOptions.profiles[about.profile]
}

/** Ab einer Million gerundet. */
const tokenWord = (tokens: number): string =>
  new Intl.NumberFormat(
    currentLocale(),
    tokens < 1_000_000 ? {} : { notation: 'compact', maximumFractionDigits: 1 }
  ).format(tokens)

function usageRows({ about, words }: Facts): Row[] {
  const { inputTokens, cachedTokens, partial, outputTokens, costUSD, runs, ms } = about?.usage ?? {}
  const count = new Intl.NumberFormat(currentLocale())
  const dollars = new Intl.NumberFormat(currentLocale(), { style: 'currency', currency: 'USD' })
  const tokens =
    inputTokens === undefined || outputTokens === undefined
      ? undefined
      : words.inOut(tokenWord(inputTokens), tokenWord(outputTokens))
  const notes = [cachedTokens && words.cached(tokenWord(cachedTokens)), partial && words.partial]
  return [
    [words.tokens, tokens, tokens && notes.filter(Boolean).join(' · ')],
    [words.cost, costUSD === undefined ? undefined : dollars.format(costUSD)],
    [words.runs, runs === undefined ? undefined : count.format(runs)],
    [words.time, ms === undefined ? undefined : durationWord(ms)]
  ]
}

export function factsOf(facts: Facts, messages: Messages): { title: string; rows: Row[] }[] {
  const { session, about, words, pull, pullWord } = facts
  const { nativeOptions: options } = messages
  const native = session.kind === 'native'
  const efforts: Record<string, string> = options.efforts
  const provider = session.provider.split(':', 1)[0]!
  const setup: Row[] = [
    [options.provider, providerNames(messages)[provider] ?? provider],
    [options.model, about?.model],
    [options.effort, about?.effort && (efforts[about.effort] ?? about.effort)],
    [words.access, accessWord(facts, messages)]
  ]
  const place: Row[] = [
    [words.project, session.project],
    [options.branch, about?.branch],
    [words.folder, about?.worktree ?? (about?.folder && words.folders[about.folder])],
    ...(pull ? [[pullWord, pull] satisfies Row] : [])
  ]
  // Von einer fremden Session weiß der Rechner weniger: Dort steht nur, was bekannt ist.
  const known = (rows: Row[]) => (native ? rows : rows.filter(([, value]) => value !== undefined))
  return [
    ...(native ? [{ title: words.usage, rows: usageRows(facts) }] : []),
    { title: words.setup, rows: known(setup) },
    { title: words.place, rows: known(place) }
  ]
}
