import { computed } from 'vue'
import type { Messages } from '../../../shared/i18n'
import type { Session } from '../../../shared/session'
import type { TreeRow as AnyTreeRow } from '../sessions/session-tree'
import { busyWordOf, rowInField, rowLabel, type TreeLabelFacts } from '../sessions/session-tree-labels'
import type { ShellEntry } from '../stores/shells'
import { shellStateWord } from '../terminal/shell-facts'

type TreeRow = AnyTreeRow<Session>

/** Was die Zeilen über den Baum hinaus wissen; die Komponente reicht die Stores herein. */
interface LabelSources {
  words: () => Messages
  /** Steht die Session schon in einem Feld der Anordnung (app-rahmen/39)? */
  inField: (session: Session) => boolean
  /** Steht die Shell in einem Feld der gezeigten Anordnung? */
  shellInField: (id: string) => boolean
  shell: (id: string) => ShellEntry | undefined
  /** Hat die Shell im aktiven Feld die Tastatur? */
  shellHasKeys: (id: string) => boolean
  currentKey: () => string | undefined
  sessionBusy: (id: Session['id']) => string | undefined
  foldArchiving: (key: string) => boolean
}

/**
 * Was eine Zeile des Session-Baums zeigt und Vorlesern sagt (infrastructure/24): ob sie in einem
 * Feld steht, ob sie die aktuelle ist, ihr `aria-label` und was gerade an ihr läuft.
 */
export function useSessionTreeLabels(sources: LabelSources) {
  /** Der Zustand der Shell als Wort, ohne Farbe allein (Entscheidung 8). */
  const shellWord = (id: string): string =>
    shellStateWord(sources.shell(id) ?? { state: 'ended' }, sources.words().environment.shell)
  const facts = computed<TreeLabelFacts>(() => ({
    words: sources.words(),
    inField: sources.inField,
    shellInField: sources.shellInField,
    shellWord,
    sessionBusy: sources.sessionBusy,
    foldArchiving: sources.foldArchiving
  }))
  const inFieldRow = (row: TreeRow): boolean => rowInField(row.node, sources)
  /** Die Shell im aktiven Feld ist hervorgehoben wie die aktuelle Session. */
  const currentRow = (row: TreeRow): boolean =>
    row.node.kind === 'shell' ? sources.shellHasKeys(row.node.shell.id) : row.node.key === sources.currentKey()
  const labelOf = (row: TreeRow): string => rowLabel(row, facts.value)
  const busyWord = (node: TreeRow['node']): string | undefined => busyWordOf(node, facts.value)

  return { shellWord, inFieldRow, currentRow, labelOf, busyWord }
}
