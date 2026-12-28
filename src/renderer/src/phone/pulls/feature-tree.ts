/**
 * Das Backlog nach Features (remote-control/325): Epics, darunter ihre Features, darunter deren offene Arbeit. Zuerst
 * stehen nur Features da, an denen etwas geschieht. Wer das anders ordnen will, ändert nur diese Datei.
 */
import { pullNeedsYou, type RemoteEpic, type RemoteFeature, type RemotePull } from '../../../../shared/remote/pulls'
import { epicSlot, featureSlot } from './feature-order'
import { foldState, toggled, treeRows, type TreeFolds, type TreeItem, type TreeRow } from '../tree-list'

/** Ab so vielen Features steht Arbeit nur einmal, unter „Übergreifend“. */
const ACROSS = 4

export interface GroupLine extends TreeItem {
  kind: 'group'
  /** Wie bei einem Feature: neben wem es sich ordnen lässt (`feature-order.ts`). */
  slot?: string | undefined
  /** Ein Epic mit seinem Namen, „Übergreifend“ oder „Ohne Epic“. */
  of: RemoteEpic | 'across' | 'loose'
  /** Seine Features, bei „Übergreifend“ seine Arbeit. */
  count: number
}
export interface FeatureLine extends TreeItem {
  kind: 'feature'
  slot?: string | undefined
  feature: RemoteFeature
  /** Die Arbeit, die unter ihm steht. */
  pulls: RemotePull[]
  /** Wie viel davon dich braucht. */
  needing: number
}
interface PullLine extends TreeItem {
  kind: 'pull'
  pull: RemotePull
  /** Zu wie vielen Features sie gehört; nur unter „Übergreifend“. */
  spans?: number
}
/** Holt die `count` übrigen Features dazu oder blendet sie wieder aus. */
interface RestLine extends TreeItem {
  kind: 'rest'
  count: number
  shown: boolean
}
export type BacklogLine = GroupLine | FeatureLine | PullLine | RestLine

interface Group {
  line: GroupLine
  features: FeatureLine[]
  /** An einem seiner Features geschieht etwas. */
  active: boolean
}
interface FeatureBacklog {
  /** Epics in der Rangfolge des Rechners, zuletzt „Ohne Epic“; keine leeren. */
  groups: Group[]
  /** Arbeit an vier und mehr Features. */
  across: PullLine[]
}

const keyOf = (project: string, id: string): string => `${project}/${id}`
/** Die Kennung seiner Zeile; dorthin kehrt die geöffnete Ansicht zurück. */
export const featureRow = ({ project, id }: Pick<RemoteFeature, 'project' | 'id'>): string =>
  `feature/${keyOf(project, id)}`
/** Das Jüngste davon; `undefined`, wenn von keinem etwas bekannt ist. */
function youngest(items: readonly { quietMs?: number | undefined }[]): number | undefined {
  const age = Math.min(...items.map(({ quietMs }) => quietMs ?? Infinity))
  return Number.isFinite(age) ? age : undefined
}
const newest = (a: TreeItem, b: TreeItem): number =>
  a.quietMs === b.quietMs ? 0 : (a.quietMs ?? Infinity) - (b.quietMs ?? Infinity)

/** Ein Feature braucht dich wegen seiner Arbeit (316) oder eines Chats daran ohne Pull Request; wartende Tickets zählen nicht. */
const featureNeedsYou = ({ needing, feature }: FeatureLine): boolean => needing > 0 || feature.chat === 'waiting'
const isActive = ({ pulls, feature }: FeatureLine): boolean => pulls.length > 0 || feature.chat !== undefined

function groupOf(id: string, of: GroupLine['of'], features: FeatureLine[]): Group[] {
  if (!features.length) return []
  const active = features.filter(isActive)
  const slot = typeof of === 'string' ? undefined : epicSlot(of)
  const line: GroupLine = { kind: 'group', id, slot, of, count: features.length, quietMs: youngest(active) }
  return [{ line, features, active: active.length > 0 }]
}

/**
 * Welche Arbeit zu welchem Feature gehört, nach dessen Zeile, und was an vier und mehr ist. Namen, die es nicht gibt,
 * zählen nicht; Arbeit ohne Feature fehlt.
 */
