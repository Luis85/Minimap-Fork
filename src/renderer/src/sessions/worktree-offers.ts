/**
 * Wie „Aufräumen“ und „Worktree entfernen …“ in Reiter, Menü ⋯ und Kopf der
 * Worktree-Ansicht dastehen (worktree-management/18, Spec Q38, Q39): als
 * Aktion, gesperrt mit dem Wort, warum („Aufräumen · 1 Session läuft“), oder gar
 * nicht; bei „zusammengeführt“ neben der Basis statt „Aufräumen“ „Worktree
 * entfernen …“. Dazu, was davon der eine Schritt ist und was Werkzeug (worktree-management/28).
 * Die Regeln stehen in `src/shared/git/`; hier nur, was die Oberfläche zeigt.
 * Reine Funktionen.
 */
import type { WorktreeHolds } from '../../../shared/git/worktree-holds'
import { heldBy, type WorktreeOffers, type WorktreeStep } from '../../../shared/git/worktree-step'
import type { WorktreeView } from '../../../shared/git/worktrees'
import type { MenuEntry, WorktreeMenuCommandId, WorktreeMenuState } from '../../../shared/commands'
import { m } from '../composables/use-i18n'

/** Was sperrt, als Wort in der Sprache der App; leer, wenn nichts sperrt. */
export function heldWord({ sessions, terminals }: Pick<WorktreeHolds, 'sessions' | 'terminals'>): string {
  const words = m().sidebar.worktreeList.held
  return [sessions ? words.sessions(sessions) : '', terminals ? words.terminals(terminals) : '']
    .filter(Boolean)
    .join(' · ')
}

/** Der Eintrag mit dem Wort, warum er gesperrt ist: „Aufräumen · 1 Session läuft“. */
export function withHeld(label: string, held: string): string {
  return held ? `${label} · ${held}` : label
}

/**
 * Was den Eintrag `id` sperrt, als Wort; leer, wenn er nicht gesperrt ist. Die
 * eine Regel „gesperrt → Name mit Wort“ für Menü ⋯, Reiter und Kopf der Ansicht.
 */
export function heldOf(id: string, offers: WorktreeOffers): string {
  const held = heldBy(id, offers)
  return held ? heldWord(held) : ''
}

/**
 * Die Einträge des Menüs ⋯ mit dem Wort, warum „Aufräumen“, „Worktree
 * entfernen …“ oder „Vorbereiten“ gesperrt ist: „Aufräumen · 1 Session läuft“
 * (Q38). Nie stumm gesperrt, und kein Tooltip.
 */
export function heldLabels<Id extends string>(entries: MenuEntry<Id>[], offers: WorktreeOffers): MenuEntry<Id>[] {
  return entries.map((entry) => {
    const held = heldOf(entry.id, offers)
    return held ? { ...entry, label: withHeld(entry.label, held) } : entry
  })
}

/** Was das Menü ⋯ und der Kopf der Ansicht über einen Worktree wissen, aus seinen Angeboten. */
export function worktreeMenuState(
  worktree: Pick<WorktreeView, 'state' | 'lockedByOther'>,
  offers: WorktreeOffers,
  features: WorktreeMenuState['offers'],
  host: WorktreeMenuState['host']
): WorktreeMenuState {
  const missing = worktree.state?.kind === 'missing'
  return {
    host,
    missing,
    merged: worktree.state?.kind === 'merged',
    cleanable: offers.cleanUp === 'offered',
    mergedElsewhere: offers.cleanUp === 'elsewhere',
    removable: missing && !worktree.lockedByOther,
    folderRemovable: offers.remove === 'offered',
    removeHeld: offers.remove === 'blocked',
    unprepared: offers.prepare !== 'none',
    preparable: offers.prepare === 'offered',
    offers: features
  }
}

/** Die Einträge eines Worktrees, aufgeteilt in den einen Schritt und alles andere. */
export interface WorktreeActions {
  /** Alle Einträge in der Folge des Menüs ⋯: der Schritt zuerst, dann die des Registers. */
  entries: MenuEntry<WorktreeMenuCommandId>[]
  /** Der Schritt mit seinem Namen, gesperrt mit dem Wort, warum; fehlt er, ist nichts hervorgehoben (Q45). */
  step: MenuEntry<WorktreeMenuCommandId> | undefined
  /** Die Werkzeuge neben dem Schritt: alles andere, was geht oder mit einem Wort gesperrt ist. */
  tools: MenuEntry<WorktreeMenuCommandId>[]
}

/**
 * Der Schritt als erster Eintrag (worktree-management/32), darunter ein Strich und
 * der Rest wie im Register. Der Strich vor dem Schritt geht auf den Eintrag über,
 * der ihm folgte; sonst verlöre dessen Abschnitt seinen.
 */
function stepFirst(
  entries: MenuEntry<WorktreeMenuCommandId>[],
  step: MenuEntry<WorktreeMenuCommandId> | undefined
): MenuEntry<WorktreeMenuCommandId>[] {
  if (!step) return entries
  const at = entries.indexOf(step)
  const rest = entries.toSpliced(at, 1).map((entry, index) => {
    const inherited = index === at && step.separated
    return { ...entry, separated: index === 0 || entry.separated || inherited }
  })
  return [{ ...step, separated: false }, ...rest]
}

/**
 * Teilt die Einträge des Menüs ⋯ (`heldLabels`) in Schritt und Werkzeuge
 * (worktree-management/28). Was ohne Wort gesperrt wäre, fehlt bei den
 * Werkzeugen, etwa „Im Terminal öffnen“ bei „fehlt“.
 */
export function splitStep(
  entries: MenuEntry<WorktreeMenuCommandId>[],
  step: WorktreeStep | undefined,
  offers: WorktreeOffers
): WorktreeActions {
  const first = entries.find(({ id }) => id === step?.id)
  return {
    entries: stepFirst(entries, first),
    step: first,
    tools: entries.filter(({ id, enabled }) => id !== step?.id && (enabled || heldOf(id, offers) !== ''))
  }
}
