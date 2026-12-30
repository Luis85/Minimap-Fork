/** Die Meldung nach dem Umstellen (`MoveNote.vue`): was gilt, der Weg zurück, oder warum es blieb, wie es war. */
import { shallowRef } from 'vue'

interface Said {
  text: string
  /** Nimmt den Schritt zurück; ohne geht es nicht (mehr). */
  back?: () => Promise<void>
}

export function useMoveNote() {
  const said = shallowRef<Said>()
  /**
   * Sagt es sofort und tut es dann; `work` nennt, warum es nicht ging. `true`: Es ging nicht, und seitdem kam nichts
   * Neueres dazu.
   */
  async function run(step: Said, work: () => Promise<string | undefined>): Promise<boolean> {
    said.value = step
    const refused = await work()
    if (!refused || said.value !== step) return false
    said.value = { text: refused }
    return true
  }
  return {
    said,
    run,
    /** Eine Meldung ohne Schritt davor. */
    tell: (text: string): void => void (said.value = { text }),
    undo: (): void => void said.value?.back?.(),
    close: (): void => void (said.value = undefined)
  }
}
export type MoveNote = ReturnType<typeof useMoveNote>
