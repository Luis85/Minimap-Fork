import { computed } from 'vue'
import { hasId, type TileSession } from '../sessions/raster-tiles'
import { hasFailed, isStarting, tileSurface } from '../sessions/session-facts'
import type { useTerminalsStore } from '../stores/terminals'

type Terminals = Pick<
  ReturnType<typeof useTerminalsStore>,
  'openIds' | 'builds' | 'newSession' | 'waitsForTurn' | 'retryAttach'
>

/** Woher die Kachel ihr Terminal kennt; sie reicht die Stores herein. */
interface TileTerminalServices {
  terminals: Terminals
  /** Der Start einer neuen Session noch einmal (`useNewSessionStore().retryNewSession`). */
  retryNewSession: () => void
}

/**
 * Das Terminal auf der Kachel einer Session (technik/249): ob es eins gibt, sein Aufbau (ohne ID
 * der des Starts), ob sie startet oder scheiterte, und was die Terminal-Fläche zeigt, solange es
 * kein Bild gibt (T1). `retry` startet eine neue Session noch einmal oder hängt das Terminal neu an.
 */
export function useTileTerminal(
  session: () => TileSession,
  provisional: () => boolean,
  services: TileTerminalServices
) {
  const { terminals } = services
  const hasTerminal = computed(() => {
    const id = session().id
    return !!id && terminals.openIds.includes(id)
  })
  /** Der Aufbau: ohne ID der des Starts. */
  const build = computed(() => {
    const id = session().id
    return id ? terminals.builds.get(id) : terminals.newSession?.build
  })
  /** Eine Terminal-Fläche hat die Kachel, sobald es ein Terminal gibt oder die Session startet. */
  const hasSurface = computed(() => hasTerminal.value || provisional())
  /** Das Terminal wartet, bis es anhängen darf. */
  const queued = computed(() => {
    const tile = session()
    return hasId(tile) && terminals.waitsForTurn(tile.id)
  })
  /** Die neue Session heißt „startet“, bis das Terminal steht, oder „gescheitert“. */
  const starting = computed(() => isStarting(build.value))
  const failed = computed(() => hasFailed(build.value, !session().id && !!terminals.newSession?.failure))
  /** Was die Terminal-Fläche zeigt, solange es kein Bild gibt (T1): nur hier, einmal. */
  const surface = computed(() =>
    tileSurface({ hasSurface: hasSurface.value, build: build.value, failed: failed.value, queued: queued.value })
  )

  /** Neue Session: der Start noch einmal; sonst das Terminal neu anhängen. */
  function retry(): void {
    const id = session().id
    if (!id) services.retryNewSession()
    else terminals.retryAttach(id)
  }

  return { hasTerminal, hasSurface, build, starting, failed, surface, retry }
}
