/**
 * Der eine Weg in ein Terminal (terminal/76, ADR 0026 Q40): Schreiben, Größe
 * ändern und Schließen, für jede Art mit denselben drei Funktionen. Jede wird
 * ein Ereignis für `nextAccess` mit dem Fenster, das fragt; ob es das Terminal
 * besitzt und was daraus an der PTY folgt, entscheidet der Lebenszyklus
 * (`shared/terminal/terminal-lifecycle.ts`), ausgeführt von `dispatch` in
 * `terminals.ts`. Die Routen von Sessions (`terminal.*`), Shells (`shell.*`)
 * und Start-Terminals (`new-session.*`) rufen nur diese. Aus `terminals.ts`
 * ausgelagert wie `shellAccess`.
 */
import type { SessionId } from '../../shared/brands'
import type { AccessEffect, AccessEvent } from '../../shared/sessions/session-access'
import type { LifecycleEvent } from '../../shared/terminal/terminal-lifecycle'
import type { TerminalSize } from '../../shared/terminal'
import type { Page } from '../ports/page'

/**
 * Welches Terminal des Fensters gemeint ist, bis terminal/77 eine `TerminalId`
 * bringt. `session`: das Terminal der Session (Anhängen oder direkt); seine
 * `connection` zählt nur beim Schließen (`terminal.detach`). `shell`: eine Shell,
 * mit ihrer Verbindung (terminal/48). `start`: das Start-Terminal `requestId`.
 */
export type TerminalTarget =
  | { kind: 'session'; sessionId: SessionId; connection?: string | undefined }
  | { kind: 'shell'; shellId: string; connection?: string | undefined }
  | { kind: 'start'; requestId: number }

/** Die Verbindung, nur wenn es eine gibt: Die Ereignisse kennen kein `undefined` dafür. */
const viaConnection = (connection: string | undefined) => (connection !== undefined ? { connection } : {})

export function terminalControl(
  dispatch: (event: AccessEvent) => readonly AccessEffect[],
  dispatchTerminal: (event: LifecycleEvent) => unknown,
  attachedConnection: (sessionId: SessionId) => string | undefined
) {
  return {
    /** Was das Fenster `owner` ins Terminal tippt; ein fremdes Fenster schreibt nichts. */
    write(target: TerminalTarget, data: string, owner: Page): void {
      if (target.kind === 'session')
        dispatchTerminal({ type: 'write', sessionId: target.sessionId, owner: owner.id, data })
      else if (target.kind === 'shell')
        dispatchTerminal({
          type: 'shell-write',
          owner: owner.id,
          shellId: target.shellId,
          data,
          ...viaConnection(target.connection)
        })
      else dispatchTerminal({ type: 'start-write', owner: owner.id, requestId: target.requestId, data })
    },
    /** Die Größe, die das Fenster `owner` meldet; ein fremdes Fenster ändert nichts. */
    resize(target: TerminalTarget, size: TerminalSize, owner: Page): void {
      if (target.kind === 'session')
        dispatchTerminal({ type: 'resize', sessionId: target.sessionId, owner: owner.id, size })
      else if (target.kind === 'shell')
        dispatchTerminal({
          type: 'shell-resize',
          owner: owner.id,
          shellId: target.shellId,
          size,
          ...viaConnection(target.connection)
        })
      else dispatchTerminal({ type: 'start-resize', owner: owner.id, requestId: target.requestId, size })
    },
    /**
     * Das Fenster schließt das Terminal. Bei einer Session baut es die Kachel ab,
     * auf Wunsch zur neuen ID `movedTo` (siehe `terminal.detach`); mit Verbindung
     * nur, wenn es noch ihre ist. Ein Start-Terminal endet ohne Session.
     */
    close(target: TerminalTarget, owner: Page, movedTo?: SessionId): void {
      if (target.kind === 'shell')
        return void dispatchTerminal({ type: 'shell-close', owner: owner.id, shellId: target.shellId })
      if (target.kind === 'start')
        return void dispatchTerminal({ type: 'start-close', owner: owner.id, requestId: target.requestId })
      const { sessionId, connection } = target
      if (connection !== undefined) {
        dispatch({ type: 'attach-cancel', sessionId, owner: owner.id, connection })
        if (attachedConnection(sessionId) !== connection) return
      }
      dispatchTerminal({ type: 'detach', sessionId, owner: owner.id, ...(movedTo !== undefined && { movedTo }) })
    }
  }
}
