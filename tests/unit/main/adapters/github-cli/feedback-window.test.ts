/** GitHub setzt die Erstellungszeit und den Date-Kopf nicht zwingend mit derselben Uhr (release/08). */
import { expect, it, vi } from 'vitest'
import { findIssue } from '@src/main/adapters/github-cli/feedback-issues'
import { attemptedAt, different, issue, post, url } from './feedback-issues.testutil'

const secondsBefore = (seconds: number) => new Date(attemptedAt - seconds * 1000).toISOString().replace('.000Z', 'Z')

it.each([1, 299, 300])(
  'nennt auch das eigene Issue von %i Sekunden vor dem Zeitkopf mit Erstellungszeit',
  async (seconds) => {
    const time = secondsBefore(seconds)
    const read = vi.fn(async () => ({ value: [issue(42, time), issue(41, secondsBefore(301))] }))
    const result = await findIssue(post, read, attemptedAt)
    expect(result).toMatchObject({
      candidates: [{ number: 42, url: url(42), createdAt: Date.parse(time), own: true, exact: true }]
    })
  }
)

it('liest auf der nächsten Seite bis zur Fünfminutengrenze und hält danach an', async () => {
  const read = vi.fn(async (path: string) => {
    if (path.endsWith('&page=1')) return { value: [{ ...different(45), created_at: secondsBefore(1) }] }
    if (path.endsWith('&page=2')) return { value: [issue(44, secondsBefore(300))] }
    if (path.endsWith('&page=3')) return { value: [issue(43, secondsBefore(301))] }
    throw new Error('Über die Grenze hinaus weitergesucht')
  })
  const result = await findIssue(post, read, attemptedAt)
  expect(result).toMatchObject({ candidates: [{ number: 44, createdAt: attemptedAt - 300_000 }] })
  expect(read).toHaveBeenCalledTimes(3)
})

it('lässt beim wortgleichen fremden Bot nur den Namen weg und erhält alle Vorschläge', async () => {
  const bot = { ...issue(44), user: { id: 17, login: 'x[bot]' } }
  const read = vi.fn(async (path: string) => (path.endsWith('&page=1') ? { value: [bot, issue(43)] } : { value: [] }))
  const result = await findIssue(post, read, attemptedAt)
  expect(result).toMatchObject({
    candidates: [
      { number: 43, own: true },
      { number: 44, url: url(44), own: false, exact: true, createdAt: Date.parse(bot.created_at) }
    ]
  })
  expect(JSON.stringify(result)).not.toContain('x[bot]')
  if ('reason' in result) throw new Error(result.reason)
  expect(result.candidates[1]).not.toHaveProperty('login')
})

it('schließt eine leere Suche mit genau einem Durchgang ab', async () => {
  const read = vi.fn(async () => ({ value: [] }))
  await expect(findIssue(post, read, attemptedAt)).resolves.toMatchObject({ candidates: [] })
  expect(read).toHaveBeenCalledOnce()
})
