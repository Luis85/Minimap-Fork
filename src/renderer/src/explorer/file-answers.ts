/**
 * Die Fassung einer Datei bei der Rückfrage und die Wirkung der Antwort (Rahmen-Entscheidungen 113 und 139).
 * Ein Tab kann inzwischen nach vorn kommen: Der Entwurf zieht um, ohne dass seine Grundlage wechselt.
 */
import type { GuardDecision } from '../frame/leaving'
import type { LeaveDraft } from '../frame/view-contract'
import type { EditGuard } from './edit-guard'
import type { DirtyFile } from './leaving-files'

/** Eine weitere Sicherung macht auch denselben Text zu einer neuen Eingabe. */
export function fileState(guard: EditGuard) {
  const snapshot = guard.snapshot()
  return { state: snapshot?.draft, base: guard.version?.() ?? snapshot?.base.hash ?? snapshot?.base.text }
}

/** Festgehalten noch beim Klick, vor der nächsten Eingabe. */
export function fileAnswer(file: DirtyFile) {
  return { ...file, at: fileState(file.guard) }
}
type Answer = ReturnType<typeof fileAnswer>

/** Beim erfolgreichen Schreiben wechselt die Grundlage. Ungesicherte Eingaben müssen noch dieselbe haben. */
export function unchanged({ at }: Pick<Answer, 'at'>, guard: EditGuard): boolean {
  const now = fileState(guard)
  return now.state === at.state && (!guard.isDirty() || now.base === at.base)
}

/** Was der Weg vor der Freigabe prüfen oder noch einmal fragen muss. */
interface FileActions {
  holder(file: DirtyFile): EditGuard | undefined
  /** Ein anderer Weg hat die Datei inzwischen verworfen. */
  discarded(path: string): boolean
  /** Beim Wechsel des Workspace muss der Wächter im selben Feld bleiben. */
  current?(): boolean
  window?: boolean
  limited<T>(work: Promise<T>): Promise<T | 'late'>
  /** Nach Ablauf der Frist entscheidet der Nutzer erneut. */
  again(file: Answer): Promise<'save' | 'discard' | 'cancel' | 'overtaken'>
}

/** Merkt beim Fensterschluss nur die Revision vor. Eine verspätete Antwort ändert keine erteilte Zustimmung mehr. */
async function remember(guard: EditGuard, drafts: LeaveDraft[], { limited }: FileActions): Promise<void> {
  const revision = guard.draftRevision?.()
  if (!revision) return
  const result = await limited(revision.then((value) => ({ value })))
  if (result !== 'late' && result.value) drafts.push({ path: guard.path, revision: result.value })
}

/**
 * Erst nach allen Fragen wird gespeichert und erst nach allen Sicherungen verworfen. Beim Wechsel des Workspace
 * bleibt ein Schreibkonflikt im Editor lösbar. Auf den anderen Wegen kann der Nutzer das Überschreiben erlauben.
 */
export async function fileDecision(
  answer: Answer,
  choice: 'save' | 'discard',
  actions: FileActions
): Promise<GuardDecision> {
  const { guard, at } = answer
  const { current, holder, limited } = actions
  const drafts: LeaveDraft[] = []
  let discard = choice === 'discard'
  let applied = false
  const holds = (): boolean => {
    const now = holder(answer)
    // Nach der Freigabe endet die Rückfrage. Beim Schließen der Felder muss das Ja noch für
    // genau diesen Wächter und diese Fassung gelten, ohne eine weiter laufende Runde zu verlangen.
    if (current && ((!applied && !current()) || now !== guard)) return false
    return !now || unchanged(answer, now)
  }
  async function drop(): Promise<void> {
    discard = true
    if (actions.window) await remember(holder(answer) ?? guard, drafts, actions)
  }
  function finish(): void {
    if (!discard || actions.window || !holds()) return
    holder(answer)?.discardDraft?.()
    applied = true
  }
  async function write(): Promise<boolean | 'late'> {
    const now = holder(answer)
    if (!now) return !current
    if (current && (!current() || now !== guard)) return false
    if (!now.isDirty()) return holds()
    if (actions.discarded(guard.path)) return false
    const before = fileState(now)
    // Ein abgelöstes Feld hat keine Schreibberechtigung mehr. Im unverändert vorderen Feld sichert ein
    // angestelltes „Speichern“ den aktuellen Text, lässt bei weiterer Eingabe aber den Tab offen.
    const changed = before.state !== at.state
    if (before.base !== at.base || (changed && (current || now !== guard))) return false
    const saved = await limited(current ? now.autoSave() : now.save())
    if (!changed && holds()) return saved
    if (saved === 'late') now.withdraw?.('leave')
    return false
  }
  async function save(): Promise<boolean> {
    for (;;) {
      const saved = await write()
      if (saved !== 'late') return saved
      const next = await actions.again(answer)
      if (next === 'cancel') return false
      if (next === 'overtaken') return !holder(answer)?.isDirty() && holds()
      if (next === 'discard') {
        await drop()
        return holds()
      }
    }
  }
  if (discard) await drop()
  return { of: [[guard.path, at]], holds, finish, ...(actions.window && { drafts }), ...(!discard && { save }) }
}
