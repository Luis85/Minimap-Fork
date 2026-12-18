/**
 * Vertrag der Austauschfassung (M15, Ticket 67; D15, D26, D27, ADR 0030). Ein Fenster handelt als
 * Nutzer: Es nennt Stand, Arbeitskopie aus den Zuordnungen und die Auswahl; Pfad und Text bestimmt der
 * Hauptprozess. Die Bestätigung gibt nur die Bindung der Vorschau zurück, nie Text oder Pfad.
 */
import * as v from 'valibot'
import {
  exchangeExpectSchema,
  exchangeOutcomeSchema,
  exchangePreviewSchema,
  exchangeSelectionSchema,
  type ExchangeOutcome,
  type ExchangePreview
} from '../work-contexts/exchange'
import { idSchema } from '../work-contexts/model'
import { request } from './define'
import { access } from './work-contexts'

const target = { id: idSchema, checkoutId: idSchema, selection: exchangeSelectionSchema }

export const workContextExchange = {
  /** Die Vorschau gegenüber der Datei; schreibt nichts, legt keinen Ordner an. */
  preview: request('work-context-exchange.preview', {
    in: v.object(target),
    out: access<ExchangePreview>(exchangePreviewSchema),
    reads: true
  }),
  /** Schreibt genau die bestätigte Vorschau; jede Abweichung bricht ab. */
  write: request('work-context-exchange.write', {
    in: v.object({ ...target, expect: exchangeExpectSchema }),
    out: access<ExchangeOutcome>(exchangeOutcomeSchema)
  })
}
