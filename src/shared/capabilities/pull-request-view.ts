/**
 * `pull-request-view` (Haupt, ein Anbieter, remote-control/12): die offenen Pull Requests eines Projekts zum Lesen. Die
 * Fernsteuerung zeigt sie auf dem Handy; ohne Anbieter gibt es den Bereich dort nicht. Keine Methode ändert etwas.
 */
import * as v from 'valibot'
import { MAX_PATH } from '../contract/values'
import { branchGlance, prGlance, prView, syncProblems } from '../pull-request-view'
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
          /** Branches, zu denen es keinen Pull Request gibt, die jüngsten zuerst. */
          branches: v.exactOptional(v.array(branchGlance)),
          /** Der jüngste Abruf vom Git-Server; fehlt ohne Git-Server oder vor dem ersten. */
          git: v.exactOptional(v.object({ at: v.exactOptional(v.number()), failed: v.exactOptional(v.literal(true)) })),
          syncedAt: v.nullable(v.number()),
          problem: v.exactOptional(v.picklist(syncProblems))
        }),
        reasons: ['busy'],
        sync: false
      }),
      /**
       * Übernommene und geschlossene, die neuesten zuerst, ohne Netz: eine Seite ab der Stelle `from`. `next`: ab wo es
       * weitergeht; fehlt am Ende. Ihre Tickets bleiben ungelesen.
       */
      past: method({
        input: v.object({ root, from: v.pipe(v.number(), v.safeInteger(), v.minValue(0)) }),
        output: v.object({ project: v.string(), items: v.array(prGlance), next: v.exactOptional(v.number()) }),
        reasons: ['busy'],
        sync: false
      }),
      /**
       * Holt die Branches vom Git-Server, dann die offenen Pull Requests von GitHub, höchstens alle 25 Sekunden je Projekt, mit `now` sofort; `list` nennt
       * danach den neuen Stand. Ändert nur `refs/remotes/origin`.
       */
      refresh: method({
        input: v.object({ root, now: v.exactOptional(v.literal(true)) }),
        output: v.object({}),
        reasons: ['busy'],
        sync: false
      }),
      /**
       * Nur, was in der Akte und den Tickets auf dem Rechner steht (remote-control/531): ohne Netz und ohne Vergleich der
       * Dateien, so günstig, dass eine offene Seite es immer wieder fragt. `recorded`: Es gibt die Akte hier; sonst kommt
       * die Beschreibung gekürzt aus der Liste der Plattform.
       */
      content: method({
        input: v.object({ root, id: v.string() }),
        output: v.object({ glance: prGlance, view: prView, recorded: v.boolean() }),
        reasons: ['busy', 'missing'],
        sync: false
      }),
      /** Eines seiner Tickets zum Lesen, aus derselben Quelle wie der Fortschritt. Andere gibt es hier nicht. */
      ticket: method({
        input: v.object({ root, id: v.string(), path: v.string() }),
        output: v.object({ title: v.string(), markdown: v.string() }),
        reasons: ['busy', 'missing'],
        sync: false
      }),
      /**
       * Die Einzelheiten; fragt GitHub, wenn der PR dort liegt. Was fehlt, begründet `problem`. `local`: nur, was der
       * Rechner hat, ohne auf die Plattform zu warten; was dort fehlt, ist dann kein Problem.
       */
      read: method({
        input: v.object({
          root,
          id: v.string(),
          local: v.exactOptional(v.literal(true)),
          signal: v.instance(AbortSignal)
        }),
        output: v.object({ glance: prGlance, view: prView }),
        reasons: ['busy', 'missing'],
        sync: false
      })
    }
  }
})
