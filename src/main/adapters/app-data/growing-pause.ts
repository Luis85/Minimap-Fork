/** Der Abstand zwischen gescheiterten Anläufen (remote-control/375): Er verdoppelt sich, bis einer gelingt. */
const FIRST_PAUSE_MS = 10_000
const LONGEST_PAUSE_MS = 10 * 60_000

export type GrowingPause = ReturnType<typeof growingPause>
export function growingPause(now: () => number) {
  let pause = 0
  let until = 0
  return {
    isOver: (): boolean => now() >= until,
    /** `true`: Es war der erste Fehlschlag. */
    failed(): boolean {
      const isFirst = pause === 0
      pause = isFirst ? FIRST_PAUSE_MS : Math.min(pause * 2, LONGEST_PAUSE_MS)
      until = now() + pause
      return isFirst
    },
    succeeded(): void {
      pause = 0
      until = 0
    }
  }
}
