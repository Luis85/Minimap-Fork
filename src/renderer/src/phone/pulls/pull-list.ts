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
  /** `done`: statt der offenen die erledigten (`use-past-pulls.ts`). */
  stage?: NonNullable<RemotePull['stage']> | 'done' | undefined
  sort: TreeSort
  folds: TreeFolds
  /** Dasselbe für „Nach Aufbau“: Der Baum dort ist ein anderer. */
  stackFolds: TreeFolds
  /** Statt der Arbeit für sich die Features mit ihr (`feature-tree.ts`) oder die Roadmap des Projekts. */
  view?: 'features' | 'roadmap' | undefined
  /** Was dort von der Vorgabe abweicht. */
  featureFolds: TreeFolds
}
export const noFilter = (): PullFilter => ({
  sort: 'activity',
  folds: { shut: [] },
  stackFolds: { shut: [] },
  featureFolds: { shut: [] }
})
/** Eine flache Liste ohne Baum. */
export const isFlat = ({ waiting, stage, view }: PullFilter): boolean => !!(waiting || (stage && !view))
/** Statt der offenen Arbeit steht die erledigte da. */
export const isDone = ({ stage, view }: PullFilter): boolean => stage === 'done' && !view

/** Der Baum zeigt, was worauf aufbaut; er lässt sich nur lesen. */
export const isStack = (filter: PullFilter): boolean => filter.sort === 'stack' && !isFlat(filter) && !filter.view
/** Was im Baum, der gerade gilt, zugeklappt ist, und derselbe Filter mit anderem. */
export const foldsOf = (filter: PullFilter): TreeFolds => (isStack(filter) ? filter.stackFolds : filter.folds)
export const withFolds = (filter: PullFilter, folds: TreeFolds): PullFilter =>
  isStack(filter) ? { ...filter, stackFolds: folds } : { ...filter, folds }

/** Die Pull Requests des Projekts (leer: aller). */
export const pullsIn = (rows: readonly RemotePull[], project: string): RemotePull[] =>
  rows.filter((pull) => !project || pull.project === project)

/** Die Zeilen der Liste; für „Nach Aufbau“ sind `rows` schon so eingeordnet (`stacked`). Wovon keine Änderung bekannt ist, steht am Ende. */
export function pullLines(rows: readonly RemotePull[], filter: PullFilter): TreeRow<RemotePull>[] {
  const { waiting, stage, sort } = filter
  if (!isFlat(filter)) return treeRows(rows, sort, foldsOf(filter))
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
