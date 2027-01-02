/** Werkzeuganalyse. Nur das am Tor geprüfte Ziel bestimmt den Ordner. */
import * as v from 'valibot'
import {
  analyticsDescribe,
  analyticsSnapshot,
  analyticsRead,
  type AnalyticsRead
} from '../../shared/agent-api/operations/analytics'
import { callerScope, type OperationHandlers } from './gate'

export interface AnalyticsHandlerParts {
  analyticsRead?: AnalyticsRead | undefined
}

export function analyticsHandlers(
  parts: AnalyticsHandlerParts
): OperationHandlers<readonly [typeof analyticsRead, typeof analyticsDescribe, typeof analyticsSnapshot]> {
  return {
    'analytics.describe': {
      scope: callerScope,
      async run() {
        return {
          ok: true,
          value: {
            schema: 'minimap.tool-dataset.v1',
            sections: ['daily', 'sessions', 'previews'],
            sources: ['Claude transcripts', 'native session journal', 'live tools'],
            limits: [
              'Daily durations are sums over timed calls. Unknown status = calls - succeeded - failed.',
              'Session usage covers matching Claude sessions only. Whole-session totals can extend beyond the period.',
              'Masked previews require separate sharing, cover at most 500 recent calls in seven days and may be truncated at 2048 characters.'
            ]
          }
        }
      }
    },
    'analytics.snapshot': {
      scope: callerScope,
      async run({ input, scope: { environment } }) {
        if (!parts.analyticsRead) return { reason: 'analytics-unavailable' }
        const answer = await parts.analyticsRead(environment, { ...input, section: 'daily' })
        if ('reason' in answer) return answer
        const { snapshot, today, timeZone, total } = answer.value
        return { ok: true, value: { snapshot, today, timeZone, dailyRows: total } }
      }
    },
    'analytics.read': {
      scope: callerScope,
      async run({ input, scope: { environment } }) {
        if (!parts.analyticsRead) return { reason: 'analytics-unavailable' }
        if (input.offset && !input.snapshot) return { reason: 'stale-snapshot' }
        const answer = await parts.analyticsRead(environment, input)
        if ('reason' in answer) return answer
        const page = v.safeParse(analyticsRead.output, answer.value)
        if (!page.success || page.output.section !== input.section || page.output.offset !== (input.offset ?? 0))
          return { reason: 'operation-failed' }
        if (input.snapshot && input.snapshot !== page.output.snapshot) return { reason: 'stale-snapshot' }
        return { ok: true, value: page.output }
      }
    }
  }
}
