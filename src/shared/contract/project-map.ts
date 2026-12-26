import * as v from 'valibot'
import { featurePlansSchema } from '../project-map'
import { request } from './define'

/** Die Projektkarte kommt als Strom `board.watch-map` (`operationStreams`, workflow-board/71). */
export const projectMap = {
  /** Die Pläne eines Features; dahinter steht die Operation `board.feature-plans`. */
  plans: request('project-map.plans', {
    in: v.object({ feature: v.pipe(v.string(), v.nonEmpty(), v.maxLength(500)) }),
    out: v.union([featurePlansSchema, v.object({ reason: v.literal('unavailable') })]),
    reads: true
  })
}
