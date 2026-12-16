/** Die eigenen Daten des Beispiels: andere zuletzt geöffnete Ordner als in tests/web/sample-data.ts. */
import { contract } from '@src/shared/contract'
import type { RecentEnvironment } from '@src/shared/environment'
import type { ClickdummyData } from '@clickdummy/kit'

export const beispielOrte: RecentEnvironment[] = [
  { name: 'Leuchtturm', path: '/beispiel/leuchtturm', openedAt: Date.UTC(2026, 11, 16, 9, 0) },
  { name: 'Hafenkante', path: '/beispiel/hafenkante', openedAt: Date.UTC(2026, 11, 12, 14, 0) },
  { name: 'Dünenweg', path: '/beispiel/duenenweg', openedAt: Date.UTC(2026, 10, 30, 8, 0) }
]

export const beispielDaten: ClickdummyData = ({ answer }) => {
  answer(contract.environments.recent, () => beispielOrte)
  answer(contract.sessions.overviews, () => ({
    '/beispiel/leuchtturm': { count: 3, status: 'needs-you' },
    '/beispiel/hafenkante': { count: 1, status: 'running' },
    '/beispiel/duenenweg': { count: 0 }
  }))
}
