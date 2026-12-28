/**
 * `agent-pages` (Haupt, ein Anbieter, remote-control/143): die Seiten, die Agenten eines Projekts angelegt haben, lesen
 * und festlegen, ob seine Chats welche anlegen dürfen. Wer das darf, prüft der Aufrufer.
 */
import * as v from 'valibot'
import { MAX_PATH } from '../contract/values'
import { PURPOSES } from '../interactions/purposes'
import { PAGE_RETENTIONS } from '../interactions/retention'
import { reportFrameSchema } from '../interactions/quick/report'
import { defineCapability, method } from './define'

const path = v.pipe(v.string(), v.nonEmpty(), v.maxLength(MAX_PATH), v.brand('AbsolutePath'))

/** `ask`: Noch hat niemand entschieden; ein Agent darf einmal bitten. `off`: Ein Mensch hat es ausgeschaltet. */
const access = v.picklist(['on', 'off', 'ask'])
export type PageAccess = v.InferOutput<typeof access>

const glance = v.object({
  id: v.string(),
  title: v.string(),
  purpose: v.picklist(PURPOSES),
  /** Der Chat, aus dem sie kommt. */
  session: v.string(),
  createdAt: v.number(),
  /** Seit wann es die gezeigte Fassung gibt. */
  changedAt: v.number(),
  /** Es gab schon eine frühere Fassung. */
  revised: v.boolean(),
  /** Wann der Agent die Fassungen speicherte, die noch da sind; eine wiederhergestellte ist nicht von ihm. */
  savedAt: v.array(v.number())
})
export type PageGlance = v.InferOutput<typeof glance>

const remains = v.object({
  ...v.pick(glance, ['id', 'purpose', 'session', 'createdAt', 'savedAt']).entries
})
/** Was von einer entfernten Seite bleibt, ohne Titel und Inhalt. */
export type PageRemains = v.InferOutput<typeof remains>

const drawn = v.object({ version: v.number(), entry: v.string() })

export const agentPages = defineCapability({
  name: 'agent-pages',
  rule: 'one',
  main: {
    methods: {
      list: method({
        input: v.object({ root: path }),
        output: v.object({
          access,
          pages: v.array(glance),
          /** Was die Aufbewahrungsfrist entfernt hat, solange es seinen Chat noch gibt (remote-control/256). */
          gone: v.array(remains),
          /** Die Frist für alle Projekte dieses Rechners; fehlt sie, ließ sie sich nicht lesen. */
          retention: v.optional(v.picklist(PAGE_RETENTIONS))
        }),
        reasons: [],
        sync: false
      }),
      read: method({
        input: v.object({ root: path, id: v.string() }),
        output: v.object({
          page: glance,
          /** Der Arbeitsordner des Laufs, der sie anlegte: Darin liegen die Tickets, die sie nennt. */
          folder: path,
          /** Ein Bericht; jeden anderen Baustein zeigt der Rechner. */
          report: v.optional(reportFrameSchema),
          /** Eine eigene Seite zum Ansehen, etwa ein Clickdummy (remote-control/144): Fassung und Einstieg für `file`. */
          drawn: v.optional(drawn)
        }),
        reasons: ['missing'],
        sync: false
      }),
      /** Eine Datei aus dem Stand, den der Agent mit dieser Fassung veröffentlichte; nie aus dem Projekt. */
      file: method({
        input: v.object({ root: path, id: v.string(), version: v.number(), file: v.string() }),
        output: v.object({ data: v.custom<Uint8Array>((data) => data instanceof Uint8Array), type: v.string() }),
        reasons: ['missing'],
        sync: false
      }),
      allow: method({
        input: v.object({ root: path, on: v.boolean() }),
        output: v.object({ access }),
        reasons: ['unsaved'],
        sync: false,
        writes: { maybe: 'unsaved' }
      })
    }
  }
})
