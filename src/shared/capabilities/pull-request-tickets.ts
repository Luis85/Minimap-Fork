/**
 * `pull-request-tickets` (Haupt, ein Anbieter, remote-control/530): Tickets mit einem Pull Request verknüpfen und lösen,
 * für gekoppelte Geräte. Geändert wird nur die Akte auf dem Rechner. Getrennt von `pull-request-view`: Dort schreibt
 * nichts.
 */
import * as v from 'valibot'
import { MAX_PATH } from '../contract/values'
import { pullTicketsRefusals } from '../remote/pull-tickets'
import { defineCapability, method } from './define'

const root = v.pipe(v.string(), v.nonEmpty(), v.maxLength(MAX_PATH), v.brand('AbsolutePath'))
const paths = v.array(v.string())

export const pullRequestTickets = defineCapability({
  name: 'pull-request-tickets',
  rule: 'one',
  main: {
    methods: {
      /** `pull`: die Kennung seiner Akte. Geht eines der Tickets nicht, ändert sich nichts; noch einmal schadet nicht. */
      link: method({
        input: v.object({ root, pull: v.string(), link: paths, unlink: paths }),
        output: v.object({ total: v.number() }),
        reasons: pullTicketsRefusals,
        sync: false,
        writes: { maybe: 'failed' }
      })
    }
  }
})
