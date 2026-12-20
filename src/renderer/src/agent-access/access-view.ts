/**
 * Was die Oberfläche aus dem Zugriff des Fensters macht (agenten-zugriff/17, Clickdummy 04): welche Freigaben die
 * Statusleiste und die Liste nennen, in welcher Ordnung, das Wort dazu, die Restzeit und die Stufen der Karte.
 * Eigene Agenten mit „Ansicht“ stehen nirgends: Sie lesen die Ansicht immer (Q2, Abnahme des Clickdummys).
 */
import { ACCESS_DURATIONS, GRANT_LEVELS, type AccessLevel, type GrantLevel } from '../../../shared/agent-api/access'
import type { WindowAccess, WindowGrant, WindowRequest } from '../../../shared/agent-api/access-overview'
import { m } from '../composables/use-i18n'

const MINUTE = 60_000

/** Die Freigaben, die die Oberfläche nennt: höchste Stufe zuerst, bei gleicher die mit Frist vor den übrigen. */
export function shownGrants(grants: readonly WindowGrant[]): WindowGrant[] {
  return grants
    .filter((grant) => grant.holder.kind !== 'agent' || grant.level !== 'view')
    .sort((a, b) => GRANT_LEVELS.indexOf(b.level) - GRANT_LEVELS.indexOf(a.level))
}

/** Die Restzeit in Minuten, aufgerundet, mindestens 1; `undefined` ohne Frist. */
export function minutesLeft(grant: Pick<WindowGrant, 'until'>, now: number): number | undefined {
  return grant.until === 'app' ? undefined : Math.max(1, Math.ceil((grant.until - now) / MINUTE))
}

/** Das Wort zu einem Zugriff: „Codex sieht mit“. */
export const doingWord = (grant: Pick<WindowGrant, 'level' | 'name'>): string =>
  m().agentAccess.doing[grant.level](grant.name)

/** Ordner und Frist unter dem Wort in der Liste. */
export function grantMeta(grant: WindowGrant, folder: string, now: number): string {
  const t = m().agentAccess
  const left = minutesLeft(grant, now)
  const term = grant.preGranted ? t.preGranted : left === undefined ? t.untilQuit : t.left(left)
  return [folder, term].join(' · ')
}

/** Das Wort der Statusleiste: wer am meisten darf, dazu „+n“ für die übrigen. */
export function statusWord(access: WindowAccess): { text: string; more: string } | undefined {
  const [first, ...rest] = shownGrants(access.grants)
  if (!first) return undefined
  return { text: doingWord(first), more: rest.length ? m().agentAccess.more(rest.length) : '' }
}

/** Offene Anfragen als Wort: der Name bei einer, sonst die Zahl. */
export function askingWord(requests: readonly WindowRequest[]): string | undefined {
  const [first] = requests
  if (!first) return undefined
  const t = m().agentAccess
  return requests.length === 1 ? t.asking(first.name) : t.askingMany(requests.length)
}

/**
 * Die Stufen, die die Karte anbietet: bis zur erbetenen, niedrigere zuerst. Eigene Agenten lesen die Ansicht schon
 * (Q2), ihnen bietet die Karte sie nicht an.
 */
export const offeredLevels = (requested: GrantLevel, kind: 'agent' | 'client'): GrantLevel[] =>
  GRANT_LEVELS.slice(kind === 'agent' && requested !== 'view' ? 1 : 0, GRANT_LEVELS.indexOf(requested) + 1)

/** Die Fristen; nur für Sehen und Steuern, Ansicht gilt ohne (Spec „Läuft ab“). */
export const offeredTerms = (level: GrantLevel) => (level === 'view' ? [] : [...ACCESS_DURATIONS])

/** Die Stufen eines Halters in „Vorab erteilt“; eigene Agenten ohne „Aus“ (sie lesen die Ansicht immer, Q2). */
export function preGrantOptions(kind: 'agent' | 'client'): { value: AccessLevel; label: string }[] {
  const t = m().agentAccess
  return [
    ...(kind === 'client' ? [{ value: 'off' as const, label: t.settings.off }] : []),
    ...GRANT_LEVELS.map((level) => ({ value: level, label: t.levels[level] }))
  ]
}
