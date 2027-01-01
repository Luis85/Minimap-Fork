/**
 * `project-checks` (Haupt, ein Anbieter, nur Kern; checks/06): wie es um die Checks eines Projekts bei einem Pull Request
 * steht. Welche es gibt und welche Pflicht sind, liest der Anbieter aus dem Ziel-Branch: Ein Pull Request kann seine eigene
 * Pflicht nicht ändern. Dazu die Übersicht für das gekoppelte Handy (checks/14). Nichts hier startet einen Lauf.
 */
import * as v from 'valibot'
import { MAX_PATH } from '../contract/values'
import {
  checkDocumentSchema,
  checkOutcomeSchema,
  checkOverviewSchema,
  DOCUMENT_REFUSALS,
  GROUP_REFUSALS,
  projectCheckSchema,
  PULL_CHECK_REFUSALS,
  pullCheckChangeSchema,
  saveGroupEntries
} from '../pr-checks'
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
          number: v.exactOptional(v.string()),
          /** Seine Akte: Neben ihr liegen seine eigenen Checks (checks/20). */
          pull: v.exactOptional(v.string())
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
      }),
      /**
       * Die Checks im Ordner des Projekts mit Freigabe, typischer Dauer und den letzten Läufen; mit `pull` stattdessen die
       * eigenen dieses Pull Requests (checks/23). `worktree`: wo sein Branch liegt, wenn nicht im Ordner des Projekts.
       */
      overview: method({
        input: v.object({ environment: folder, pull: v.exactOptional(v.string()) }),
        output: v.object({ ...checkOverviewSchema.entries, worktree: v.exactOptional(folder) }),
        reasons: ['unavailable', 'no-branch'],
        sync: false
      }),
      /** Das Dokument eines Checks, wie es in `commit` steht (checks/24); mit `pull` ein eigener dieses Pull Requests. */
      document: method({
        input: v.object({
          environment: folder,
          name: v.string(),
          pull: v.exactOptional(v.string()),
          commit: v.string()
        }),
        output: checkDocumentSchema,
        reasons: [...DOCUMENT_REFUSALS, 'unavailable'],
        sync: false
      }),
      /**
       * Ein Lauf begann von Hand: Der Anbieter hält fest, welchen Stand des Ordners er prüft, bei `worktree` den von dort.
       * `commit`: Er gilt genau diesem, gleich was im Ordner steht.
       */
      began: method({
        input: v.object({
          environment: folder,
          run: v.string(),
          worktree: v.exactOptional(folder),
          commit: v.exactOptional(v.string())
        }),
        output: v.null(),
        reasons: [],
        sync: false
      }),
      /** Der Mensch legt eine offene Gruppe des Projekts an oder ändert Titel und Pflicht (checks/25). */
      saveGroup: method({
        input: v.object({ environment: folder, group: v.object(saveGroupEntries) }),
        output: v.null(),
        reasons: GROUP_REFUSALS,
        sync: false
      }),
      /**
       * Der Mensch ändert die eigenen Checks eines offenen Pull Requests (checks/21): Die Datei kommt mit einem Commit in
       * seinen Branch. `pushed`: Der Commit ist auch beim Git-Server.
       */
      change: method({
        input: v.object({ environment: folder, pull: v.string(), change: pullCheckChangeSchema }),
        output: v.object({ pushed: v.boolean() }),
        reasons: PULL_CHECK_REFUSALS,
        sync: false
      })
    }
  }
})
