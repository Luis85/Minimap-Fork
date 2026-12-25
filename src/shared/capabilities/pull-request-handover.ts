/**
 * `pull-request-handover` (Haupt, ein Anbieter, remote-control/23): einen Draft-PR dem Autopiloten übergeben, das
 * zurücknehmen oder nach einer Frage weiterarbeiten lassen. Getrennt von `pull-request-view`: Dort schreibt nichts, hier beginnt danach auf irgendeinem Rechner
 * Arbeit ohne Aufsicht.
 */
import * as v from 'valibot'
import { MAX_PATH } from '../contract/values'
import { handoverMoves, handoverRefusals } from '../pull-request-handover'
import { defineCapability, method } from './define'

const root = v.pipe(v.string(), v.nonEmpty(), v.maxLength(MAX_PATH), v.brand('AbsolutePath'))

export const pullRequestHandover = defineCapability({
  name: 'pull-request-handover',
  rule: 'one',
  main: {
    methods: {
      /** Zurücknehmen geht, solange kein Rechner angefangen hat. */
      hand: method({
        input: v.object({ root, id: v.string(), move: v.picklist(handoverMoves) }),
        output: v.literal(true),
        reasons: handoverRefusals,
        sync: false,
        writes: { maybe: 'uncertain' }
      }),
      /**
       * Worauf der Autopilot wartet, frisch von GitHub; `started`, wenn er es gerade nicht tut. `question` ist leer, wenn
       * im Ticket keine Frage steht, etwa nach der Zeitgrenze.
       */
      asked: method({
        input: v.object({ root, id: v.string() }),
        output: v.object({ question: v.string(), title: v.string(), number: v.number(), branch: v.string() }),
        reasons: handoverRefusals,
        sync: false
      })
    }
  }
})
