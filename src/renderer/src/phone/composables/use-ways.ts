/** Die Wege zwischen Session, neuem Chat und Pull Request: was übereinander aufgeht und wohin „Zurück“ führt. */
import { computed, type Ref } from 'vue'
import type { RemoteRow } from '../../../../shared/remote'
import type { RemotePull } from '../../../../shared/remote/pulls'
import type { Continuation, Route } from '../route'
import type { useRoute } from './use-route'
import { useNotice } from './use-notice'
import { useSuggestion } from './use-suggestion'
import { createRow } from './use-view-focus'

interface Ways extends Pick<ReturnType<typeof useRoute>, 'route' | 'trail'> {
  /** Ohne Fokussprung. */
  move: ReturnType<typeof useRoute>['go']
  /** `from`: die Kennung der Zeile, zu der es zurückgeht. */
  go: (next: Route, from?: string, over?: boolean) => void
  /** Wählt das Projekt des Hauptchats. */
  choose: (project: string) => void
  /** Nicht abgeschickte Nachrichten, je Session und je Formular. */
  drafts: Map<string, string>
  orders: Map<string, string>
  /** Die Sessions der Liste. */
  rows: Readonly<Ref<readonly RemoteRow[] | undefined>>
  /** Die Pull Requests, die das Backlog kennt. */
  pulls: Readonly<Ref<readonly RemotePull[] | undefined>>
}

export function useWays({ route, trail, move, go, choose, drafts, orders, rows, pulls }: Ways) {
  const { suggest, withdraw } = useSuggestion()
  /** Woher man eine Session öffnete: der Pull Request oder die Liste. */
  function origin(): Route {
    const { tab, pull, part } = route.value
    return { tab, ...(pull && { pull }), ...(pull && part && { part }) }
  }
  /** Was am Geöffneten zu sehen ist; der Weg dorthin bleibt derselbe. */
  function show({ part, draft }: Pick<Route, 'part' | 'draft'>): void {
    const { part: _part, draft: _draft, ...rest } = route.value
    move({ ...rest, ...(part && { part }), ...(draft && { draft }) })
  }
  const showDraft = (on: boolean): void => show(on ? { draft: true } : {})
  /** Der gewählte Reiter des Pull Requests. */
  const part = computed(() => route.value.part ?? 'overview')
  /** Zurück zu dem, worüber das Formular liegt. */
  function closeForm(): void {
    const { session, pull } = route.value
    go({ ...origin(), ...(session && { session }) }, session || pull ? undefined : createRow)
  }
  /** Der Pull Request einer Session; bis ihn jemand gelesen hat (`known`: die Session selbst), öffnet sich nur die Liste. */
  function openPull(project: string, number: number | undefined, known?: RemotePull): void {
    const pull = known ?? pulls.value?.find((item) => item.number === number && item.project === project)
    if (pull) go({ tab: 'pulls', pull }, undefined, true)
    else go({ tab: 'pulls' })
  }
  /** Zurück ins Gespräch, aus dem er aufging, sonst in die Liste. */
  function closePull(id: string): void {
    const { routes, index } = trail.value
    const under = routes[index - 1]
    if (under?.session && !under.pull) go(under)
    else go({ tab: 'pulls' }, id)
  }
  /** Wartet die Session auf eine Antwort, ist ihr Eingabefeld dafür da, nicht für den Vorschlag. */
  function openSession(row: RemoteRow, suggested?: string): void {
    go({ ...origin(), session: row })
    if (row.status !== 'needs-you') suggest(drafts, row.id, suggested)
  }
  /** Die nächste Session, die wartet; ein Hauptchat steht nur im gewählten Projekt da. */
  function openNext(row: RemoteRow): void {
    if (row.main !== undefined) choose(row.main)
    go({ tab: row.main === undefined ? 'sessions' : 'chat', session: row })
  }
  /** Ein neuer Chat im geöffneten Pull Request. */
  function openForm(from: Continuation, suggested?: string): void {
    const { pull } = route.value
    go({ ...origin(), form: true, from })
    if (pull) suggest(orders, pull.id, suggested)
  }
  useNotice({
    rows,
    pulls,
    showPulls: () => go({ tab: 'pulls' }),
    openSession: openNext,
    openPull: (pull) => go({ tab: 'pulls', pull })
  })
  return { origin, show, showDraft, part, closeForm, openPull, closePull, openSession, openNext, openForm, withdraw }
}
