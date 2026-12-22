import { ref } from 'vue'
import { followValue } from '../../../shared/contract/follow-value'
import type { OrphanedSandbox, OrphanKeepReply, OrphanRemoveReply } from '../../../shared/sandbox/orphan'
import { orphanKept, sandboxRemoved, type ActionFailure } from '../start/start-page'
import type { SandboxDoing } from '../start/sandbox-texts'
import { latest } from '../util/latest'

/** Woher die verwaisten kommen und wer sie behält oder löscht; die Startseite reicht API und Store herein. */
interface OrphanServices {
  subscribe: (listener: (list: OrphanedSandbox[]) => void) => () => void
  request: () => Promise<OrphanedSandbox[]>
  foreignWriter: (path: string) => Promise<boolean>
  keep: (path: string) => Promise<OrphanKeepReply>
  remove: (path: string) => Promise<OrphanRemoveReply>
}

/**
 * Die verwaisten Sandboxes der Startseite (sandbox-projekt/06): folgt ihrer Liste, sieht nach Sessions außerhalb und
 * führt „Behalten …“ und „Löschen“ aus, eines nach dem anderen.
 */
export function useOrphans(services: OrphanServices) {
  const orphans = ref<OrphanedSandbox[]>([])
  /** Die Pfade, in denen Fremdes arbeitet oder es sich nicht nachsehen lässt. */
  const foreign = ref<ReadonlySet<string>>(new Set())
  /** An dieser arbeitet Minimap gerade, und was es tut. */
  const working = ref<{ path: string; doing: SandboxDoing }>()
  const next = latest()

  /** Eine nach der anderen; bis zur neuen Antwort gilt die alte. */
  async function look(): Promise<void> {
    const isLatest = next()
    for (const { path } of orphans.value) {
      const found = await services.foreignWriter(path).catch(() => false)
      if (!isLatest()) return
      const paths = new Set(foreign.value)
      if (found) paths.add(path)
      else paths.delete(path)
      foreign.value = paths
    }
  }

  function follow(): () => void {
    return followValue(services.subscribe, services.request, (list) => {
      // Ohne verwaiste bleibt alles, wie es ist: Die Startseite liest sonst jede Änderung zweimal.
      if (list.length > 0 || orphans.value.length > 0) orphans.value = list
    })
  }

  /** Der Hinweis dazu, wenn es einen gibt. */
  async function run(
    path: string,
    doing: SandboxDoing,
    act: () => Promise<ActionFailure | undefined>
  ): Promise<ActionFailure | undefined> {
    if (working.value !== undefined) return undefined
    working.value = { path, doing }
    try {
      return await act()
    } finally {
      working.value = undefined
    }
  }

  return {
    orphans,
    foreign,
    working,
    look,
    follow,
    keep: (path: string) => run(path, 'moving', () => orphanKept(() => services.keep(path))),
    remove: (path: string) => run(path, 'removing', () => sandboxRemoved(() => services.remove(path)))
  }
}
