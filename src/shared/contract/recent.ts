/** Vertrag für „Zuletzt verwendet“ je Ordner (suche/05, Q24). */
import * as v from 'valibot'
import { recentItemSchema, recentOpenedSchema } from '../recent-items'
import { message, none, request } from './define'

export const recent = {
  /**
   * Was im Ordner dieses Fensters zuletzt geöffnet wurde, das Neueste zuerst.
   * Dateien, die es nicht mehr gibt, fehlen; gemerkt bleiben sie (ein Wechsel
   * des Branches bringt sie zurück).
   */
  list: request('recent.list', { in: none, out: v.array(recentItemSchema), reads: true }),
  /** Der Nutzer hat im Ordner dieses Fensters etwas geöffnet. */
  note: message('recent.note', { in: recentOpenedSchema })
}
