import type { AnalyticsRead } from '@src/shared/agent-api/operations/analytics'

export const emptyAnalytics: AnalyticsRead = async (_, input) => ({
  ok: true,
  value: {
    section: input.section,
    offset: 0,
    total: 0,
    snapshot: 'a'.repeat(64),
    today: '2027-01-02',
    timeZone: 'UTC',
    rows: []
  }
})
