/** Die Wörter und Farbrollen für Stände. Jeder Stand hat ein Wort und ein Zeichen; die Farbe kommt nur dazu. */
import type { Agent, Pull, PullPhase, Status, Ticket, Watcher } from '../data'

interface Word {
  label: string
  color: 'warning' | 'info' | 'success' | 'neutral' | 'error' | 'primary'
  icon: string
}

export const statusWords: Record<Status, Word> = {
  'needs-you': { label: 'braucht dich', color: 'warning', icon: 'i-lucide-message-circle-question' },
  running: { label: 'läuft', color: 'info', icon: 'i-lucide-play' },
  ready: { label: 'bereit', color: 'success', icon: 'i-lucide-check' },
  ended: { label: 'beendet', color: 'neutral', icon: 'i-lucide-square' }
}

export const phaseWords: Record<PullPhase, Word> = {
  'needs-you': { label: 'braucht dich', color: 'warning', icon: 'i-lucide-message-circle-question' },
  autopilot: { label: 'Autopilot arbeitet', color: 'info', icon: 'i-lucide-bot' },
  review: { label: 'zur Prüfung', color: 'success', icon: 'i-lucide-eye' },
  open: { label: 'offen', color: 'neutral', icon: 'i-lucide-git-pull-request' },
  done: { label: 'abgeschlossen', color: 'neutral', icon: 'i-lucide-check' }
}

export const checkWords: Record<Pull['checks'], Word> = {
  green: { label: 'Prüfungen grün', color: 'success', icon: 'i-lucide-check' },
  red: { label: 'Prüfung rot', color: 'error', icon: 'i-lucide-x' },
  running: { label: 'Prüfungen laufen', color: 'info', icon: 'i-lucide-play' },
  none: { label: 'keine Prüfungen', color: 'neutral', icon: 'i-lucide-minus' }
}

export const ticketWords: Record<Ticket['state'], Word> = {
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
