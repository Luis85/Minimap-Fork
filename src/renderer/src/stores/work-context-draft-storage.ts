/** Verwerfen und Nachsehen vor dem Schließen am Bestand, jeweils für die angegebene Fassung. */
import { api } from '../app/api'
import { isConfirmedIn, isIn, type LocalDraft } from '../work-contexts/draft'

/** Löscht eine gesicherte Zeile, aber nur im Sicherungsstand `draftSaved`. `newer`: Eine andere Fassung blieb. */
export async function erase(id: string, draftId: string, draftSaved: number | undefined) {
  const input = { id, draftId, ...(draftSaved !== undefined && { draftSaved }) }
  const reply = await api.workContexts.discardDraft(input).catch(() => ({ reason: 'storage' as const }))
  if ('value' in reply) return 'gone' as const
  return reply.reason === 'newer-draft' ? ('newer' as const) : ('failed' as const)
}

/**
 * Steht der gesicherte Entwurf noch irgendwo, in einer Zeile oder im bestätigten Inhalt? Ein anderes Fenster kann seine
 * Zeile inzwischen verworfen, überschrieben oder bestätigt haben. Im Zweifel nein: Lieber steht er zweimal da als nirgends.
 */
export async function isKept(id: string, draft: LocalDraft | undefined): Promise<boolean> {
  if (!draft) return true
  const failed = () => ({ reason: 'storage' as const })
  const rows = await api.workContexts.drafts({ id }).catch(failed)
  if ('reason' in rows) return false
  if (rows.value.some((row) => isIn(draft, row))) return true
  const context = await api.workContexts.read({ id }).catch(failed)
  return 'value' in context && isConfirmedIn(draft, context.value)
}
