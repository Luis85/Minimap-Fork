/** Werkzeuganalyse. Nur das am Tor geprüfte Ziel bestimmt den Ordner. */
import * as v from 'valibot'
import { analyticsRead, type AnalyticsRead } from '../../shared/agent-api/operations/analytics'
import { callerScope, type OperationHandlers } from './gate'

export interface AnalyticsHandlerParts {
  analyticsRead?: AnalyticsRead | undefined
}

export function analyticsHandlers(parts: AnalyticsHandlerParts): OperationHandlers<readonly [typeof analyticsRead]> {
  return {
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
