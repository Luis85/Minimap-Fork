import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { InteractionRefusalReason } from '../../../shared/contract/interactions'
import type { AnnotationAnchor } from '../../../shared/interactions/annotations'
import { anchorText } from '../../../shared/interactions/annotations'
import type { FrameItem } from '../../../shared/interactions/frame'
import { api } from '../app/api'
import { readableFailure } from '../errors/readable-error'
import type { SendProblem } from '../interactions/frame-words'
import { useInteractionsStore } from './interactions'

/** Der Entwurf der Kommunikationsleiste je Frage: Text, die Fassung, zu der er entstand, und die Fundstelle. */
interface BarDraft {
  text: string
  version: number
  place?: string
}

/** Wer eine Custom-Seite als Bild braucht: das Markieren und das Whiteboard darüber (app-whiteboards/04). */
type FreezeHolder = 'mark' | 'whiteboard'

/**
 * Markierungen, Live-Freigabe und Kommunikationsleiste im App-Rahmen (agent-driven-interactions/18). Eine Markierung
 * bekommt ihre `eventId` einmal je Ort und Text: Ein zweiter Klick nach einem gescheiterten Versuch ergibt kein
 * zweites Ereignis. Der Entwurf der Leiste übersteht den Wechsel der Frage und der Ansicht, nicht den Neustart.
 */
export const useInteractionFeedbackStore = defineStore('interaction-feedback', () => {
  const interactions = useInteractionsStore()
  /** Welche Frage gerade eine Markierung oder Freigabe schickt. */
  const sending = ref<string>()
  /** Der Grund des letzten gescheiterten Schritts je Frage. */
  const problems = ref<Record<string, SendProblem>>({})
  const pendingIds = new Map<string, string>()
  const bar = ref<Record<string, BarDraft>>({})

  function settle(interactionId: string, problem?: SendProblem): void {
    const { [interactionId]: _old, ...rest } = problems.value
    problems.value = problem === undefined ? rest : { ...rest, [interactionId]: problem }
  }

  /** Ersetzt die Frage im Store durch den Stand nach der Aktion. */
  const replace = (next: FrameItem) =>
    (interactions.items = interactions.items.map((each) => (each.interactionId === next.interactionId ? next : each)))

  async function step(
    item: FrameItem,
    call: () => Promise<FrameItem | { reason: InteractionRefusalReason }>
  ): Promise<boolean> {
    if (sending.value === item.interactionId) return false
    sending.value = item.interactionId
    settle(item.interactionId)
    try {
      const result = await call()
      if ('reason' in result) {
        settle(item.interactionId, result.reason)
        if (result.reason === 'conflict' || result.reason === 'expired') void interactions.refresh()
        return false
      }
      replace(result)
      return true
    } catch (error) {
      settle(item.interactionId, readableFailure(error))
      return false
    } finally {
      sending.value = undefined
    }
  }

  /** „Feedback senden“: die Markierung der gezeigten Fassung mit Ort und Kommentar. */
  async function annotate(item: FrameItem, anchor: AnnotationAnchor, comment: string): Promise<boolean> {
    const key = JSON.stringify([item.interactionId, item.version, anchorText(anchor), comment])
    const eventId = pendingIds.get(key) ?? crypto.randomUUID()
    pendingIds.set(key, eventId)
    const { interactionId, version } = item
    const done = await step(item, () => api.interactions.annotate({ interactionId, version, eventId, anchor, comment }))
    if (done) pendingIds.delete(key)
    return done
  }

  /** Setzt die live freigegebenen Felder der gezeigten Fassung; keine beendet die Übertragung. */
  function share(item: FrameItem, fields: readonly string[]): Promise<boolean> {
    const { interactionId, version } = item
    // Eine reaktive Liste ließe sich nicht über die Brücke klonen.
    return step(item, () => api.interactions.live({ interactionId, version, fields: [...fields] }))
  }

  /** Das eine Bild einer Custom-Seite und wer es gerade braucht; der Hauptprozess friert einen Gast nur einmal ein. */
  interface Frozen {
    holders: Set<FreezeHolder>
    shot: ReturnType<typeof takeShot>
    taken: boolean
  }
  const frozen = new Map<string, Frozen>()

  /** Ein Wurf der Brücke ist ein Grund wie jeder andere. */
  const takeShot = (interactionId: string) =>
    api.interactions
      .freezeGuest({ interactionId })
      .catch((): { reason: InteractionRefusalReason } => ({ reason: 'unavailable' }))

  function release(interactionId: string, page: Frozen): void {
    if (page.holders.size > 0 || frozen.get(interactionId) !== page) return
    frozen.delete(interactionId)
    api.interactions.thawGuest({ interactionId })
  }

  /** Friert die Custom-Seite für `holder` ein; ist sie es schon, bekommt er dasselbe Bild. */
  async function freeze(interactionId: string, holder: FreezeHolder) {
    const page = frozen.get(interactionId) ?? { holders: new Set(), shot: takeShot(interactionId), taken: false }
    frozen.set(interactionId, page)
    page.holders.add(holder)
    const shot = await page.shot
    page.taken = true
    // Ein gescheiterter Versuch friert nichts ein: Der nächste beginnt neu.
    if ('reason' in shot && frozen.get(interactionId) === page) frozen.delete(interactionId)
    else release(interactionId, page)
    return shot
  }

  /** `holder` braucht das Bild nicht mehr; nach dem letzten taut die Seite auf, auch wenn die Aufnahme noch läuft. */
  function thaw(interactionId: string, holder: FreezeHolder): void {
    const page = frozen.get(interactionId)
    page?.holders.delete(holder)
    if (page?.taken) release(interactionId, page)
  }

  /** Der Text der Leiste; er bindet an die gerade gezeigte Fassung. */
  function writeBar(item: FrameItem, text: string): void {
    const before = bar.value[item.interactionId]
    bar.value = { ...bar.value, [item.interactionId]: { ...before, text, version: item.version } }
  }

  /** Die Fundstelle der Leiste setzen oder (mit `undefined`) entfernen. */
  function placeBar(item: FrameItem, place: string | undefined): void {
    const { place: _old, ...before } = bar.value[item.interactionId] ?? { text: '', version: item.version }
    bar.value = {
      ...bar.value,
      [item.interactionId]: { ...before, version: item.version, ...(place !== undefined && { place }) }
    }
  }

  function clearBar(interactionId: string): void {
    const { [interactionId]: _sent, ...rest } = bar.value
    bar.value = rest
  }

  return { sending, problems, bar, annotate, release: share, freeze, thaw, writeBar, placeBar, clearBar }
})
