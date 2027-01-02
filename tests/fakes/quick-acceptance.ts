import { createEnvironmentServices } from '@src/main/environment'
import type { ServiceViewer, EnvironmentServices } from '@src/main/ports/environment-services'
import { createQuickAcceptances } from '@src/main/workflow'
import type { BoardWriteParts } from '@src/main/workflow/board-tickets'
import type { AbsolutePath } from '@src/shared/brands'
import { fakeClock } from './clock'

/** Die Uhr der Rücknahmen: Der Test rückt sie vor, und was fällig ist, läuft ab. `pending`: wartende Abläufe. */
export function takeBackClock() {
  const clock = fakeClock()
  const waiting = new Set<{ at: number; run(): void }>()
  return {
    now: clock.now,
    after(ms: number, run: () => void) {
      const wait = { at: clock.now() + ms, run }
      waiting.add(wait)
      return { dispose: () => void waiting.delete(wait) }
    },
    advance(ms: number) {
      clock.advance(ms)
      for (const wait of [...waiting])
        if (wait.at <= clock.now()) {
          waiting.delete(wait)
          wait.run()
        }
    },
    pending: () => waiting.size
  }
}

/** Die Teile ohne Fenster. */
const whole = (parts: BoardWriteParts) => ({
  ...{ ...parts, board: { ...parts.board, watch: { refresh: () => {}, ticketsSame: () => {} } } },
  ...{ registry: { environmentPages: () => [] }, pathPlatform: 'posix' as const }
})

/** Der Dienst einer Umgebung für einen Aufrufer, ohne Auflöser. */
export const quickAcceptanceOf = (parts: BoardWriteParts, environment: AbsolutePath, viewer: ServiceViewer) =>
  createQuickAcceptances(whole(parts))(environment).for(viewer)

/** Der echte Auflöser mit der schnellen Abnahme allein; `open` nennt die offenen Umgebungen. */
export function quickServices(
  parts: BoardWriteParts,
  open: () => readonly AbsolutePath[],
  clock?: Parameters<typeof createQuickAcceptances>[1]
): EnvironmentServices & { environmentClosed(): void } {
  const quickAcceptance = { create: createQuickAcceptances(whole(parts), clock) }
  return createEnvironmentServices({
    services: { quickAcceptance },
    openEnvironments: open,
    extensionOn: () => true,
    pathPlatform: 'posix',
    log: { error: () => {} }
  }) as unknown as EnvironmentServices & { environmentClosed(): void }
}
