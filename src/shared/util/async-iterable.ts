/** Liefert der Wert mehrere Elemente nacheinander (`for await`)? Ein Wert aus JSON tut das nie. */
export const isAsyncIterable = <Item = unknown>(value: unknown): value is AsyncIterable<Item> =>
  typeof value === 'object' && value !== null && Symbol.asyncIterator in value
