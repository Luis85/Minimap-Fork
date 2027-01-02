/** Beleg einer Katalogsuche. Die Bitfolge bezieht sich ausschließlich auf die geordnete
 * Kennungsliste derselben Version. Sie enthält weder Suchtext noch Beschreibungen. */
import * as v from 'valibot'
import { textDigest } from '../util/text-digest'
import type { OperationCatalog } from './define-operation'

const positive = v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(8192))
export const searchIndex = v.object({
  version: v.pipe(v.string(), v.regex(/^v1-[a-f0-9]{16}$/)),
  mask: v.pipe(v.string(), v.maxLength(2048), v.regex(/^[a-f0-9]*$/)),
  ranks: v.pipe(v.array(positive), v.maxLength(8192)),
  scores: v.pipe(v.array(positive), v.maxLength(8192))
})

export function indexVersion(ids: readonly string[]) {
  return 'v1-' + textDigest(JSON.stringify(ids))
}

export function visibility(catalog: OperationCatalog, seen: OperationCatalog) {
  const ids = catalog.map(({ id }) => id)
  const visible = new Set(seen.map(({ id }) => id))
  let mask = ''
  for (let i = 0; i < ids.length; i += 4) {
    const bits = ids.slice(i, i + 4).reduce((n, id, k) => n | (Number(visible.has(id)) << k), 0)
    mask += bits.toString(16)
  }
  return { version: indexVersion(ids), mask }
}

export function availableAt(index: v.InferOutput<typeof searchIndex>, ids: readonly string[]) {
  if (index.version !== indexVersion(ids) || index.mask.length !== Math.ceil(ids.length / 4)) return
  return ids.filter((_, i) => (parseInt(index.mask.charAt(i >> 2), 16) & (1 << (i % 4))) !== 0)
}
