/** Die Wörter und Farbrollen für Stände. Jeder Stand hat ein Wort und ein Zeichen; die Farbe kommt nur dazu. */
import type { Agent, Chat, ContextReading, Pull, PullPhase, Status, Ticket, Watcher } from '../data'

/** Den Kreis, seinen Namen und „Stand“ aus derselben Messung ableiten (273). */
export function describeContext({ context, estimated, lastKnown }: ContextReading) {
  if (context == null) return { state: 'unknown', label: 'nicht gemessen' }
  const state = lastKnown ? 'past' : context >= 95 ? 'full' : context >= 85 ? 'high' : 'current'
  const stage = { past: 'zuletzt bekannt', full: 'fast voll', high: 'wird voll', current: context === 0 ? 'leer' : '' }[state]
  const value = (estimated ? 'ca. ' : '') + context + ' % belegt'
  return { state, label: stage ? value + ' · ' + stage : value }
}

interface Word {
  label: string
  color: 'warning' | 'info' | 'success' | 'neutral' | 'error' | 'primary'
  icon: string
}

export const statusWords: Record<Status, Word> = {
  'needs-you': { label: 'braucht dich', color: 'warning', icon: 'i-lucide-message-circle-question' },
  running: { label: 'läuft', color: 'info', icon: 'i-lucide-play' },
  ready: { label: 'frei', color: 'success', icon: 'i-lucide-check' },
  ended: { label: 'beendet', color: 'neutral', icon: 'i-lucide-square' }
}

/** Im Archiv bleiben die letzte Fassung und ihre Herkunft lesbar (248). */
export const archivedWord: Word = { label: 'archiviert', color: 'neutral', icon: 'i-lucide-archive' }
export function chatWord(chat: Chat): Word {
  return chat.archived ? archivedWord : statusWords[chat.status]
}

export const phaseWords: Record<PullPhase, Word> = {
  'needs-you': { label: 'braucht dich', color: 'warning', icon: 'i-lucide-message-circle-question' },
  autopilot: { label: 'Autopilot arbeitet', color: 'info', icon: 'i-lucide-bot' },
  review: { label: 'zur Prüfung', color: 'success', icon: 'i-lucide-eye' },
  open: { label: 'offen', color: 'neutral', icon: 'i-lucide-git-pull-request' },
  done: { label: 'abgeschlossen', color: 'neutral', icon: 'i-lucide-check' }
}

/** Nur die Rückmeldung des Rechners belegt den Ausgang. */
export function pullWord(pull: Pull): Word {
  if (pull.outcome === 'merged') return { label: 'gemergt', color: 'success', icon: 'i-lucide-git-merge' }
  if (pull.outcome === 'closed') return { label: 'geschlossen', color: 'neutral', icon: 'i-lucide-git-pull-request-closed' }
  return phaseWords[pull.phase]
}

export const checkWords: Record<Pull['checks'], Word> = {
  green: { label: 'Prüfungen grün', color: 'success', icon: 'i-lucide-check' },
  red: { label: 'Prüfung rot', color: 'error', icon: 'i-lucide-x' },
  running: { label: 'Prüfungen laufen', color: 'info', icon: 'i-lucide-play' },
  none: { label: 'keine Prüfungen', color: 'neutral', icon: 'i-lucide-minus' }
}

export const ticketWords: Record<Ticket['state'], Word> = {
  review: { label: 'zur Prüfung', color: 'info', icon: 'i-lucide-eye' },
  open: { label: 'offen', color: 'neutral', icon: 'i-lucide-circle' },
  building: { label: 'in Arbeit', color: 'info', icon: 'i-lucide-play' },
  done: { label: 'erledigt', color: 'success', icon: 'i-lucide-check' }
}

export const watcherWords: Record<Watcher['state'], Word> = {
  active: { label: 'aktiv', color: 'success', icon: 'i-lucide-eye' },
  paused: { label: 'pausiert', color: 'neutral', icon: 'i-lucide-pause' },
  blocked: { label: 'gesperrt', color: 'warning', icon: 'i-lucide-lock' }
}

export const agentWord = (agent: Agent): Word =>
  agent.approved
    ? { label: 'freigegeben', color: 'success', icon: 'i-lucide-check' }
    : { label: 'nicht freigegeben', color: 'warning', icon: 'i-lucide-lock' }