function assigned(pulls: readonly RemotePull[], features: readonly RemoteFeature[]) {
  const inside = new Map<string, RemotePull[]>(features.map((feature) => [featureRow(feature), []]))
  const across: PullLine[] = []
  for (const pull of pulls) {
    const own = [...new Set(pull.features)].flatMap((id) => {
      const list = inside.get(featureRow({ project: pull.project, id }))
      return list ? [list] : []
    })
    if (own.length < ACROSS) for (const list of own) list.push(pull)
    else across.push({ kind: 'pull', id: `across/${pull.id}`, pull, spans: own.length, quietMs: pull.quietMs })
  }
  return { inside, across }
}

/** Ordnet Arbeit und Features unter die Epics. */
export function featureBacklog(
  pulls: readonly RemotePull[],
  epics: readonly RemoteEpic[],
  features: readonly RemoteFeature[]
): FeatureBacklog {
  const { inside, across } = assigned(pulls, features)
  const lines = features.map((feature): FeatureLine => {
    const id = featureRow(feature)
    const own = inside.get(id) ?? []
    const needing = own.filter(pullNeedsYou).length
    return {
      kind: 'feature',
      id,
      slot: featureSlot(feature, epics),
      feature,
      pulls: own,
      needing,
      quietMs: youngest([feature, ...own])
    }
  })
  const groups = epics.flatMap((epic) =>
    groupOf(
      `epic/${keyOf(epic.project, epic.id)}`,
      epic,
      lines.filter(({ feature }) => feature.project === epic.project && feature.epic === epic.id)
    )
  )
  const loose = lines.filter(({ feature }) => feature.epic === undefined)
  return { across, groups: [...groups, ...groupOf('loose', 'loose', loose)] }
}

/** Die Arbeit an einem Feature, wie es sie geöffnet zeigt (326). `across`: an vier und mehr, auch an ihm. */
export function workOn(
  feature: RemoteFeature,
  pulls: readonly RemotePull[],
  features: readonly RemoteFeature[]
): Record<'yours' | 'other' | 'across', RemotePull[]> {
  const { inside, across } = assigned(pulls, features)
  const own = inside.get(featureRow(feature)) ?? []
  return {
    yours: own.filter(pullNeedsYou),
    other: own.filter((pull) => !pullNeedsYou(pull)),
    across: across.flatMap(({ pull }) =>
      pull.project === feature.project && pull.features?.includes(feature.id) ? [pull] : []
    )
  }
}

/** Die Features, die dich brauchen, das am längsten Wartende zuerst. */
export function needingFeatures({ groups }: FeatureBacklog): FeatureLine[] {
  const waited = ({ feature, pulls }: FeatureLine): number =>
    Math.max(
      feature.chat === 'waiting' ? (feature.waitingMs ?? -1) : -1,
      ...pulls.filter(pullNeedsYou).map(({ quietMs }) => quietMs ?? -1)
    )
  return groups.flatMap(({ features }) => features.filter(featureNeedsYou)).toSorted((a, b) => waited(b) - waited(a))
}

/** Arbeit, die in beiden Ansichten gleich aussieht; ihre Kennung nennt hier auch das Feature, denn sie steht vielleicht mehrmals da. */
const workOf = ({ id, pulls }: FeatureLine): PullLine[] =>
  pulls.map((pull) => ({ kind: 'pull', id: `${id}/${pull.id}`, under: id, pull, quietMs: pull.quietMs }))

/**
 * Features und Epics, in denen nichts geschieht, beginnen zugeklappt. `TreeFolds` nennt darum, was von der Vorgabe
 * abweicht: Zugeklapptes mit seiner Kennung, Aufgeklapptes mit `open:`, und mit `more:`, wo auch die übrigen dastehen.
 */
const openMark = (id: string): string => `open:${id}`
const moreMark = (id: string): string => `more:${id}`
const startsShut = ({ groups }: FeatureBacklog, id: string): boolean =>
  groups.every(({ line, active }) => line.id !== id || !active) && id !== 'across'

/** `own`: Epics und Features in der Rangfolge vom Rechner (327); die Arbeit darunter steht immer nach Aktivität. */
export type FeatureSort = 'activity' | 'own'

