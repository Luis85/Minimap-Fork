/** Der Start einer System-Shell im Ausführer von createTerminals. */
import type { TerminalSize } from '../../shared/terminal'
import type { LifecycleEvent } from '../../shared/terminal/terminal-lifecycle'
import { startFilter } from '../../shared/terminal/terminal-output'
import type { WindowConnection } from '../ports/connection'
import type { Disposable } from '../ports/disposable'
import type { ShellCommand } from '../ports/host-platform'
import type { TerminalRun } from '../ports/pty'
import { ptyEnvironment } from './terminal-pty'
import { terminalReplay } from './terminal-replay'
import { announceTerminal, publishTerminalData, trackPty, type Runtime, type PtyParts } from './terminal-runtime'
/** Der bestätigte Startkontext. Die Belegung geht nur beim Spawn an die PTY über. */
export interface ShellOpening {
  agent?: string
  command: ShellCommand
  cwd: string
  connection?: string
  takeFolderUse?: () => Disposable | undefined
  /** Der Lauf des Agenten in diesem Terminal (Codex); sein Token je Session endet mit der PTY. */
  agentRun?: TerminalRun | undefined
}

export function shellOpeningEvent(
  owner: WindowConnection,
  shellId: string,
  size: TerminalSize,
  opening: ShellOpening
): LifecycleEvent {
  const { agent, connection } = opening
  return {
    type: 'shell-open',
    owner: owner.id,
    shellId,
    size,
    ...(agent && { awaitView: true as const }),
    ...(connection !== undefined && { connection })
  }
}

export function openShellPty(
  { pty: port, log, ...observer }: PtyParts,
  { owner, shellId, opening }: { owner: WindowConnection; shellId: string; opening: ShellOpening },
  { pty: id, size }: { pty: number; size: TerminalSize },
  current: () => Runtime | undefined,
  dispatch: (event: LifecycleEvent) => void
): Runtime {
  const { command, cwd, connection, takeFolderUse } = opening
  const folderUse = takeFolderUse?.()
  const pty = port.spawn({
    file: command.file,
    args: command.args,
    cwd,
    env: ptyEnvironment(command.env),
    cols: size.cols,
    rows: size.rows,
    tree: 'session',
    ...(opening.agentRun && { agentRun: opening.agentRun })
  })
  const replay = terminalReplay(size.rows)
  const send = (data: string): void => {
    replay.push(data)
    publishTerminalData(current(), 'live', data)
  }
  const tracked = trackPty(
    id,
    {
      pty,
      kind: 'shell',
      owner,
      connection,
      log,
      filter: startFilter(null, send),
      cursor: { push: send, end() {} },
      shellId,
      folderUse,
      replay,
      shellInfo: { shell: command.name, folder: cwd, ...(opening.agent && { agent: opening.agent }) }
    },
    dispatch,
    observer
  )
  announceTerminal(tracked)
  return tracked
}
