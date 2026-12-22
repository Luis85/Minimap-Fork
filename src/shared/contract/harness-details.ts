import * as v from 'valibot'
import { request } from './define'
import { turnSnapshot } from '../harness/turns'
export const harnessDetails = {
  turns: request('harness-details.turns', {
    reads: true,
    in: v.object({
      session: v.exactOptional(v.string()),
      key: v.exactOptional(v.string()),
      rowsOnly: v.exactOptional(v.boolean())
    }),
    out: v.nullable(turnSnapshot)
  })
}
