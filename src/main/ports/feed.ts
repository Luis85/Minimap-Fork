/**
 * Ein Stand, dem genau einer folgt (workflow-board/71): so gibt ihn ein Dienst einer Umgebung heraus, und so öffnet ein
 * Handler damit einen Strom. Umgesetzt in `src/main/page/feed.ts`.
 */
import type { Disposable } from './disposable'

/** Ein Stand oder eine Änderung mit ihrer Folgenummer. */
interface Counted<T> {
  readonly seq: number
  readonly value: T
}

export interface Feed<Value, Change = Value> {
  /** Der letzte gemeldete Stand; der erste Aufruf liest ihn. Wirft, wenn er sich nicht lesen lässt. */
  snapshot(): Promise<Counted<Value>>
  /** Meldet jede Änderung; das Abmelden beendet das Beobachten. */
  subscribe(listener: (change: Counted<Change>) => void): Disposable
  /** Meldet, dass der Dienst dahinter endet, weil die Umgebung schloss: Danach kommt nichts mehr. */
  onEnd(listener: () => void): Disposable
}
