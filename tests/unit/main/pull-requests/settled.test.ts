/** Erledigte Pull Requests für das Handy (remote-control/321): die Folge nach dem Ende und was von ihnen noch gilt. */
import { expect, it } from 'vitest'
import { newRecord } from '@src/main/pull-requests/records'
import { glanceOf, lastDone } from '@src/main/pull-requests/view'
import { messagesFor } from '@src/shared/i18n'
import type { PullRequest } from '@src/shared/pull-requests'
import { defaultConfig } from '@src/shared/workflow/config'

const config = defaultConfig(messagesFor('de').workflow.defaultColumns, '', '', '')
const pull = (id: string, part: Partial<PullRequest> = {}): PullRequest => ({
  ...newRecord(id, { title: id, description: '', branch: id, base: 'main', tickets: [], contextId: 'a' }),
  ...part
})

it('ordnet nach dem Ende; ein später Kommentar holt nichts nach oben', () => {
  const rows = [
    pull('offen', { updatedAt: 99 }),
    pull('alt', { merged: true, closed: true, endedAt: 1, updatedAt: 90 }),
    pull('ohne-zeit', { closed: true }),
    pull('azure', { merged: true, closed: true, mergedAt: new Date(3).toISOString() }),
    pull('neu', { closed: true, endedAt: 5, updatedAt: 6 })
  ]
  expect(lastDone(rows).map(({ id }) => id)).toEqual(['neu', 'azure', 'alt', 'ohne-zeit'])
})

it('nennt nichts, was noch zu tun wäre', () => {
  const platform = {
    ...{ kind: 'github' as const, repository: 'kim/shop', number: 4, url: 'https://github.com/kim/shop/pull/4' },
    ...{ head: 'a'.repeat(40), draft: true, labels: ['autopilot', 'blocked'], author: 'kim' },
    signals: {
      ...{ ci: 'failed' as const, conflict: true, partial: false },
      ...{ requested: true, changesRequested: false, unresolved: 2 }
    }
  }
  const settled = pull('p', { closed: true, endedAt: 5, stage: 'in-review', blockers: ['#3'], platform })
  expect(glanceOf(settled, [], config)).toEqual({
    ...{ id: 'p', title: 'p', stage: 'in-review', number: 4, platform: 'github', url: platform.url },
    ...{ draft: false, review: false, blocked: false, blockers: [], done: 'closed' },
    ...{ branch: 'p', base: 'main', updatedAt: 5 }
  })
})
