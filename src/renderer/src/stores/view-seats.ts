/** VERSUCH (oberflaechen-architektur/12, wird verworfen): die Plätze, die `ViewHost` für Ansichten anbietet. */
import { defineStore } from 'pinia'
import { shallowReactive } from 'vue'
import type { SeatRegion } from '../frame/staged-view'

export interface Seat {
  element: HTMLElement
  region: SeatRegion
  active: boolean
}

const RANK: Record<SeatRegion, number> = { right: 2, main: 1, nested: 0 }

export const useViewSeatsStore = defineStore('viewSeats', () => {
  /** Je Inhalt (`<typ>:<id>`) die angebotenen Plätze, je `ViewHost` einer. */
  const seats = shallowReactive(new Map<string, ReadonlyMap<symbol, Seat>>())

  function offer(key: string, host: symbol, seat: Seat | undefined): void {
    const next = new Map(seats.get(key))
    if (seat) next.set(host, seat)
    else if (!next.delete(host)) return
    if (next.size) seats.set(key, next)
    else seats.delete(key)
  }

  /** Ein Zuhause geht vor einer Vorschau, die rechte Leiste vor dem Hauptbereich. */
  function seatOf(key: string): Seat | undefined {
    let best: Seat | undefined
    for (const seat of seats.get(key)?.values() ?? []) if (!best || RANK[seat.region] > RANK[best.region]) best = seat
    return best
  }

  return { offer, seatOf }
})
