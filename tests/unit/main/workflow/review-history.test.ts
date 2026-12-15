import { it, expect, vi } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { memoryAppData } from '@tests/fakes/app-data'
import { APP_FILES } from '@src/main/ports/app-data'
import { createReviewHistory } from '@src/main/workflow/review-history'
import { reviewDecision } from '@src/shared/workflow/review-decision'

const root = absolutePath('/geheimes-projekt')
const path = '.scratch/privat/issues/01-rechnung.md'
const start = 1_800_000_000_000
const period = 28 * 86_400_000
it('sammelt ohne Einwilligung nichts und beendet die Erfassung sofort', () => {
  const { appData, files } = memoryAppData()
  const history = createReviewHistory(appData, () => start)
  history.record(root, path, 'reopened')
  expect(history.read(root)).toEqual({ enabled: false, events: [] })
  expect(files.size).toBe(0)
  history.set(root, true)
  history.record(root, path, 'objection')
  expect(history.read(root)?.events).toHaveLength(1)
  expect(history.set(root, false)).toEqual({ enabled: false, events: [] })
  history.record(root, path, 'repeat')
  expect(history.read(root)?.events).toEqual([])
  expect(JSON.stringify([...files])).not.toContain('objection')
})
it('hält vier Ereignisarten mit pseudonymem Ticketbezug vier Wochen lang getrennt und ändert kein Urteil', () => {
  const { appData, files } = memoryAppData()
  let now = start
  const history = createReviewHistory(appData, () => now)
  const original = reviewDecision([{ checked: true, label: 'Kriterium' }], null)
  history.set(root, true)
  for (const kind of ['objection', 'finding', 'repeat', 'reopened'] as const) history.record(root, path, kind)
  now++
  history.record(root, path + '2', 'reopened')
  const state = createReviewHistory(appData, () => now).read(root)!
  expect(state.events.map((entry) => entry.kind)).toEqual(['objection', 'finding', 'repeat', 'reopened', 'reopened'])
  expect(new Set(state.events.map((e) => e.ticket)).size).toBe(2)
  expect(Object.keys(state.events[0]!).sort()).toEqual(['at', 'kind', 'ticket'])
  const local = JSON.stringify(files.get(APP_FILES.reviewHistory))
  expect(local).not.toContain(root)
  expect(local).not.toContain('rechnung')
  expect(history.read(absolutePath('/other'))?.events).toEqual([])
  now = start + period
  expect(history.read(root)?.events).toHaveLength(1)
  now++
  expect(history.read(root)?.events).toEqual([])
  expect(reviewDecision([{ checked: true, label: 'Kriterium' }], null)).toEqual(original)
})
it('unterbricht bei einem Speicherfehler weder die eigentliche Aktion noch die Abschaltung', () => {
  const { appData } = memoryAppData()
  const history = createReviewHistory(appData, () => start)
  history.set(root, true)
  const write = vi.spyOn(appData, 'setKey').mockImplementation(() => {
    throw Error()
  })
  history.record(root, path, 'repeat')
  expect(history.set(root, false)).toBeNull()
  write.mockRestore()
  history.record(root, path, 'finding')
  expect(history.read(root)).toBeNull()
  expect(JSON.stringify(appData.read(APP_FILES.reviewHistory))).not.toContain('finding')
})
