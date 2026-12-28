/**
 * Was eine Ansicht aus Minimaps Datenordner zeigt (agenten-zugriff/65). `view.show` und `view.capture` nehmen keinen Pfad;
 * sie zeigen, was der Mensch geöffnet hat, und haben darum ihre eigene Regel: Eine solche Fläche nennt nur ihre Art, und
 * ein Fenster damit gibt kein Bild. Der Besitzer sieht alles.
 *
 * Eine Datei mit Zugangsdaten (agenten-zugriff/73) darf `view.show` nennen, denn nur ihr Inhalt ist zu. Ein Bild gibt es
 * von einem Fenster, das sie zeigt, ebenso wenig.
 */
import { isAbsolute, join } from 'node:path'
import type { Caller } from '../../../shared/agent-api/caller'
import { MAX_VIEW_TITLE, type ShownFiles, type ShownSubject, type ViewSubject } from '../../../shared/agent-api/view'
import type { AbsolutePath } from '../../../shared/brands'
import { REPO_CONFIG_PATH } from '../../../shared/workflow/model'
import type { DataFolder } from '../../ports/data-folder'
import type { ViewState } from '../../view'

type SubjectOf<K extends ViewSubject['kind']> = ViewSubject & { kind: K }
/** Der Ordner des Boards in der Umgebung; `undefined`, wenn er sich nicht lesen lässt. */
export type BoardRootOf = (environment: AbsolutePath) => Promise<string | undefined>

/** Eine Fläche, deren Pfad sich nicht bestimmen lässt: im Zweifel gesperrt. */
const UNCLEAR = 'unclear'
type Paths = readonly string[] | typeof UNCLEAR
const none = (): Paths => []

/** Ein Feature nennt nur seinen Ordnernamen; ein gekürzter passt zu keinem Ordner. */
function featurePaths({ feature, ticket }: SubjectOf<'board'>, root: string | undefined): Paths {
  if (root === undefined || feature.length >= MAX_VIEW_TITLE) return UNCLEAR
  return [...(feature ? [join(root, feature)] : []), ...(ticket === undefined ? [] : [ticket])]
}

/**
 * Die Pfade, die eine Fläche nennt, je Art: Eine neue Art ohne Zeile lässt der Typ nicht zu. Titel (Session, Terminal,
 * Lauf, Seite) sind keine Pfade.
 */
const PATHS: { readonly [K in ViewSubject['kind']]: (subject: SubjectOf<K>, root: string | undefined) => Paths } = {
  grid: none,
  file: ({ entry }) => [entry],
  diff: ({ entry }) => [entry],
  session: none,
  shell: none,
  run: none,
  board: featurePaths,
  // Ein Epic steht in der Konfiguration des Boards.
  features: ({ epic }) => (epic === undefined ? [] : [REPO_CONFIG_PATH]),
  review: ({ path }) => (path === null ? [] : [path]),
  worktree: ({ path }) => (path === null ? [] : [path]),
  page: none
}
const pathsOf = (subject: ViewSubject, root: string | undefined): Paths =>
  (PATHS[subject.kind] as (subject: ViewSubject, root: string | undefined) => Paths)(subject, root)

type HiddenKind = Extract<ShownSubject['kind'], 'file' | 'diff' | 'board' | 'review' | 'worktree'>

export function privateFiles(dataFolder: DataFolder | undefined, caller: Caller, boardRootOf: BoardRootOf) {
  async function isClosed(environment: string, path: string): Promise<boolean> {
    if (!dataFolder) return false
    const full = isAbsolute(path) ? path : join(environment, path)
    // Ein Diff nennt auch, was es nicht mehr gibt, und ein Verweis nennt sein Ziel.
    return (await dataFolder.closed(full, caller)) || dataFolder.closed(full, caller, { follow: false })
  }
  /** Zeigte ein Bild davon den Inhalt einer Datei mit Zugangsdaten? */
  const showsCredentials = async (environment: string, path: string): Promise<boolean> =>
    (await dataFolder?.credentials(isAbsolute(path) ? path : join(environment, path), caller, {
      projects: [environment]
    })) === true
  const anyCredentials = async (environment: string, paths: readonly string[]): Promise<boolean> =>
    (await Promise.all(paths.map((path) => showsCredentials(environment, path)))).includes(true)
  const anyClosed = async (environment: string, paths: readonly string[]): Promise<boolean> =>
    (await Promise.all(paths.map((path) => isClosed(environment, path)))).includes(true)

  /** Nennt die Fläche etwas Gesperrtes? */
  async function hides(environment: AbsolutePath, subject: ViewSubject): Promise<boolean> {
    if (!dataFolder) return false
    const root = subject.kind === 'board' ? await boardRootOf(environment) : undefined
    const paths = pathsOf(subject, root)
    return paths === UNCLEAR || anyClosed(environment, paths)
  }

  async function shown(environment: AbsolutePath, subject: ViewSubject): Promise<ShownSubject> {
    if (!(await hides(environment, subject))) return subject
    // Ohne ihren Pfad bleibt nur die Art; die übrigen Arten nennen keinen.
    return subject.kind === 'features' ? { kind: 'features' } : { kind: subject.kind as HiddenKind }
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
    async inView({ environment, subject, panes = [] }: Pick<ViewState, 'environment' | 'subject' | 'panes'>) {
      const all = [subject, ...panes]
      const entries = all.flatMap((one) => (one.kind === 'file' || one.kind === 'diff' ? [one.entry] : []))
      if (await anyCredentials(environment, entries)) return true
      return (await Promise.all(all.map((one) => hides(environment, one)))).includes(true)
    },
    /**
     * Zeigt das Fenster nach seiner Antwort etwas Gesperrtes? Eine Fläche, die es nur als `other` nennt, zählt, wo der
     * Datenordner in der Umgebung liegt oder sie in ihm. Ein Begleiter kann zusätzlich einen anderen Arbeitsordner
     * zeigen. Ist einer davon unbekannt, bleibt die Aufnahme gesperrt.
     */
    async inWindow(environment: string, files: ShownFiles): Promise<boolean> {
      const roots = files.companionRoots
      if (!dataFolder) return roots !== undefined
      if (roots === null || roots?.length === 0) return true
      if ((files.other || roots) && (await dataFolder.closed(environment, caller, { tree: true }))) return true
      for (const root of new Set(roots)) {
        if (!isAbsolute(root) || (await dataFolder.closed(root, caller, { tree: true }))) return true
      }
      return (await anyCredentials(environment, files.entries)) || anyClosed(environment, files.entries)
    }
  }
}
