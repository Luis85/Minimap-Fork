/**
 * VERSUCH (oberflaechen-architektur/12, wird verworfen): was eine Ansicht erklärt, die montiert bleibt und ohne
 * Neuaufbau zwischen Regionen umzieht (`keep: 'mounted'`, `moves: true`). Kennt keinen Bereich.
 */
import type { Component } from 'vue'

/** Wo ein Platz liegt: rechte Leiste, Hauptbereich oder in einer anderen Ansicht (nur Vorschau, kein Zuhause). */
export type SeatRegion = 'right' | 'main' | 'nested'

/** Was die Ansicht über ihren Platz erfährt; ohne Platz ist sie geparkt. */
export interface ViewPlace {
  region: SeatRegion | undefined
  element: HTMLElement | undefined
  /** Der Platz hat die Tastatur. */
  active: boolean
}

/** Ein Inhalt, der montiert bleibt; ein anderes `build` baut ihn absichtlich neu auf. */
export interface KeptContent {
  id: string
  build?: number
}

export interface StagedView {
  /** `<erweiterung>.<name>` */
  type: string
  /** Bekommt `id` und `place`. */
  component: Component
  /** Welche Inhalte leben, auch ohne Platz. Das weiß nur der Bereich. */
  kept: () => readonly KeptContent[]
  /** Was der Bereich beobachtet, solange die Umgebung steht (heute der Beitrag `followers`). */
  follow?: () => void
}
