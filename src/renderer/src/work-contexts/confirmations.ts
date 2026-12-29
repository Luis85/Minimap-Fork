/**
 * Die noch offenen Klicks auf „Bestätigen“ je Arbeitsstand (native-agent-sessions/120). Ein Klick gilt einer
 * unveränderlichen Fassung. Eine ältere Bestätigung kann ihr zuvorkommen. Dann bleibt von jeder Klickfassung
 * nur ihr eigener Rest, von der jüngsten Eingabe der ihre. Ohne Store und ohne Bestand.
 */
import type { createAncestry } from './ancestry'
import { isEmpty, rebase, type LocalDraft, type Outcome } from './draft'

interface Choice {
  draft: LocalDraft | undefined
}

export function createConfirmations({ asRest, asSame, isFrom, isUpTo }: ReturnType<typeof createAncestry>) {
  const waiting = new Map<string, Set<Choice>>()
  const moved = new WeakMap<LocalDraft, LocalDraft>()

  /** Die Sicherung kann die Zeile gewechselt haben, während im Editor noch die alte Fassung zu sehen ist.
   * Auch ein später eintreffender Klick auf sie gehört zur eigenen Zeile und teilt den Vorgang mit dem ersten. */
  function onRow(shown: LocalDraft, own: LocalDraft): LocalDraft {
    if (shown.id === own.id) return shown
    const same = moved.get(shown)
    if (same) return onRow(same, own)
    const copy = { ...shown, id: own.id, operationId: crypto.randomUUID() }
    asSame(copy, shown)
    moved.set(shown, copy)
    return copy
  }

  /** Hält die gezeigte Fassung bis zur Antwort oder bis zum Wechsel des offenen Entwurfs fest. */
  function begin(id: string, shown: LocalDraft, now: LocalDraft) {
    const choices = waiting.get(id) ?? new Set<Choice>()
    const choice: Choice = { draft: onRow(shown, now) }
    choices.add(choice)
    waiting.set(id, choices)
    return {
      choice,
      end() {
        choices.delete(choice)
        if (!choices.size && waiting.get(id) === choices) waiting.delete(id)
      }
    }
  }

  function cancel(id: string) {
    for (const choice of waiting.get(id) ?? []) choice.draft = undefined
    waiting.delete(id)
  }

  /** Nach einer fremden Sicherung gehören die offenen Klicks zur eigenen Zeile. Die zuletzt sichtbare
   * Fassung nimmt deren Sicherungsstand mit, frühere Fassungen behalten ihre Reihenfolge davor. */
  function fork(id: string, before: LocalDraft, own: LocalDraft) {
    moved.set(before, own)
    for (const choice of waiting.get(id) ?? []) {
      const shown = choice.draft
      if (!shown || shown.id !== before.id || !isFrom(before, shown, true)) continue
      choice.draft = onRow(shown, own)
    }
  }

  /** Alle noch zu bestätigenden Zwischenfassungen, jede nur einmal und in der Reihenfolge der Eingaben. */
  function between(choices: Set<Choice>, sent: LocalDraft, now: LocalDraft) {
    const items = new Set<LocalDraft>()
    for (const { draft } of choices)
      if (draft && draft !== now && draft !== sent && isFrom(draft, sent, true) && isFrom(now, draft, true))
        items.add(draft)
    return [...items].sort((a, b) => (isUpTo(a, b) ? -1 : 1))
  }

  /** Nach dem Abgleich gilt dieselbe Reihenfolge auch für die Reste. Ein Doppelklick teilt sich denselben Vorgang. */
  function advance(id: string, sent: LocalDraft, now: LocalDraft, outcome: Outcome) {
    const choices = waiting.get(id) ?? new Set<Choice>()
    const remaining = new Map<LocalDraft, LocalDraft>()
    const pending: LocalDraft[] = []
    let previous: LocalDraft | undefined
    for (const snapshot of between(choices, sent, now)) {
      const next = rebase(snapshot, sent, outcome, crypto.randomUUID(), pending)
      if (isEmpty(next) && !previous) continue
      asRest(next, snapshot, previous)
      remaining.set(snapshot, next)
      previous = next
      pending.push(snapshot)
    }
    const next = rebase(now, sent, outcome, crypto.randomUUID(), pending)
    // Ein nach dem Klick wieder entfernter neuer Eintrag fehlt erst nach Bestätigung dieses Klicks.
    if (!isEmpty(next) || previous) remaining.set(now, next)
    for (const choice of choices) if (choice.draft) choice.draft = remaining.get(choice.draft)
    return { next: remaining.get(now), previous }
  }

  return { begin, cancel, fork, advance }
}
