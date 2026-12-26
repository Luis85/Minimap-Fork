/**
 * Anwendungsfall „Sehen, wer Zugriff hat“ (agenten-zugriff/45, E84): `access.journal` liest das Journal der Erteilungen.
 * Nur der Mensch ruft sie: Ein Agent erführe sonst Ordner und Stufen aller anderen. Rein.
 */
import * as v from 'valibot'
import { defineOperation } from '../define-operation'
import { grantEntrySchema, grantSeqSchema } from '../grant-journal'

/** So viele Einträge ohne Angabe, und so viele höchstens. */
const PAGE = 100
const MOST = 200

export const accessJournal = defineOperation({
  id: 'access.journal',
  useCase: 'see-who-has-access',
  access: 'see',
  effect: 'read',
  needsApp: true,
  callers: 'human',
  // Keine Stufe hilft einem Agenten hier. Bis das Tor ihn vor dem Register abweist (agenten-zugriff/44), legte der
  // Aufruf sonst eine Anfrage an, die nichts bewirkt.
  asksForAccess: false,
  input: v.object({
    /** Nur Einträge vor dieser Nummer, für die nächste Seite. */
    before: v.optional(grantSeqSchema),
    limit: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(MOST)), PAGE),
    everyFolder: v.optional(v.boolean(), false)
  }),
  output: v.strictObject({
    /** Neueste zuerst. */
    entries: v.array(grantEntrySchema),
    more: v.boolean(),
    began: v.optional(v.number()),
    unreadable: v.number(),
    /** Eine neuere Fassung der App hat darin geschrieben; ihre Zeilen fehlen hier. */
    newer: v.boolean(),
    /** So viele Einträge gelten schon, stehen aber noch nicht darin. */
    pending: v.number()
  }),
  reasons: { 'journal-unreadable': 'other' },
  description:
    'For the human only: the journal of access grants, newest first. Each entry says what happened to an access level ' +
    'or a client token ("kind"), when ("at", milliseconds), to whom ("holder"), in which folder ("environment") and ' +
    'how it came about ("way"; "outside" means access was granted in the settings file outside Minimap, "unexplained" ' +
    'that a level was gone or lower at start without an entry, "not-saved" what the settings file still says). Only ' +
    'your environment, or every folder with "everyFolder". "more" is true when older entries exist: ask again with ' +
    '"before" set to the last "seq". "began" is when the journal started, "unreadable" counts lines that could not be read, ' +
    '"newer" is true when a newer version of Minimap wrote entries this version does not know, "pending" counts ' +
    'entries that already apply but could not be written yet. ' +
    'journal-unreadable: the journal cannot be read.',
  example: { limit: 20 }
})
