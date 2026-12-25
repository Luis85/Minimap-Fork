/** Liefert der Wert mehrere Elemente nacheinander (`for await`)? Ein Wert aus JSON tut das nie. */
export const isAsyncIterable = <Item = unknown>(value: unknown): value is AsyncIterable<Item> =>
  typeof value === 'object' && value !== null && Symbol.asyncIterator in value

/** Ein Strom, der sagt, ob sein zuletzt abgeholtes Element noch hinausgehen darf (agenten-zugriff/38, STROM-5). */
export interface HeldLines<Item> extends AsyncIterable<Item> {
  /** `false`: Der Strom ist inzwischen zu Ende. Wer das Element noch hält, verwirft es und holt das nächste. */
  holds(): boolean
}

/** Darf das zuletzt abgeholte Element noch hinaus? Ein Strom, der dazu nichts sagt, hält es. */
export const holds = (lines: object): boolean =>
  !('holds' in lines) || typeof lines.holds !== 'function' || lines.holds() !== false

/** `lines`, gewonnen aus `source`: Ob ein Element noch gilt, sagt weiter die Quelle. */
export const heldBy = <Item>(lines: AsyncIterable<Item>, source: object): HeldLines<Item> => ({
  [Symbol.asyncIterator]: () => lines[Symbol.asyncIterator](),
  holds: () => holds(source)
})
