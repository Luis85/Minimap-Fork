/**
 * Hält das Board aktuell, das der Whiteboard-Editor eines Fensters zeigt
 * (whiteboard-canvas/01). Gleicher Wächter wie die Canvas im Explorer
 * (`watchCanvas`), nur gegen die Wurzel des Bereichs: im Projekt die Umgebung,
 * persönlich der Ordner im Profil. Je Fenster höchstens ein Board; es endet,
 * wenn die Oberfläche keines mehr meldet, spätestens mit dem Fenster.
 */
import type { AbsolutePath, EntryPath } from '../../shared/brands'
import { whiteboards as contract, type WhiteboardScope } from '../../shared/contract/whiteboards'
import { watchCanvas } from '../explorer'
import { publish } from '../page/publish'
import { WindowPart, type ScopeOf } from '../page/window-scope'
import type { Disposable } from '../ports/disposable'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { Logger } from '../ports/logger'
import type { Page } from '../ports/page'
import { isCanvasEntry } from './scan'

class ShownBoard implements Disposable {
  close: (() => void) | undefined

  stop(): void {
    this.close?.()
    this.close = undefined
  }

  dispose(): void {
    this.stop()
  }
}

interface WhiteboardWatchParts {
  files: EnvironmentFiles
  scopeOf: ScopeOf
  log: Pick<Logger, 'error'>
}

export function createWhiteboardWatch({ files, scopeOf, log }: WhiteboardWatchParts) {
  const shown = new WindowPart<ShownBoard>()

  /** Ab jetzt zeigt der Editor dieses Fensters das Board `entry` unter `root`; ohne `entry` keines. */
  function show(root: AbsolutePath, scope: WhiteboardScope, entry: EntryPath | undefined, contents: Page): void {
    const board = shown.of(scopeOf(contents), () => new ShownBoard())
    board.stop()
    if (entry === undefined || !isCanvasEntry(entry)) return
    board.close = watchCanvas(
      files,
      root,
      entry,
      (state) => publish(contents, contract.update, { scope, path: entry, state }),
      log
    )
  }

  return { show }
}

export type WhiteboardWatch = ReturnType<typeof createWhiteboardWatch>
