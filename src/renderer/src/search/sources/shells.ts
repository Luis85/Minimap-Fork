/**
 * Die Quelle „Terminals“ (suche/03, nur unter „Alle“): die Shells dieses
 * Fensters, rechts ihr Startordner. Beendete stehen hinten, ihr Zustand als Wort.
 * Mod+Enter öffnet eine Shell daneben (Q19).
 */
import type { OpenMode, SearchSource } from '../app-search'
import { rankedHits } from './ranked'

export interface ShellSearchItem {
  id: string
  title: string
  /** Der Startordner, klein rechts. */
  folder: string | undefined
  /** Beendet: der Zustand als Wort, sonst fehlt er. */
  ended: string | undefined
}

export interface ShellSourceInput {
  read(): readonly ShellSearchItem[]
  open(id: string, mode: OpenMode): void
}

export function shellSource(input: ShellSourceInput): SearchSource {
  return {
    id: 'shells',
    search: (query) =>
      rankedHits(
        input.read(),
        ({ title }) => title,
        query,
        ({ id, folder, ended }, parts) => ({
          id,
          source: 'shells',
          parts,
          icon: 'terminal',
          ...(folder && { context: folder }),
          beside: true,
          ...(ended && { status: { word: ended, tone: 'status-ended' }, faded: true })
        })
      ),
    open: (hit, mode) => input.open(hit.id, mode)
  }
}
