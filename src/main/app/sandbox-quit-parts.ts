/**
 * Die Sandbox-Projekte beim Beenden im Zusammenbau (sandbox-projekt/09): Fenster, Meldungen und Liste zu
 * `sandbox/at-quit.ts`, und was gerade umzieht, für die Anzeige in jedem Fenster.
 */
import { sandbox as contract } from '../../shared/contract/sandbox'
import { messages } from '../../shared/i18n/current'
import { pathPlatformFor } from '../../shared/path-containment'
import type { EnvironmentOpener } from '../environment'
import type { Broadcast } from '../page/publish'
import { readyToAsk } from '../page/window-question'
import type { DialogHost } from '../ports/host-dialog'
import type { PlatformId } from '../ports/host-platform'
import type { WindowRegistry } from '../ports/window-registry'
import { createSandboxesAtQuit, type Inside } from '../sandbox'
import type { AppWindows } from '../windows'
import type { sandboxParts } from './sandbox-parts'

/** Unter der Grenze eines Schritts (10 s): So passt das Aufräumen der App-Daten noch hinein. */
const LIMITS = { lookMs: 4_000, removeMs: 8_000 }
/** So lange darf ein Fenster nach der Zustimmung brauchen, bis es zu ist. */
const CLOSE_LIMIT_MS = 10_000
const CLOSE_POLL_MS = 50

interface Parts {
  sandboxes: ReturnType<typeof sandboxParts>
  platform: { id: PlatformId }
  windows: Pick<AppWindows, 'showStartWindow' | 'updateStartWindow'> & {
    registry: Pick<WindowRegistry, 'pages' | 'pageShown' | 'environmentPages' | 'closePage' | 'focusedPage'>
  }
  opener: Pick<EnvironmentOpener, 'recentEnvironments'>
  dialog: Pick<DialogHost, 'message'>
  broadcast: Broadcast
  /** Ein Neustart der App ist vorgemerkt (Erweiterungen). */
  restarting(): boolean
}

/**
 * Schließt die Umgebungs-Fenster darin. Ist sonst keines zu sehen, kommt zuerst die Startseite: Sie zeigt den Umzug,
 * und mit dem letzten Fenster endete sonst die App. Mit `showStart` kommt sie immer.
 */
export async function closeWindowsIn(
  windows: Pick<AppWindows, 'showStartWindow'> & {
    registry: Pick<WindowRegistry, 'pages' | 'pageShown' | 'environmentPages' | 'closePage'>
  },
  inside: Inside,
  transition: symbol,
  { limitMs = CLOSE_LIMIT_MS, showStart = false }: { limitMs?: number; showStart?: boolean } = {}
): Promise<boolean> {
  const { registry } = windows
  const open = () => registry.environmentPages().filter(({ environment }) => inside(environment.path))
  const closing = new Set(open().map(({ page }) => page.pageId))
  const othersShown = registry.pages().some(({ pageId }) => !closing.has(pageId) && registry.pageShown(pageId))
  if (showStart || !othersShown) windows.showStartWindow()
  for (const pageId of closing) registry.closePage(pageId, { transition })
  const end = Date.now() + limitMs
  while (open().length > 0) {
    if (Date.now() >= end) return false
    await new Promise((resolve) => setTimeout(resolve, CLOSE_POLL_MS))
  }
  return true
}

export function sandboxQuitParts({ sandboxes, platform, windows, opener, dialog, broadcast, restarting }: Parts) {
  const { all, changesOf, workOf, insideOf, closeIdle, deletion, keeping, orphans } = sandboxes
  let moving: string[] = []
  /** Eine, die in diesem Lauf entstand, zählt auch, wenn sie nicht mehr in der Liste steht. */
  const present = () =>
    orphans.holdsLock() &&
    (sandboxes.createdNow() || orphans.list().length > 0 || opener.recentEnvironments().some(({ sandbox }) => sandbox))
  const atQuit = createSandboxesAtQuit({
    all,
    changesOf,
    workOf,
    insideOf,
    closeIdle,
    remove: deletion.remove,
    noteForeignWriter: deletion.noteForeignWriter,
    keeping,
    platform: pathPlatformFor(platform.id),
    present,
    isOrphan: (path) => orphans.find(path) !== undefined,
    restarting,
    closeWindows: (inside, transition) => closeWindowsIn(windows, inside, transition),
    async refused(name, reason) {
      await dialog.message(windows.registry.focusedPage(), {
        kind: 'error',
        message: messages().sandbox.keepFailed[reason],
        detail: `${name}\n\n${messages().dialogs.quit.staysOpen}`
      })
    },
    showMoving(names) {
      moving = names
      broadcast(contract.movingChanged, names)
    },
    moved(path) {
      void orphans.claim(path)
      windows.updateStartWindow(opener.recentEnvironments())
    },
    limits: LIMITS
  })
  return {
    ...atQuit,
    /** Ob beim Beenden wegen einer Sandbox zu fragen sein kann: Es braucht dafür ein bereites Fenster. */
    mayAsk: () => atQuit.mayAsk() && windows.registry.pages().some(readyToAsk),
    /** Was die Fenster vom Umzug zeigen, und ihr „Abbrechen“. */
    shown: { moving: () => moving, stopMoving: atQuit.stopMoving }
  }
}
