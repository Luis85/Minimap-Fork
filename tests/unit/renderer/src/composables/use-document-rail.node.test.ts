import { describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import { useDocumentRail } from '@src/renderer/src/composables/use-document-rail'

function setup(options: { available?: boolean } = {}) {
  const reading = ref(true)
  const measure = vi.fn()
  const rail = useDocumentRail({ reading: () => reading.value, available: () => options.available ?? true, measure })
  return { rail, reading, measure }
}

describe('useDocumentRail: Leiste neben dem Dokument (technik/249)', () => {
  it('breit steht sie bei einem langen Dokument von selbst da, umgeschaltet bleibt sie zu', () => {
    const { rail, measure } = setup()
    rail.measured(true, true)
    expect(rail.expanded.value).toBe(true)
    rail.toggle()
    expect(measure).toHaveBeenCalledOnce()
    expect(rail.railOpen.value).toBe(false)
    rail.measured(true, true)
    expect(rail.railOpen.value).toBe(false)
  })

  it('schmal liegt sie nur auf Wunsch darüber; breit werden schließt das Darüberliegen', () => {
    const { rail } = setup()
    rail.measured(false, true)
    expect(rail.railOpen.value).toBe(false)
    rail.toggle()
    expect(rail.overlay.value).toBe(true)
    expect(rail.expanded.value).toBe(true)
    rail.closeRail()
    expect(rail.railOpen.value).toBe(false)
    rail.toggle()
    rail.measured(true, false)
    expect(rail.overlay.value).toBe(false)
  })

  it('die Anmerkungen öffnen sie auch ohne Gliederung; ein zweites Mal schließt sie', () => {
    const { rail, reading } = setup({ available: false })
    rail.measured(true, false)
    rail.toggle(true)
    expect(rail.reviewOpen.value).toBe(true)
    expect(rail.expanded.value).toBe(false)
    reading.value = false
    expect(rail.railOpen.value).toBe(false)
    reading.value = true
    rail.toggle(true)
    expect(rail.railOpen.value).toBe(false)
  })
})
