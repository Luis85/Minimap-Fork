/**
 * Was das Backlog zeigt (remote-control/19, 48, 317): ein Baum in der gewählten Folge (`tree-list.ts`), mit dem Schalter
 * oder einer Stufe eine flache Liste. Wer die Liste anders ordnen will, ändert nur diese beiden Dateien.
 */
import { pullNeedsYou, type RemotePull, type RemotePullList } from '../../../../shared/remote/pulls'
import { treeRows, type TreeFolds, type TreeRow, type TreeSort } from '../tree-list'

/** Was außer dem Projekt gilt; was fehlt, schränkt nicht ein. */
export interface PullFilter {
  /** Nur, was auf dich wartet, das älteste zuerst. */
  waiting?: true | undefined
  stage?: NonNullable<RemotePull['stage']> | undefined
  sort: TreeSort
  folds: TreeFolds
}
export const noFilter = (): PullFilter => ({ sort: 'activity', folds: { shut: [] } })
/** Eine flache Liste ohne Baum. */
export const isFlat = ({ waiting, stage }: PullFilter): boolean => !!(waiting || stage)

/** Die Pull Requests des Projekts (leer: aller). */
export const pullsIn = (rows: readonly RemotePull[], project: string): RemotePull[] =>
  rows.filter((pull) => !project || pull.project === project)

/** Die Zeilen der Liste. Wovon keine Änderung bekannt ist, steht am Ende. */
export function pullLines(rows: readonly RemotePull[], filter: PullFilter): TreeRow<RemotePull>[] {
  const { waiting, stage, sort, folds } = filter
  if (!isFlat(filter)) return treeRows(rows, sort, folds)
  const chosen = rows
    .filter((pull) => (!waiting || pullNeedsYou(pull)) && (!stage || pull.stage === stage))
    .toSorted((a, b) => {
      const ages = [a.quietMs, b.quietMs].map((age) => age ?? (waiting ? -1 : Infinity)) as [number, number]
      const newest = ages[0] === ages[1] ? 0 : ages[0] - ages[1]
      if (waiting) return -newest
      return sort === 'own' ? (a.place ?? -1) - (b.place ?? -1) || newest : newest
    })
  return chosen.map((item) => ({ item, depth: 0, below: [], shut: false }))
}

/** Wie alt der Abgleich ist. Git ist die Grundlage: Das Alter von GitHub zählt nur, solange noch nichts geholt ist. */
export const syncAge = ({ fetchedMs, fetchFailed, syncedMs }: RemotePullList['projects'][number]): number | undefined =>
  fetchedMs ?? (fetchFailed ? undefined : syncedMs)
