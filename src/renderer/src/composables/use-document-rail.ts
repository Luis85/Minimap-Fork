import { computed, ref } from 'vue'

interface DocumentRailInputs {
  /** Die Vorschau zeigt das Dokument (es gibt HTML). */
  reading: () => boolean
  /** Das Dokument hat Überschriften für die Gliederung. */
  available: () => boolean
  /** Misst Breite und Länge neu (`measured`), bevor eine Taste die Leiste umschaltet. */
  measure: () => void
}

/**
 * Die Leiste neben einem Dokument mit Gliederung oder Anmerkungen (aus DocumentLayout.vue gezogen,
 * technik/249). Ist die Vorschau breit, steht sie fest daneben: von selbst bei einem langen
 * Dokument, sonst wie zuletzt umgeschaltet (`pinned`). Schmal liegt sie nur auf Wunsch darüber
 * (`overlay`). `review` wählt zwischen Gliederung und Anmerkungen.
 */
export function useDocumentRail(inputs: DocumentRailInputs) {
  const review = ref(false)
  const wide = ref(false)
  const long = ref(false)
  const pinned = ref<boolean>()
  const overlay = ref(false)
  const railOpen = computed(
    () =>
      inputs.reading() &&
      (review.value || inputs.available()) &&
      (wide.value ? (pinned.value ?? long.value) : overlay.value)
  )
  const expanded = computed(() => railOpen.value && !review.value)
  const reviewOpen = computed(() => railOpen.value && review.value)

  /** Breit ab 900 Pixel; lang ab drei Überschriften und zwei Bildschirmhöhen. */
  function measured(isWide: boolean, isLong: boolean): void {
    wide.value = isWide
    if (isWide) overlay.value = false
    long.value = isLong
  }

  function toggle(showReviews = false): void {
    // Nach einem Größenwechsel kann die Taste vor dem nächsten ResizeObserver-Bild eintreffen.
    inputs.measure()
    const opening = !railOpen.value || review.value !== showReviews
    review.value = showReviews
    if (wide.value) pinned.value = opening
    else overlay.value = opening
  }

  function closeRail(): void {
    if (wide.value) pinned.value = false
    else overlay.value = false
  }

  return { review, wide, overlay, railOpen, expanded, reviewOpen, measured, toggle, closeRail }
}
