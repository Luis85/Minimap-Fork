// Das Backlog am Handy spricht von Arbeit, nicht von Pull Requests (remote-control/323).
import { expect, it } from 'vitest'
import { remotePulls as german } from '@src/shared/i18n/de/remote-pulls'
import { remotePulls as english } from '@src/shared/i18n/en/remote-pulls'
import { remote as germanRemote } from '@src/shared/i18n/de/remote'
import { remote as englishRemote } from '@src/shared/i18n/en/remote'
import { pullRequests as germanWords } from '@src/shared/i18n/de/pull-requests'
import { pullRequests as englishWords } from '@src/shared/i18n/en/pull-requests'

/** Alle festen Texte, auch die in Funktionen: Deren Quelltext enthält ihren Wortlaut. */
function texts(value: unknown): string[] {
  if (typeof value === 'object' && value) return Object.values(value).flatMap(texts)
  return [String(value)]
}

it.each([
  ['Deutsch', german, germanRemote, germanWords],
  ['Englisch', english, englishRemote, englishWords]
])('nennt auf %s weder Pull Request noch CI noch Merge', (_name, pulls, remote, words) => {
  const { stages, tabs, damage, noResults, emptyDiff, checks, description, assignee, changes, ahead, rewritten } = words
  const shared = { stages, tabs, noResults, emptyDiff, checks, description, assignee, changes, ahead, rewritten }
  const shorts = [damage.short, damage.newer.short, damage.copies.short]
  const start = [remote.startProblem['no-pull'], remote.startProblem['no-worktree']]
  const all = texts([pulls, remote.autopilot, start, shared, shorts])
  expect(all.length).toBeGreaterThan(60)
  expect(all.filter((text) => /(?<!\p{L})(PRs?|CI)(?!\p{L})|pull.?request|merge/iu.test(text))).toEqual([])
})
