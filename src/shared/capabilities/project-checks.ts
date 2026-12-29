/**
 * `project-checks` (Haupt, ein Anbieter, nur Kern; checks/06): wie es um die Checks eines Projekts bei einem Pull Request
 * steht. Welche es gibt und welche Pflicht sind, liest der Anbieter aus dem Ziel-Branch: Ein Pull Request kann seine eigene
 * Pflicht nicht ändern. Nichts hier startet oder ändert etwas.
 */
import * as v from 'valibot'
import { MAX_PATH } from '../contract/values'
import { checkOutcomeSchema, projectCheckSchema } from '../pr-checks'
import { defineCapability, method } from './define'

const folder = v.pipe(v.string(), v.nonEmpty(), v.maxLength(MAX_PATH), v.brand('AbsolutePath'))

export const projectChecks = defineCapability({
  name: 'project-checks',
  rule: 'one',
  main: {
    methods: {
      standing: method({
        input: v.object({
          environment: folder,
          /** Wo sein Branch ausgecheckt ist: Läufe von dort gehören zu ihm. */
          checkout: v.exactOptional(folder),
          /** Der Commit, für den ein Ergebnis zählt. */
          head: v.string(),
          /** Der Ziel-Branch und seine Spitze; kennt Git sie hier nicht, gilt der zuletzt geholte Stand. */
          base: v.nullable(v.string()),
          baseHead: v.nullable(v.string()),
          number: v.exactOptional(v.string())
        }),
        output: v.array(projectCheckSchema),
        reasons: [],
        sync: false
      }),
      /** Was ein Lauf ergab, den `standing` nannte, mit dem Ende der Ausgaben. */
      outcome: method({
        input: v.object({ environment: folder, checkout: v.exactOptional(folder), run: v.string() }),
        output: checkOutcomeSchema,
        reasons: ['missing'],
        sync: false
      })
    }
  }
})
