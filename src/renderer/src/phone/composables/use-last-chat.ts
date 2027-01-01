/**
 * Der Chat, in den der Chat-Knopf zurückführt (remote-control/306): der zuletzt offene, bis man ihn mit „Zurück“ verlässt
 * oder die Liste sieht. Er lebt nur im Speicher der Seite; nach einem Neustart hilft „Weiter, wo du warst“.
 */
import { watch, type Ref } from 'vue'
import type { RemoteRow } from '../../../../shared/remote'
import { depthOf, isOpen, type Route } from '../route'
import type { ScrollPlace } from './use-kept-scroll'

interface Parts {
  route: Readonly<Ref<Route>>
  rows: Readonly<Ref<RemoteRow[] | undefined>>
  /** Das gewählte Projekt. */
  project: Readonly<Ref<string>>
  /** Wo man an der Stelle im Verlauf las. */
  reading: () => ScrollPlace
}

/** Nichts liegt über dem Gespräch: Dann gehört die Leseposition ihm. */
const isPlain = ({ tab, session, pull }: Route, depth: number): boolean =>
  depth === depthOf({ tab, ...(session && { session }), ...(pull && { pull }) })

export function useLastChat({ route, rows, project, reading }: Parts) {
  let kept: { id: string; project: string; place: ScrollPlace } | undefined

  /** Der Weg zurück schließt den Chat, statt ihn zu verlassen. */
  const isLeft = (next: Route, before?: Route): boolean =>
    (next.tab === 'chats' && !isOpen(next)) ||
    (!!before?.session && (next.tab === before.tab || !!before.aside || next.tab === 'home'))
  watch(
    route,
    (next, before) => {
      const { session } = next
      if (!session) {
        if (isLeft(next, before)) kept = undefined
        return
      }
      const plain = isPlain(next, depthOf(next))
      if (!plain && kept?.id === session.id) return
      kept = { id: session.id, project: session.project, place: plain ? reading() : {} }
    },
    { immediate: true, flush: 'sync' }
  )
  watch(project, (name) => {
    if (kept && kept.project !== name) kept = undefined
  })

  /** Der gemerkte Chat, solange ihn die Liste führt. Kennt sie ihn nicht, bleibt er gemerkt: Der Rechner startet vielleicht gerade neu. */
  function find(): { session: RemoteRow; place: ScrollPlace } | undefined {
    if (kept?.project !== project.value) return undefined
    const session = rows.value?.find(({ id }) => id === kept?.id)
    return kept && session && !session.closed ? { session, place: kept.place } : undefined
  }
  /** Ein Wechsel über die Leiste verlässt den Chat nur kurz. */
  function keeping(leave: () => void): void {
    const held = kept
    leave()
    kept = held
  }
  return { find, keeping, forget: () => (kept = undefined) }
}
