import { safeParse } from 'valibot'
import type { AbsolutePath } from '../../../shared/brands'
import { inbox } from '../../../shared/contract/inbox'
import { changeMemory, inboxMemory, initialMemory, type MemoryChange } from '../../../shared/agent-inbox/view-memory'
import { isRecord } from '../../../shared/util/as-object'
import { APP_FILES, type AppData } from '../../ports/app-data'
import type { Page } from '../../ports/page'
import type { WindowRegistry } from '../../ports/window-registry'
import { publish } from '../../page/publish'

function read(data: AppData, path: AbsolutePath) {
  const all = data.read(APP_FILES.inboxView)
  const parsed = safeParse(inboxMemory, isRecord(all) ? all[path] : undefined)
  return parsed.success ? parsed.output : initialMemory()
}

/** Ansichten bleiben fensterlokal, Lesestand und Anheftungen teilen sich alle Fenster am selben Stamm. */
export function inboxViewRoutes(
  rootOf: (page: Page) => AbsolutePath | undefined | Promise<AbsolutePath | undefined>,
  registry: Partial<Pick<WindowRegistry, 'environmentPages'>>,
  data?: AppData
) {
  return {
    async viewMemory(_input: unknown, sender: Page) {
      const path = await rootOf(sender)
      if (!path || !data) return initialMemory()
      try {
        return read(data, path)
      } catch {
        return initialMemory()
      }
    },
    async updateView(change: MemoryChange, sender: Page) {
      const path = await rootOf(sender)
      if (!path || !data || sender.isDestroyed()) return false
      try {
        const next = changeMemory(read(data, path), change)
        data.setKey(APP_FILES.inboxView, path, next)
        if (change.kind === 'read' || change.kind === 'pin') {
          for (const { page } of registry.environmentPages?.() ?? []) {
            if (page.id !== sender.id && (await rootOf(page)) === path && !page.isDestroyed())
              publish(page, inbox.viewChanged, change)
          }
        }
        return true
      } catch {
        return false
      }
    }
  }
}
