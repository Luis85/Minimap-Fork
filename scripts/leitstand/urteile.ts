/** Was das Review zu einem Paket sagt, gelesen aus allen Laufdateien. Ohne Node. */
import { TEXT } from './beschriftung.ts'
import type { Pack } from './schema.ts'
import { grouped, joined } from './vereinen.ts'

/**
 * Wo eine Datei ein Paket hält und eine spätere es freigibt: Es gilt die spätere, aber das „hält“ gilt, bis das Review es ändert.
 * Darum verschwindet es nicht ohne ein Wort.
 */
export const overruled = (packs: readonly Pack[]): string[] =>
  [...grouped(packs, ({ id }) => id)].flatMap(([id, parts]) =>
    (['review', 'cutReview'] as const).flatMap((field) => {
      const valid = joined(parts)[field]
      const held = parts.flatMap((part) => (part[field]?.verdict === 'hält' ? part[field].commit : []))
      return valid?.verdict === 'frei' && held.length
        ? [TEXT.warnings.overruled(id, field, [...new Set(held)].join(', '), valid.commit)]
        : []
    })
  )
