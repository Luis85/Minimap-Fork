/**
 * Karten für eigene Seiten der Agenten (remote-control/144): Ein Rahmen schickt keinen Zugang mit, darum steht eine
 * zufällige Karte in seiner Adresse. Sie gilt für ein Gerät, eine Seite und eine Fassung, und nur, solange die Seite
 * offen ist.
 */
import { randomBytes } from 'node:crypto'
import { remoteItems } from '../../../shared/remote'
import type { RemoteDrawn } from '../../ports/remote-control'

/** So lange gilt eine Karte nach dem letzten Lesen der Seite; eine offene liest das Handy alle zehn Sekunden. */
const IDLE_MS = 10 * 60_000
const MOST = 64

interface Card {
  token: string
  page: string
  version: number
  until: number
}

export function draftCards(now: () => number = Date.now) {
  const cards = new Map<string, Card>()
  return {
    /** Die Adresse der Seite für dieses Gerät; dieselbe, solange Karte und Fassung gelten. */
    address(token: string, page: string, { version, entry }: RemoteDrawn): string {
      for (const [ticket, { until }] of cards) if (until <= now()) cards.delete(ticket)
      const [known] =
        [...cards].find(([, card]) => card.token === token && card.page === page && card.version === version) ?? []
      const ticket = known ?? randomBytes(32).toString('hex')
      // Die zuletzt gelesene steht hinten: Vorn fällt die älteste heraus.
      cards.delete(ticket)
      cards.set(ticket, { token, page, version, until: now() + IDLE_MS })
      for (const oldest of [...cards.keys()].slice(0, -MOST)) cards.delete(oldest)
      return `${remoteItems.draft}${ticket}/${entry}`
    },
    find(ticket: string): Card | undefined {
      const card = cards.get(ticket)
      return card && card.until > now() ? card : undefined
    }
  }
}
export type DraftCards = ReturnType<typeof draftCards>
