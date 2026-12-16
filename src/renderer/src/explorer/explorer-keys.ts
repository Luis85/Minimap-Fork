/**
 * Was eine Pfeil- oder Seitentaste im Datei-Baum tut, in einem Ergebnis, das `FileExplorer.vue` nur noch
 * umsetzt. Die Ziele rechnet `explorer-navigation.ts`. Rein, ohne Oberfläche.
 */
import { jumpsByTyping, leftTarget, pageTarget, rightTarget, type TreeRow } from './explorer-navigation'

export type { TreeRow }

/**
 * Was eine Taste tut: den Cursor ab `index` in Richtung `step` auf den nächsten Eintrag setzen,
 * den Ordner auf- oder zuklappen (`toggle`) oder nichts (`stay`, die Taste gilt trotzdem als genutzt).
 */
type TreeMove = { kind: 'move'; index: number; step: 1 | -1 } | { kind: 'toggle' } | { kind: 'stay' }

const move = (index: number, step: 1 | -1): TreeMove => ({ kind: 'move', index, step })
const STAY: TreeMove = { kind: 'stay' }

/** Das Ergebnis eines Ziels aus `explorer-navigation.ts`: aufklappen oder zuklappen, ein Eintrag oder nichts. */
function towards(target: 'open' | 'close' | number | undefined, step: 1 | -1): TreeMove {
  if (target === 'open' || target === 'close') return { kind: 'toggle' }
  return target === undefined ? STAY : move(target, step)
}

/** Die Tasten, die nur den Cursor bewegen. `page`: so viele Zeilen springt eine Seite. */
const MOVES = new Map<string, (rows: readonly TreeRow[], index: number, page: number) => TreeMove>([
  ['PageDown', (rows, index, page) => towards(pageTarget('PageDown', rows, index, page), -1)],
  ['PageUp', (rows, index, page) => towards(pageTarget('PageUp', rows, index, page), 1)],
  ['ArrowDown', (_rows, index) => move(index + 1, 1)],
  ['ArrowUp', (_rows, index) => move(index - 1, -1)],
  ['Home', () => move(0, 1)],
  ['End', (rows) => move(rows.length - 1, -1)],
  ['ArrowRight', (rows, index) => towards(rightTarget(rows, index), 1)],
  ['ArrowLeft', (rows, index) => towards(leftTarget(rows, index), -1)]
])

/** Was `key` an der Zeile `index` tut, oder `undefined`: Die Taste bewegt den Cursor nicht. */
export function treeMove(key: string, rows: readonly TreeRow[], index: number, page: number): TreeMove | undefined {
  if (!rows[index]) return undefined
  return MOVES.get(key)?.(rows, index, page)
}

/** Wo eine Zeile unter ihren Geschwistern steht: `position` ab 1, `size` die Zahl der Geschwister im ganzen Baum. */
interface SiblingPlace {
  position: number
  size: number
}

/**
 * Die Stelle jeder Zeile unter den Einträgen desselben Ordners, für `aria-posinset` und
 * `aria-setsize`. Der Baum zeigt nur einen Ausschnitt, die Zahlen müssen aber für alle Zeilen
 * stimmen. Hinweiszeilen zählen nicht und bekommen `undefined`.
 */
export function siblingPlaces(rows: readonly { kind: string; depth: number }[]): (SiblingPlace | undefined)[] {
  /** Je Tiefe die Gruppe des Ordners, der gerade offen ist. */
  const open: { size: number }[] = []
  const groups = rows.map((row) => {
    if (row.kind === 'note') return undefined
    open.length = row.depth + 1
    const group = (open[row.depth] ??= { size: 0 })
    group.size += 1
    return { group, position: group.size }
  })
  return groups.map((entry) => (entry ? { position: entry.position, size: entry.group.size } : undefined))
}

/**
 * Was eine Taste außer den Bewegungen tut (technik/248, vorher ein `switch` in `FileExplorer.vue`): zum Eintrag mit
 * dem Anfang springen (`jump`), öffnen (`open`), das Menü zeigen (`menu`), die Auswahl leeren (`clear`), nichts tun,
 * aber die Taste schlucken (`used`), oder nichts (`none`): Dann gehört die Taste anderen.
 */
export type TreeKey = 'jump' | 'open' | 'menu' | 'clear' | 'used' | 'none'

/** Der Zustand, den die Entscheidung braucht: wiederholte Taste, Umschalt, gerade beim Tippen, etwas ausgewählt. */
interface TreeKeyState {
  repeat: boolean
  shiftKey: boolean
  typing: boolean
  selected: boolean
}

export function treeKey(key: string, state: TreeKeyState): TreeKey {
  // Mitten im Tippen gehört das Leerzeichen zum Namen.
  if (key === ' ' && state.typing) return 'jump'
  if (key === ' ' || key === 'Enter') return state.repeat ? 'used' : 'open'
  if (key === 'ContextMenu' || (key === 'F10' && state.shiftKey)) return 'menu'
  if (key === 'F10') return 'none'
  if (key === 'Escape') return state.selected ? 'clear' : 'none'
  return jumpsByTyping(key) ? 'jump' : 'none'
}
