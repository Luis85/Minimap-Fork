/**
 * `pull-request-view` (Haupt, ein Anbieter, remote-control/12): die offenen Pull Requests eines Projekts zum Lesen. Die
 * Fernsteuerung zeigt sie auf dem Handy; ohne Anbieter gibt es den Bereich dort nicht. Keine Methode ändert etwas.
 */
import * as v from 'valibot'
import { MAX_PATH } from '../contract/values'
import { prGlance, prView, syncProblems } from '../pull-request-view'
import { defineCapability, method } from './define'

const root = v.pipe(v.string(), v.nonEmpty(), v.maxLength(MAX_PATH), v.brand('AbsolutePath'))

export const pullRequestView = defineCapability({
  name: 'pull-request-view',
  rule: 'one',
  main: {
    methods: {
      /**
       * Der Stand auf dem Rechner, ohne Netz. `project` ist für alle Arbeitskopien eines Projekts gleich, `syncedAt`
       * der letzte Abgleich mit GitHub, `problem` der Grund, wenn der jüngste Versuch scheiterte.
       */
      list: method({
        input: v.object({ root }),
        output: v.object({
          project: v.string(),
          items: v.array(prGlance),
          syncedAt: v.nullable(v.number()),
          problem: v.exactOptional(v.picklist(syncProblems))
        }),
        reasons: ['busy'],
        sync: false
      }),
      /**
       * Holt die offenen Pull Requests von GitHub, höchstens alle 25 Sekunden je Projekt, mit `now` sofort; `list` nennt
       * danach den neuen Stand. Ändert auf dem Rechner und auf GitHub nichts.
       */
      refresh: method({
        input: v.object({ root, now: v.exactOptional(v.literal(true)) }),
        output: v.object({}),
        reasons: ['busy'],
        sync: false
      }),
      /** Die Einzelheiten; fragt GitHub, wenn der PR dort liegt. Was fehlt, begründet `problem`. */
      read: method({
        input: v.object({ root, id: v.string() }),
        output: v.object({ glance: prGlance, view: prView }),
        reasons: ['busy', 'missing'],
        sync: false
      })
    }
  }
})
