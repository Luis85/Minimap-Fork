/**
 * Das Ansichtsregister im Fenster (oberflaechen-architektur/21, A3): je Typ-ID `<erweiterung>.<name>` die Ansicht mit
 * Daten und Lader, und zu gemerktem Namen und Angaben der Typ, der sie zeigt. Die App merkt weiter die heutigen Namen
 * (Entscheidung 51); teilen sich Ansichten einen, gilt die erste, deren `takes` ja sagt.
 *
 * Eine Erweiterung steht ganz oder gar nicht: Trägt eine ihrer Ansichten eine vergebene Typ-ID, oder teilt sie einen
 * Namen und fehlt einer der Ansichten `takes`, scheitert sie mit `name-conflict`, und was vor ihr steht, bleibt. Der
 * Store `plugin-register` rechnet damit und lässt sie nicht laufen. Ob die Erweiterung einer Ansicht gerade läuft, sagt
 * das Register nicht: Eine abgeschaltete behält ihre Typen, sonst zeigte eine andere ihren Inhalt.
 */
import * as v from 'valibot'
import type { PluginView } from '../../../shared/plugins/define'
import type { FailureReason } from '../../../shared/plugins/failure'
import type { ViewPart } from './view-contract'

/** Eine Ansicht im Register: ihr Teil, ihre Typ-ID, ihre Erweiterung (`id`) und ihre Daten. */
export interface RegisteredView extends ViewPart {
  readonly type: string
  readonly plugin: string
  readonly spec: PluginView
}

/** Der Typ zu Name und Angaben: niemand kennt den Namen, oder keine Ansicht des Namens nimmt die Angaben. */
type ViewTypeRead = { readonly type: string } | { readonly reason: 'unknown-type' | 'invalid-params' }

interface ViewRegister {
  /** Die Ansicht zu einer Typ-ID. */
  get(type: string): RegisteredView | undefined
  /**
   * Der Typ zu gemerktem Namen und Angaben. Ohne `takes` gilt der Name allein; ob die Angaben gültig sind, prüft dann,
   * wer die Ansicht zeigt. Wirft ein `takes`, geht der Fehler an den Aufrufer.
   */
  typeOf(name: string, params: unknown): ViewTypeRead
  /** Die Erweiterungen (`id`), deren Ansichten nicht eingetragen sind, mit Grund. */
  readonly failed: ReadonlyMap<string, FailureReason>
  /**
   * Die Erweiterungen (`id`), die eingetragen sind, auch ohne Ansichten. Steht eine `id` auch in `failed`, trug eine
   * zweite Erweiterung sie: Diese scheitert, die eingetragene läuft weiter.
   */
  readonly entered: ReadonlySet<string>
}

/** Der gemerkte Name, ohne eigenen die Typ-ID. */
const nameOf = ({ spec, type }: RegisteredView): string => spec.name ?? type

/** Ob `views` sich mit den eingetragenen oder untereinander stoßen: gleiche Typ-ID, oder ein Name ohne `takes`. */
function clashes(taken: readonly RegisteredView[], views: readonly RegisteredView[]): boolean {
  const all = [...taken, ...views]
  return views.some((view) => {
    const sharing = all.filter((one) => nameOf(one) === nameOf(view))
    return (
      all.some((one) => one !== view && one.type === view.type) ||
      (sharing.length > 1 && sharing.some((one) => !one.takes))
    )
  })
}

/** Ob die Ansicht diese Angaben zeigt: ohne `takes` immer, sonst erst nach ihrem Schema. */
function takes(view: RegisteredView, params: unknown): boolean {
  if (!view.takes) return true
  const read = v.safeParse(view.spec.params ?? v.object({}), params)
  return read.success && view.takes(read.output)
}

/** Trägt die Ansichten jeder Erweiterung in der Folge der Liste ein; wirft nie. */
export function registerViews(
  parts: readonly { readonly id: string; readonly views?: readonly RegisteredView[] }[]
): ViewRegister {
  const registered: RegisteredView[] = []
  const failed = new Map<string, FailureReason>()
  const entered = new Set<string>()
  for (const { id, views = [] } of parts) {
    if (clashes(registered, views)) failed.set(id, 'name-conflict')
    else {
      entered.add(id)
      registered.push(...views)
    }
  }
  return {
    get: (type) => registered.find((view) => view.type === type),
    typeOf(name, params) {
      const named = registered.filter((view) => nameOf(view) === name)
      const found = named.find((view) => takes(view, params))
      if (found) return { type: found.type }
      return { reason: named.length ? 'invalid-params' : 'unknown-type' }
    },
    failed,
    entered
  }
}
