/**
 * `pull-request-handover` (Haupt, ein Anbieter, remote-control/23): einen Draft-PR dem Autopiloten übergeben oder das
 * zurücknehmen. Getrennt von `pull-request-view`: Dort schreibt nichts, hier beginnt danach auf irgendeinem Rechner
 * Arbeit ohne Aufsicht.
 */
import * as v from 'valibot'
import { MAX_PATH } from '../contract/values'
import { handoverRefusals } from '../pull-request-handover'
import { defineCapability, method } from './define'

const root = v.pipe(v.string(), v.nonEmpty(), v.maxLength(MAX_PATH), v.brand('AbsolutePath'))

export const pullRequestHandover = defineCapability({
  name: 'pull-request-handover',
  rule: 'one',
  main: {
    methods: {
      /** `give: false` nimmt zurück, solange kein Rechner angefangen hat. Doppelt schadet nicht. */
      hand: method({
        input: v.object({ root, id: v.string(), give: v.boolean() }),
        output: v.literal(true),
        reasons: handoverRefusals,
        sync: false,
        writes: { maybe: 'uncertain' }
      })
    }
  }
})