/** Alle Zeilen in ihrer Folge, dazu, was gerade zugeklappt ist. */
function treeOf(
  backlog: FeatureBacklog,
  marks: TreeFolds,
  sort: FeatureSort = 'activity'
): { items: BacklogLine[]; folds: TreeFolds } {
  const { across, groups } = backlog
  const inOrder = <T extends TreeItem>(a: T, b: T): number => (sort === 'own' ? 0 : newest(a, b))
  const items = groups
    .toSorted((a, b) => Number(a.line.of === 'loose') - Number(b.line.of === 'loose') || inOrder(a.line, b.line))
    .flatMap(({ line, features }): BacklogLine[] => {
      const under = line.id
      const shown = marks.shut.includes(moreMark(under))
      const active = features.filter(isActive)
      const count = features.length - active.length
      const rows = shown ? features : active
      return [
        line,
        ...rows.toSorted(inOrder).flatMap((feature) => [{ ...feature, under }, ...workOf(feature).toSorted(newest)]),
        ...(count ? [{ kind: 'rest' as const, id: `rest/${under}`, under, count, shown }] : [])
      ]
    })
  if (across.length) {
    const all: GroupLine = { kind: 'group', id: 'across', of: 'across', count: across.length }
    const last = items.findIndex(({ id }) => id === 'loose')
    items.splice(last < 0 ? items.length : last, 0, all, ...across.toSorted(newest).map(underAcross))
  }
  const shut = items.flatMap(({ id }) =>
    (startsShut(backlog, id) ? !marks.shut.includes(openMark(id)) : marks.shut.includes(id)) ? [id] : []
  )
  // Der Platz hält die Folge von hier fest: „Übergreifend“ und „Ohne Epic“ stehen unten, auch wenn dort zuletzt etwas geschah.
  return { items: items.map((item, place) => ({ ...item, place })), folds: { shut, before: marks.before } }
}
const underAcross = (line: PullLine): PullLine => ({ ...line, under: 'across' })

/** Die Zeilen der Ansicht; mit dem Schalter nur Features, die dich brauchen, ohne Epics. */
export function featureLines(
  backlog: FeatureBacklog,
  marks: TreeFolds,
  waiting: boolean | undefined,
  sort?: FeatureSort
): TreeRow<BacklogLine>[] {
  if (!waiting) {
    const { items, folds } = treeOf(backlog, marks, sort)
    return treeRows(items, 'own', folds)
  }
  const items = needingFeatures(backlog).flatMap((feature): BacklogLine[] => [feature, ...workOf(feature)])
  const shut = items.flatMap(({ id }) => (marks.shut.includes(openMark(id)) ? [] : [id]))
  return treeRows(
    items.map((item, place) => ({ ...item, place })),
    'own',
    { shut }
  )
}

/** Klappt eine Zeile auf oder zu. */
export const toggledLine = (backlog: FeatureBacklog, marks: TreeFolds, id: string): TreeFolds =>
  toggled(marks, startsShut(backlog, id) ? openMark(id) : id)
/** Zeigt unter diesem Epic auch die übrigen Features, oder nicht mehr. */
export const toggledRest = (marks: TreeFolds, group: string): TreeFolds => toggled(marks, moreMark(group))

/** Wie „Alles zuklappen“ gerade steht (`foldState`). */
export function featureFoldState(backlog: FeatureBacklog, marks: TreeFolds): 'none' | 'open' | 'shut' {
  const { items, folds } = treeOf(backlog, marks)
  return foldState(items, folds)
}
/** Klappt alles zu; ist alles zu, steht danach wieder da, was davor offen war, sonst jedes Epic. */
export function foldedFeatures(backlog: FeatureBacklog, marks: TreeFolds): TreeFolds {
  const groups = [...backlog.groups.map(({ line }) => line.id), 'across']
  if (featureFoldState(backlog, marks) !== 'shut')
    return { shut: groups.filter((id) => !startsShut(backlog, id)), before: marks.shut }
  const back = { shut: marks.before ?? [] }
  if (featureFoldState(backlog, back) !== 'shut') return back
  return { shut: groups.filter((id) => startsShut(backlog, id)).map(openMark) }
}

/** Wie viele unter einer zugeklappten Gruppe dich brauchen: Features, unter „Übergreifend“ Arbeit. */
export const needingBelow = ({ item, below }: TreeRow<BacklogLine>): number =>
  below.filter(
    (one) =>
      (one.kind === 'feature' && featureNeedsYou(one)) ||
      (one.kind === 'pull' && item.id === 'across' && pullNeedsYou(one.pull))
  ).length
