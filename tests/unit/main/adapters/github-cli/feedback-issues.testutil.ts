/** Gemeinsame Konten, Zeitpunkte und Antworten für die Suche nach einer Rückmeldung. */
import { expect, vi } from 'vitest'

/** Eine Sekunde vor dem Fünfminutenfenster. */
export const before = '2026-12-29T07:56:59Z'
export const during = '2026-12-29T08:02:00Z'
export const after = '2026-12-29T08:02:01Z'
export const attemptedAt = Date.parse(during)
export const foreignAuthor = { login: 'Lin', id: 17 }
export const author = { id: 8, login: 'Ada' }
export const post = { title: 'Rückmeldung', body: 'Erste\nzweite Zeile', author }
export const url = (number: number) => `https://github.com/MichaelKayos/Minimap/issues/${number}`
export const pullUrl = (number: number) => `https://github.com/MichaelKayos/Minimap/pull/${number}`
export const candidate = (number: number, exact = true, time = after) => ({
  number,
  url: url(number),
  createdAt: Date.parse(time),
  own: true,
  exact
})
export const foreignCandidate = (number: number, login = foreignAuthor.login, time = after) => ({
  ...candidate(number, true, time),
  own: false,
  login
})
export const selection = (...candidates: ReturnType<typeof candidate>[]) => ({
  candidates,
  fingerprint: expect.stringMatching(/^[a-f0-9]{64}$/)
})
export const issue = (number: number, created_at = after) => ({
  number,
  created_at,
  html_url: url(number),
  user: author,
  title: post.title,
  body: post.body
})
export const foreignIssue = (number: number) => ({ ...issue(number), user: foreignAuthor })
export const different = (number: number) => ({ ...foreignIssue(number), title: 'Anders' })
export const others = Array.from({ length: 20 }, (_, i) => different(i + 1))
export const empty = { value: [] }
export const readShortScan = (value: unknown[]) => vi.fn().mockResolvedValueOnce({ value }).mockResolvedValueOnce(empty)
