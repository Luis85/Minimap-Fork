/**
 * Was eine Ansicht aus Minimaps Datenordner zeigt (agenten-zugriff/65). `view.show` und `view.capture` nehmen keinen Pfad;
 * sie zeigen, was der Mensch geöffnet hat, und haben darum ihre eigene Regel: Eine solche Fläche nennt nur ihre Art, und
 * ein Fenster damit gibt kein Bild. Der Besitzer sieht alles.
 */
import { isAbsolute, join } from 'node:path'
import type { Caller } from '../../../shared/agent-api/caller'
import type { ShownFiles, ShownSubject, ViewSubject } from '../../../shared/agent-api/view'
import type { DataFolder } from '../../ports/data-folder'
import type { ViewState } from '../../view'

/** Die Pfade, die eine Fläche nennt. */
function pathsOf(subject: ViewSubject): string[] {
  if (subject.kind === 'file' || subject.kind === 'diff') return [subject.entry]
  if (subject.kind === 'board') return subject.ticket === undefined ? [] : [subject.ticket]
  if (subject.kind === 'review' || subject.kind === 'worktree') return subject.path === null ? [] : [subject.path]
  return []
}

export function privateFiles(dataFolder: DataFolder | undefined, caller: Caller) {
  async function isClosed(environment: string, path: string): Promise<boolean> {
    if (!dataFolder) return false
    const full = isAbsolute(path) ? path : join(environment, path)
    // Ein Diff nennt auch, was es nicht mehr gibt, und ein Verweis nennt sein Ziel.
    return (await dataFolder.closed(full, caller)) || dataFolder.closed(full, caller, { follow: false })
  }
  const anyClosed = async (environment: string, paths: readonly string[]): Promise<boolean> =>
    (await Promise.all(paths.map((path) => isClosed(environment, path)))).includes(true)

  async function shown(environment: string, subject: ViewSubject): Promise<ShownSubject> {
    if (!(await anyClosed(environment, pathsOf(subject)))) return subject
    // Nur diese Arten nennen einen Pfad.
    return { kind: subject.kind as Extract<ShownSubject['kind'], 'file' | 'diff' | 'board' | 'review' | 'worktree'> }
  }

  return {
    /** Die Flächen einer Ansicht, jede gesperrte nur mit ihrer Art. */
    async subjects({ environment, subject, panes = [] }: Pick<ViewState, 'environment' | 'subject' | 'panes'>) {
      const [first, others] = await Promise.all([
        shown(environment, subject),
        Promise.all(panes.map((pane) => shown(environment, pane)))
      ])
      return { subject: first, panes: others }
    },
    /** Zeigt die Ansicht selbst etwas Gesperrtes? */
    inView: ({ environment, subject, panes = [] }: Pick<ViewState, 'environment' | 'subject' | 'panes'>) =>
      anyClosed(environment, [subject, ...panes].flatMap(pathsOf)),
    /**
     * Zeigt das Fenster nach seiner Antwort etwas Gesperrtes? Eine Fläche, die es nur als `other` nennt, zählt, wo der
     * Datenordner in der Umgebung liegt oder sie in ihm: Anderswo kann sie nichts daraus nennen.
     */
    async inWindow(environment: string, files: ShownFiles): Promise<boolean> {
      if (!dataFolder) return false
      if (files.other && (await dataFolder.closed(environment, caller, { tree: true }))) return true
      return anyClosed(environment, files.entries)
    }
  }
}
