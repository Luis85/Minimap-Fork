/**
 * `pull-request-source` (Haupt, ein Anbieter, nur Kern; ADR 0052, azure-devops/06): Pull Requests einer Plattform, die
 * eine Erweiterung anbindet. Der PR-Dienst nennt nur den Ordner; Verbindung und Repository ermittelt der Anbieter selbst
 * und prüft beide, bevor ein Aufruf hinausgeht. Diese Methoden lesen nur.
 *
 * - `list`: offene und zuletzt abgeschlossene PRs des Repositorys aus `origin`; `numbers` sind gekoppelte, die er
 *   einzeln nachliest, wenn sie darin fehlen. `login` ist `null`, wenn das Konto nicht zu ermitteln ist.
 * - `inspect`: ein PR mit voller Beschreibung, Spitze des Ziel-Branches und Threads.
 * - `cancel`: beendet den Aufruf, den der Aufrufer `call` genannt hat.
 */
import * as v from 'valibot'
import { MAX_PATH } from '../contract/values'
import { platformCheckSchema } from '../pr-checks'
import { prSourceReasons } from '../pr-source'
import type { PullRequest } from '../pull-requests'
import { isRecord } from '../util/as-object'
import { defineCapability, method } from './define'

const environment = v.pipe(v.string(), v.nonEmpty(), v.maxLength(MAX_PATH), v.brand('AbsolutePath'))
const call = v.pipe(v.string(), v.nonEmpty(), v.maxLength(64))
const number = v.pipe(v.number(), v.safeInteger(), v.minValue(1))

/** Nur der Typ: Der Katalog liegt im Einstieg des Renderers, und der Anbieter ist immer der Kern im selben Prozess. */
const pullRequest = v.custom<PullRequest>(isRecord)

const details = v.object({
  pr: pullRequest,
  /** Spitze des Ziel-Branches beim Dienst; bei einem abgeschlossenen PR die beim Abschluss. */
  base: v.string(),
  comments: v.array(v.string()),
  login: v.nullable(v.string()),
  /** `complete`: Alle Antworten kamen vollständig; sonst ist unbekannt, ob die Checks bestanden sind. */
  checks: v.object({ items: v.array(platformCheckSchema), complete: v.boolean() })
})
export type PrSourceDetails = v.InferOutput<typeof details>

export const pullRequestSource = defineCapability({
  name: 'pull-request-source',
  rule: 'one',
  main: {
    methods: {
      list: method({
        input: v.object({ environment, call, numbers: v.array(number) }),
        output: v.object({ items: v.array(pullRequest), login: v.nullable(v.string()) }),
        reasons: prSourceReasons,
        sync: false
      }),
      inspect: method({
        input: v.object({ environment, call, number }),
        output: details,
        reasons: prSourceReasons,
        sync: false
      }),
      cancel: method({ input: v.object({ call }), output: v.undefined(), reasons: [], sync: false })
    }
  }
})
