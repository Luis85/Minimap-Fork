/** Die Ansicht „Features“ des Backlogs (remote-control/325): ihre Zeilen und was darin auf- und zugeklappt ist. */
import { computed, type ComputedRef, type WritableComputedRef } from 'vue'
import type { RemotePull, RemotePullList } from '../../../../shared/remote/pulls'
import {
  featureBacklog,
  featureFoldState,
  featureLines,
  foldedFeatures,
  needingFeatures,
  toggledLine,
  toggledRest,
  type FeatureSort
} from '../pulls/feature-tree'
import type { PullFilter } from '../pulls/pull-list'
import type { TreeFolds } from '../tree-list'

export function useFeatureView(
  /** Die Arbeit des gewählten Projekts. */
  pulls: ComputedRef<RemotePull[]>,
  list: () => RemotePullList | undefined,
  /** Leer: alle. */
  project: () => string,
  filter: WritableComputedRef<PullFilter>
) {
  /** `undefined` in der anderen Ansicht, und bis der Rechner die Features nennt. */
  const backlog = computed(() => {
    const { epics, features } = list() ?? {}
    if (filter.value.view !== 'features' || !epics || !features) return undefined
    const here = <T extends { project: string }>(items: readonly T[]): T[] =>
      items.filter((item) => !project() || item.project === project())
    return featureBacklog(pulls.value, here(epics), here(features))
  })
  const marks = computed({
    get: () => filter.value.featureFolds,
    set: (featureFolds: TreeFolds) => void (filter.value = { ...filter.value, featureFolds })
  })
  /** „Nach Aufbau“ gibt es hier nicht. */
  const sort = (): FeatureSort => (filter.value.sort === 'own' ? 'own' : 'activity')
  return {
    lines: computed(() => backlog.value && featureLines(backlog.value, marks.value, filter.value.waiting, sort())),
    needing: computed(() => (backlog.value ? needingFeatures(backlog.value).length : 0)),
    folded: computed(() => (backlog.value ? featureFoldState(backlog.value, marks.value) : 'none')),
    foldAll: (): void => void (backlog.value && (marks.value = foldedFeatures(backlog.value, marks.value))),
    fold: (id: string): void => void (backlog.value && (marks.value = toggledLine(backlog.value, marks.value, id))),
    rest: (group: string): void => void (marks.value = toggledRest(marks.value, group))
  }
}
