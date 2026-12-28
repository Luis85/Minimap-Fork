import type { PaneId } from '../../../shared/pane'
import type { EditGuard, HeldDraft } from './edit-guard'

/** Was ein Feld beim Zurückkehren seines Tabs wieder aufnimmt: Entwurf, Stand darunter und das Ende der Sicherung. */
export type ParkedDraft = (HeldDraft | { draft?: never }) & {
  /** Die Revision der eigenen lokalen Sicherung (Markdown). Eine fremde Sicherung bleibt zur Auswahl. */
  settled: Promise<string | undefined>
}

interface Parked {
  pane: PaneId
  /** Der Wächter, der unter dem Feld eingetragen bleibt. */
  guard: EditGuard | undefined
  /** Ein sauberes Feld hinterlässt nur den Abschluss des laufenden Abgleichs. */
  read: () => ParkedDraft | undefined
  /** Ob ein Tab des Fensters die Datei noch hält: in diesem Feld oder, nach einem Umzug (app-rahmen/94), in einem anderen. */
  held: () => boolean
  /** Das neue Feld hat den Entwurf: Dieser Wächter ist abgelöst. */
  replace: () => void
  /** Wartet nicht mehr auf das Ende von `held`. */
  stop: () => void
}

/**
 * Ein Wächter für eine abgehängte Datei: Speichern geht über das Modell der abgehängten Ansicht; danach ist die
 * lokale Sicherung überflüssig, die die Ansicht selbst nicht mehr wegräumt. Nach `replace` schreibt er nicht mehr
 * (dateien/98): Text, Stand und Sicherung gehören dem neuen Feld, sein eigener Text ist womöglich älter.
 */
function parkedGuard(origin: EditGuard): { guard: EditGuard; replace: () => void } {
  let replaced = false
  const settle = async (save: () => Promise<boolean>): Promise<boolean> => {
    if (replaced) return false
    const ok = await save()
    if (ok && !replaced) origin.discardDraft?.()
    return ok
  }
  return {
    guard: { ...origin, save: () => settle(origin.save), autoSave: () => settle(origin.autoSave) },
    replace: () => void (replaced = true)
  }
}

/** Ruft `run` noch im selben Schritt, sobald `isTrue` gilt; zurück kommt das Abmelden (`use-whenever.ts`). */
type LeavingWatch = (isTrue: () => boolean, run: () => void) => () => void

/**
 * Entwürfe in Tabs dahinter (app-rahmen/94, Entscheidung 21): Geht ein Tab nach hinten, hängt sein Feld ab; eine
 * Datei mit Ungespeichertem bleibt je Pfad hier, ihr Wächter unter dem Feld eingetragen (`guards`). So fragen
 * Schließen des Tabs und des Fensters nach ihr wie nach einer montierten, und kehrt der Tab zurück, nimmt das Feld den
 * Entwurf still wieder auf (`take`); zieht die Datei mit einem gespeicherten Workspace in einen neuen Tab um, nimmt ihn
 * deren neues Feld auf. Hält kein Tab die Datei mehr, ist der Eintrag im selben Schritt weg: Geht sie danach wieder auf,
 * auch gleich, zeigt sie ihren Stand auf der Platte und nicht den Entwurf des geschlossenen Tabs (dateien/98).
 */
export function createParkedDrafts(guards: Map<PaneId, EditGuard>, whenever: LeavingWatch) {
  const parked = new Map<string, Parked>()
  /** Montierte Felder je Pfad, die einen Entwurf noch aufnehmen, der erst nach ihnen abhängt (`adopt`). */
  const adopters = new Map<string, (draft: ParkedDraft) => void>()

  /** Der Entwurf des Wächters mit dem Ende seiner lokalen Sicherung. */
  function draftOf(origin: EditGuard): ParkedDraft | undefined {
    const held = origin.isDirty() ? origin.snapshot() : undefined
    if (!held && !origin.pendingDraft?.()) return undefined
    const revision = origin.draftRevision?.('transfer')
    const settled = revision?.catch(() => undefined) ?? Promise.resolve(undefined)
    return held ? { ...held, settled } : { settled }
  }

  /** Hält den Eintrag, bis kein Tab mehr die Datei zeigt: Danach hält sie womöglich gleich wieder ein neuer. */
  function keep(path: string, entry: Omit<Parked, 'stop'>): void {
    parked.get(path)?.stop()
    parked.set(path, { ...entry, stop: whenever(() => !entry.held(), prune) })
  }

  function remove(path: string, entry: Parked): void {
    entry.stop()
    parked.delete(path)
    if (entry.guard && guards.get(entry.pane) === entry.guard) guards.delete(entry.pane)
  }

  /** Räumt Einträge weg, deren Feld die Datei nicht mehr hält, etwa nach dem Schließen ihres Tabs. */
  function prune(): void {
    for (const [path, entry] of parked) if (!entry.held()) remove(path, entry)
  }

  /**
   * Das Feld hängt ab, die Datei bleibt in einem Tab: Mit Ungespeichertem bleibt ihr Wächter. `true`: gehalten. Steht
   * die Datei schon in einem montierten Feld, etwa nach dem Umzug in einen montierten Tab (app-rahmen/100), nimmt es
   * den Entwurf gleich auf; dann bleibt nichts hier.
   */
  function park(pane: PaneId, origin: EditGuard, held: () => boolean): boolean {
    prune()
    if (!held()) return false
    const adopter = adopters.get(origin.path)
    if (adopter || !origin.isDirty()) {
      const draft = draftOf(origin)
      if (!draft) return false
      if (adopter) adopter(draft)
      else keep(origin.path, { pane, held, guard: undefined, read: () => draft, replace: () => undefined })
      return false
    }
    if (!origin.snapshot()) return false
    const { guard, replace } = parkedGuard(origin)
    keep(origin.path, { pane, guard, read: () => draftOf(origin), held, replace })
    guards.set(pane, guard)
    return true
  }

  /** Das Feld der Datei ist wieder da: Es nimmt den Entwurf auf, der Eintrag geht. */
  function take(path: string): ParkedDraft | undefined {
    prune()
    const entry = parked.get(path)
    if (!entry) return undefined
    remove(path, entry)
    entry.replace()
    return entry.read()
  }

  /**
   * Ein montiertes Feld zeigt die Datei: Hängt ihr Entwurf erst danach ab, bekommt es ihn (`receive`) statt eines
   * Eintrags hier; so ist gleich, ob Vue das alte Feld vor oder nach dem neuen abbaut. Gibt das Abmelden zurück.
   */
  function adopt(path: string, receive: (draft: ParkedDraft) => void): () => void {
    adopters.set(path, receive)
    return () => {
      if (adopters.get(path) === receive) adopters.delete(path)
    }
  }

  /** Ein gehaltener Wächter, dessen Feld die Datei nicht mehr hält: Er zählt nicht mehr, ohne dass hier etwas geändert wird. */
  function stale(guard: EditGuard | undefined): boolean {
    for (const entry of parked.values()) if (entry.guard === guard) return !entry.held()
    return false
  }

  /** Auch wenn die neue Ansicht selbst antwortet, hält der alte Texteditor noch einen eigenen Entwurf. */
  const holds = (guard: EditGuard): boolean => parked.get(guard.path)?.guard === guard

  return { park, take, adopt, prune, stale, holds }
}
