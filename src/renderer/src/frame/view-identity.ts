/**
 * Welcher Inhalt derselbe ist und wo er zuhause ist (oberflaechen-architektur/23, A15, Entscheidungen 105, 107 und 112).
 * Einmalig ist, was `identity` in den Daten einer Ansicht nennt, auch über Ansichten hinweg: Terminal, Chat und
 * Leseansicht einer Session sind ein Inhalt. Reine Logik ohne Vue. Noch ruft sie keine Region: Bis zu ihrem Umzug
 * rechnen Felder und rechte Leiste mit `sameThing` und `sidebar-follow.ts` (Tickets 34 bis 36).
 */
import type { PaneId } from '../../../shared/pane'
import { heldOf } from './held-contents'
import type { Frame } from './main-view'
import type { ViewTarget } from './view-contract'
import type { RegisteredView, ViewRegister } from './view-register'
import { dataKey, readNamed, readView } from './view-showing'

/**
 * Woran zwei Ansichten denselben Inhalt erkennen. Fehlt `identity` oder die eigene Angabe, zählen Art und alle Angaben.
 * Verglichen wird wie in `ViewHost`; wirft wie dort bei Angaben, die keine Daten sind.
 */
export function identityOf(view: RegisteredView, params: unknown): string {
  const { identity } = view.spec
  const source: object = Object(params)
  const value: unknown =
    identity && Object.hasOwn(source, identity.param) ? Reflect.get(source, identity.param) : undefined
  return identity && value !== undefined && value !== null
    ? dataKey([identity.of, value])
    : dataKey([view.type, params, null])
}

/** Ein Platz, der einen Inhalt zeigen will; `nested`: in einer anderen Ansicht, etwa die Kachel der Übersicht. */
interface Claim {
  readonly region: 'right' | 'pane' | 'nested'
  /** Gerade nicht zu sehen: Er meldet sich nicht, und der Inhalt darf woanders sein. */
  readonly hidden?: boolean
}

const RANK: readonly Claim['region'][] = ['right', 'pane', 'nested']

/** Wer den Inhalt bekommt, wenn sich mehrere Plätze zugleich melden: rechte Leiste vor Feld vor Kachel, dann der erste. */
export function homeOf<C extends Claim>(claims: readonly C[]): C | undefined {
  const seen = claims.filter(({ hidden }) => !hidden)
  for (const region of RANK) {
    const home = seen.find((claim) => claim.region === region)
    if (home) return home
  }
  return undefined
}

/** Wohin das Öffnen im Arbeitsbereich führt. */
interface Opening {
  /** Der Tab und das Feld, die den Inhalt schon zeigen; ohne `tab` bekommt er einen neuen Platz. */
  readonly tab?: number
  readonly pane?: PaneId
  /** Er steht in der rechten Leiste, und das Öffnen holt ihn dort heraus (Entscheidung 112). */
  readonly fromRight: boolean
}

/**
 * Öffnet ein Ziel im Arbeitsbereich: beim bestehenden Feld oder Tab, der vordere Tab zuerst. `right` ist, was die rechte
 * Leiste zeigt. `undefined`: Niemand kennt das Ziel.
 */
export function openingOf(
  register: ViewRegister,
  frame: Frame,
  right: ViewTarget | undefined,
  target: ViewTarget
): Opening | undefined {
  const wanted = readView(register, target.view, target.params)
  if (!('view' in wanted)) return undefined
  const key = identityOf(wanted.view, wanted.params)
  const isIt = (read: ReturnType<typeof readView>): boolean =>
    'view' in read && identityOf(read.view, read.params) === key
  const front = frame.tabs.front
  const found = heldOf(frame)
    // Das Board hinter „◀“ ist kein Platz; ein Feld unter einem Overlay ist einer.
    .filter(({ covered, pane, unresolved }) => !unresolved && (!covered || pane !== undefined))
    .toSorted((a, b) => Number(b.tab === front) - Number(a.tab === front))
    .find(({ name, params }) => isIt(readNamed(register, name, params)))
  return {
    ...(found && { tab: found.tab, ...(found.pane !== undefined && { pane: found.pane }) }),
    fromRight: !!right && isIt(readView(register, right.view, right.params))
  }
}
