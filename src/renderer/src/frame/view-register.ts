/**
 * Das Ansichtsregister im Fenster (oberflaechen-architektur/21, A3): je Typ-ID `<erweiterung>.<name>` die Ansicht mit
 * Daten und Lader, und zu gemerktem Namen und Angaben der Typ, der sie zeigt. Die App merkt weiter die heutigen Namen
 * (Entscheidung 51); teilen sich Ansichten einen, gilt die erste, deren `takes` ja sagt.
 *
 * Eine Ansicht mit `files` kommt vor allen ohne, gleich in welcher Folge sie angemeldet sind, und braucht kein `takes`:
 * Es gilt die Endung der Datei aus der Angabe `path`, der heutigen des Feldinhalts `file`, gerechnet wie bei
 * `paneKinds` (`hasEnding`). Belegen zwei dieselbe, gilt die frühere unter den laufenden.
 *
 * Eine Erweiterung steht ganz oder gar nicht: Trägt eine ihrer Ansichten eine vergebene Typ-ID, oder teilen sich
 * Ansichten ohne `files` einen Namen und fehlt einer `takes`, scheitert sie mit `name-conflict`, und was vor ihr steht,
 * bleibt. Der Store `plugin-register` rechnet damit und lässt sie nicht laufen. Ob die Erweiterung einer Ansicht gerade
 * läuft, sagt das Register nicht: Eine abgeschaltete behält ihre Typen, sonst zeigte eine andere ihren Inhalt. Nur
 * eine Ansicht mit `files` fällt mit ihr weg, denn dann zeigt das Feld die Datei wie heute allgemein.
 */
import * as v from 'valibot'
import type { PluginView } from '../../../shared/plugins/define'
import type { FailureReason } from '../../../shared/plugins/failure'
import { hasEnding } from '../../../shared/plugins/registry'
import type { ViewPart } from './view-contract'

/** Eine Ansicht im Register: ihr Teil, ihre Typ-ID, ihre Erweiterung (`id`) und ihre Daten. */
export interface RegisteredView extends ViewPart {
  readonly type: string
  readonly plugin: string
  readonly spec: PluginView
}

/** Der Typ zu Name und Angaben: niemand kennt den Namen, oder keine Ansicht des Namens nimmt die Angaben. */
type ViewTypeRead = { readonly type: string } | { readonly reason: 'unknown-type' | 'invalid-params' }

export interface ViewRegister {
  /** Alle eingetragenen Ansichten, in der Folge der Anmeldung. */
  readonly all: readonly RegisteredView[]
  /** Die Ansicht zu einer Typ-ID. */
  get(type: string): RegisteredView | undefined
  /**
   * Der Typ zu gemerktem Namen und Angaben. Ohne `takes` gilt der Name allein; ob die Angaben gültig sind, prüft dann,
   * wer die Ansicht zeigt; ebenso bei `files`, dort zählt nur `path`. Wirft ein `takes`, geht der Fehler an den
   * Aufrufer. Für Tabtitel und Hinweise gilt `running`: keinen Code abgeschalteter Erweiterungen rufen.
   */
  typeOf(name: string, params: unknown, scope?: 'running'): ViewTypeRead
  /** Die Erweiterungen (`id`), deren Ansichten nicht eingetragen sind, mit Grund. */
  readonly failed: ReadonlyMap<string, FailureReason>
  /**
   * Die Erweiterungen (`id`), die eingetragen sind, auch ohne Ansichten. Steht eine `id` auch in `failed`, trug eine
   * zweite Erweiterung sie: Diese scheitert, die eingetragene läuft weiter.
   */
  readonly entered: ReadonlySet<string>
  /**
   * Die eingetragenen Teile selbst: Tragen zwei dieselbe `id`, unterscheidet nur das sie. Von einem Teil, der hier
   * fehlt, gilt kein Beitrag (Store `plugin-slots`).
   */
  readonly enteredParts: ReadonlySet<object>
}

/** Der gemerkte Name, ohne eigenen die Typ-ID. */
const nameOf = ({ spec, type }: RegisteredView): string => spec.name ?? type

/** Ob die Ansicht Dateien an ihrer Endung nimmt; eine leere Liste zählt wie keine. */
const hasFiles = ({ spec }: RegisteredView): boolean => (spec.files ?? []).length > 0

/**
 * Ob `views` sich mit den eingetragenen oder untereinander stoßen: gleiche Typ-ID, oder ein Name ohne `takes`.
 * Ansichten mit `files` teilen einen Namen frei.
 */
function clashes(taken: readonly RegisteredView[], views: readonly RegisteredView[]): boolean {
  const all = [...taken, ...views]
  return views.some((view) => {
    const sharing = all.filter((one) => !hasFiles(one) && nameOf(one) === nameOf(view))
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

/** Die Angabe, aus der die Datei einer Ansicht mit `files` kommt: `path`, wie im Feldinhalt `file`. */
const fileParams = v.object({ path: v.string() })

/** Ob die Datei aus den Angaben eine Endung der Ansicht trägt. */
const showsFile = ({ spec }: RegisteredView, params: unknown): boolean =>
  v.is(fileParams, params) && hasEnding(params.path, spec.files ?? [])

/**
 * Trägt die Ansichten jeder Erweiterung in der Folge der Liste ein; wirft nie. `runs` sagt, ob eine Erweiterung läuft;
 * gefragt wird erst in `typeOf`, für Ansichten mit `files` und beim Sammeln der Hinweise.
 */
export function registerViews(
  parts: readonly { readonly id: string; readonly views?: readonly RegisteredView[] }[],
  runs: (plugin: string) => boolean = () => true
): ViewRegister {
  const registered: RegisteredView[] = []
  const failed = new Map<string, FailureReason>()
  const entered = new Set<string>()
  const enteredParts = new Set<object>()
  for (const part of parts) {
    const { id, views = [] } = part
    if (clashes(registered, views)) failed.set(id, 'name-conflict')
    else {
      entered.add(id)
      enteredParts.add(part)
      registered.push(...views)
    }
  }
  return {
    all: registered,
    get: (type) => registered.find((view) => view.type === type),
    typeOf(name, params, scope) {
      const named = registered.filter((view) => nameOf(view) === name)
      const file = named.find((view) => showsFile(view, params) && runs(view.plugin) && takes(view, params))
      if (file) return { type: file.type }
      for (const view of named) {
        if (hasFiles(view)) continue
        // Anders als bei Dateien behält eine abgeschaltete Ansicht den Namen. Ohne ihr `takes`
        // wissen wir nicht, ob die nächste ihn verwenden darf. Dann gibt es am Tab keine Auskunft.
        if (scope === 'running' && !runs(view.plugin)) break
        if (takes(view, params)) return { type: view.type }
      }
      return { reason: named.length ? 'invalid-params' : 'unknown-type' }
    },
    failed,
    entered,
    enteredParts
  }
}
