/** Die Wege zwischen Session, neuem Chat und Pull Request: was übereinander aufgeht und wohin „Zurück“ führt. */
import type { Ref } from 'vue'
import type { RemotePull } from '../../../../shared/remote/pulls'
import type { Route } from '../route'
import type { useRoute } from './use-route'
import { createRow } from './use-view-focus'

interface Ways extends Pick<ReturnType<typeof useRoute>, 'route' | 'trail'> {
  /** Ohne Fokussprung. */
  move: ReturnType<typeof useRoute>['go']
  /** `from`: die Kennung der Zeile, zu der es zurückgeht. */
  go: (next: Route, from?: string, over?: boolean) => void
  /** Die Pull Requests, die das Backlog kennt. */
  pulls: Readonly<Ref<readonly RemotePull[] | undefined>>
}

export function useWays({ route, trail, move, go, pulls }: Ways) {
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
  return { origin, show, closeForm, openPull, closePull }
}
