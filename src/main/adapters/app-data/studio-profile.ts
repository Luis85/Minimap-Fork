import * as v from 'valibot'
import { sessionIdSchema, type SessionId } from '../../../shared/brands'
import { isRecord } from '../../../shared/util/as-object'
import { APP_FILES, type AppData } from '../../ports/app-data'
import { toolSessionSchema, type StudioProfile, type ToolSession } from '../../ports/studio-profile'
import { createStudioAssignments } from './assignments'
import { createHandoffJournal } from './handoff-journal'

const MAX_SESSIONS = 500
export function jsonStudio(appData: AppData): StudioProfile {
  function sessions(): Record<string, ToolSession> {
    try {
      const all = appData.read(APP_FILES.studioTool)
      if (!isRecord(all)) return {}
      const out: Record<string, ToolSession> = {}
      for (const [id, entry] of Object.entries(all).slice(-MAX_SESSIONS)) {
        const parsed = v.safeParse(toolSessionSchema, entry)
        if (v.is(sessionIdSchema, id) && parsed.success) out[id] = parsed.output
      }
      return out
    } catch {
      return {}
    }
  }

  function remember(session: SessionId, entry: ToolSession): boolean {
    try {
      let written = false
      appData.update(APP_FILES.studioTool, (now) => {
        written = true
        const kept = Object.entries(isRecord(now) ? now : {}).filter(([id]) => id !== session)
        return Object.fromEntries([...kept.slice(-(MAX_SESSIONS - 1)), [session, entry]])
      })
      return written
    } catch {
      return false
    }
  }

  return { journal: createHandoffJournal(appData), assignments: createStudioAssignments(appData), sessions, remember }
}
