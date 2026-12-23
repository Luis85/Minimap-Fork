/**
 * Die Fläche der Seite einer Interaktion: meldet ihr Rechteck an den Rahmen im Hauptprozess (`use-guest-bounds.ts`).
 * Unter dem Whiteboard steht die Seite als Bild (app-whiteboards/04): Die native Ansicht läge sonst über Zeichnung und
 * Laserpunkt und nähme deren Klicks. Wie beim Browser-Tab (`use-guest-freeze.ts`), nur über den Rahmen der
 * Interaktionen, dessen `freezeGuest` die Ansicht gleich mit verbirgt.
 */
import { nextTick, onMounted, onScopeDispose, shallowRef, watch, type Ref } from 'vue'
import { api } from '../app/api'
import { createFreezer } from '../browser/freeze'
import { frame, pause } from '../browser/wait'
import { useInteractionFeedbackStore } from '../stores/interaction-feedback'
import { useWhiteboardStore } from '../stores/whiteboard'
import { useGuestBounds } from './use-guest-bounds'

/** Ein Teiler meldet viele Größen; ein neues Bild kommt danach. */
const RENEW_MS = 200

export function useInteractionSurface(
  surface: Readonly<Ref<HTMLElement | null>>,
  {
    interactionId,
    tabId,
    shown
  }: { interactionId: () => string; tabId: () => string | undefined; shown: () => boolean }
) {
  const feedback = useInteractionFeedbackStore()
  const whiteboard = useWhiteboardStore()
  const guest = (): string | undefined => (shown() ? tabId() : undefined)
  const image = shallowRef<string>()
  /** Ohne Bild ist die Ansicht verborgen. */
  const concealed = shallowRef(false)

  function show(jpeg: Uint8Array | undefined): void {
    if (image.value) URL.revokeObjectURL(image.value)
    image.value = jpeg && URL.createObjectURL(new Blob([jpeg.slice()], { type: 'image/jpeg' }))
  }

  /** Zu welcher Frage der eingefrorene Gast gehört; beim Auftauen zeigt der Rahmen vielleicht schon die nächste. */
  const owners = new Map<string, string>()
  const freezer = createFreezer({
    async freeze(tabId) {
      const owner = interactionId()
      owners.set(tabId, owner)
      // Erst muss ihr Rechteck gemeldet sein (`useGuestBounds`), sonst gibt es noch nichts aufzunehmen.
      await nextTick()
      const frozen = await feedback.freeze(owner, 'whiteboard')
      return 'reason' in frozen
        ? { reason: frozen.reason === 'failed' ? 'failed' : 'hidden' }
        : { frozenId: tabId, jpeg: frozen.jpeg }
    },
    hide: () => {},
    thaw(tabId) {
      feedback.thaw(owners.get(tabId) ?? interactionId(), 'whiteboard')
      owners.delete(tabId)
    },
    conceal: () => (concealed.value = true),
    reveal: () => (concealed.value = false),
    show,
    frame,
    pause
  })

  watch(
    () => (whiteboard.shown ? guest() : undefined),
    (tabId) => void (tabId ? freezer.cover(tabId) : freezer.uncover()),
    { immediate: true }
  )

  let renewal: ReturnType<typeof setTimeout> | undefined
  let observer: ResizeObserver | undefined
  onMounted(() => {
    observer = new ResizeObserver(() => {
      clearTimeout(renewal)
      const tabId = guest()
      if (whiteboard.shown && tabId) renewal = setTimeout(() => void freezer.renew(tabId), RENEW_MS)
    })
    if (surface.value) observer.observe(surface.value)
  })
  onScopeDispose(() => {
    observer?.disconnect()
    clearTimeout(renewal)
    void freezer.uncover()
    show(undefined)
  })
  let generation = 0
  useGuestBounds(
    surface,
    tabId,
    () => shown() && !concealed.value,
    () => ++generation,
    () => undefined,
    ({ tabId: _tab, ...bounds }) => api.interactions.reportBounds({ interactionId: interactionId(), ...bounds })
  )
  return { image }
}
