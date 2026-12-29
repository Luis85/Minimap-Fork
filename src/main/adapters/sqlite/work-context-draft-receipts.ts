/**
 * Flüchtiger Beleg für die erste Sicherung eines Entwurfs (121). Fehlen danach beide Antworten,
 * darf der Abgleich nur den damaligen Stand übernehmen. Je unveränderter Zeile bleibt höchstens
 * ein Beleg ohne Texte, längstens für die Dauer der Verbindung.
 */
import type { DatabaseSync } from 'node:sqlite'
import type { DraftInput } from '../../ports/work-context-store'
import type { WorkContextDraftState } from '../../../shared/work-contexts/entries'

interface Receipt {
  contextId: string
  operationId: string
  saved: number
}

const receipts = new WeakMap<DatabaseSync, { version: number; rows: Map<string, Receipt> }>()

/**
 * Innerhalb der Schreibtransaktion lesen. Nach einem fremden Commit könnte eine andere Verbindung
 * die Zeile gelöscht und bei stehender Uhr mit demselben Stand neu angelegt haben.
 */
function currentReceipts(db: DatabaseSync) {
  const version = db.prepare('PRAGMA data_version').get()?.['data_version']
  if (typeof version !== 'number') return undefined
  const current = receipts.get(db)
  if (current?.version === version) return current.rows
  const rows = new Map<string, Receipt>()
  receipts.set(db, { version, rows })
  return rows
}

/** Nur für die Anlage einer freien Zeile. Erst nach erfolgreichem Commit den Beleg eintragen. */
export function firstDraftReceipt(db: DatabaseSync, contextId: string, draft: DraftInput, saved: number) {
  const { id, operationId, known, pending, fallbackId, retry } = draft
  if (known !== undefined || pending || fallbackId || retry) return undefined
  if (db.prepare('SELECT 1 FROM operations WHERE operationId=?').get(operationId)) return undefined
  const rows = currentReceipts(db)
  return () => {
    rows?.set(id, { contextId, operationId, saved })
  }
}

/** Zur übernommenen Zeile gehören auch Vorgang und beide Grundlagen. Der Textvergleich allein genügt nicht. */
const sameDraft = (db: DatabaseSync, draft: Omit<WorkContextDraftState, 'saved'>) =>
  db
    .prepare(
      'SELECT 1 FROM drafts WHERE draftId=? AND operationId=? AND base=? AND titleBase IS ? AND title IS ? AND changes=?'
    )
    .get(
      draft.id,
      draft.operationId,
      draft.base,
      draft.titleBase ?? null,
      draft.title ?? null,
      JSON.stringify(draft.changes)
    ) !== undefined

export function matchesFirstDraft(db: DatabaseSync, contextId: string, draft: DraftInput, saved: number) {
  const receipt = currentReceipts(db)?.get(draft.id)
  return (
    receipt?.contextId === contextId &&
    receipt.operationId === draft.operationId &&
    receipt.saved === saved &&
    sameDraft(db, draft)
  )
}

/** Nur das erneute Sichern derselben Fassung behält den Beleg (118). */
export function forgetDraftReceipt(db: DatabaseSync, id: string, replacement?: WorkContextDraftState) {
  const rows = receipts.get(db)?.rows
  const receipt = rows?.get(id)
  if (!receipt || (replacement && replacement.saved === receipt.saved && sameDraft(db, replacement))) return
  rows?.delete(id)
}

export function forgetContextReceipts(db: DatabaseSync, contextId: string) {
  const rows = receipts.get(db)?.rows
  if (!rows) return
  for (const [id, receipt] of rows) if (receipt.contextId === contextId) rows.delete(id)
}
