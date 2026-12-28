/** Eine direkte PTY startet ohne Ansicht. Ein Shell-Tab ist nur eine zweite Form, sie anzuzeigen. */
import type { AbsolutePath, SessionId } from '../../shared/brands'
import type { Lifecycle, LifecycleEvent } from '../../shared/terminal/terminal-lifecycle'
import type { ShellKept, TerminalSize } from '../../shared/terminal'
import { streamConnectionId, type WindowConnection } from '../ports/connection'
import type { WriterLease } from '../providers'
import { openAttachPty, type AttachTarget, type PtyParts, type Runtime, type Spawn } from './terminal-runtime'
import type { DirectCommand } from './direct-commands'
import type { ShellQuery } from './shell-queries'

interface CoreTarget extends DirectCommand {
  id: SessionId
  environment: AbsolutePath
  folderUse?: AttachTarget['folderUse']
  windowlessStart?: boolean
  tab?: WindowConnection
  canShow?(owner: WindowConnection): boolean
  taken?(): void
}
interface Parts {
  ptyParts: PtyParts
  lifecycle(): Lifecycle
  runtime(id: SessionId): Runtime | undefined
  dispatch(event: LifecycleEvent, spawn?: Spawn, viewer?: WindowConnection): void
  acquire(id: SessionId, lease?: WriterLease): boolean
  watch(owner: WindowConnection): void
  changed(): void
}

export function coreDirect(parts: Parts) {
  const { dispatch, ptyParts, runtime } = parts
  const visible = new WeakMap<Runtime, (owner: WindowConnection) => boolean>()
  const core = streamConnectionId('core', 1)
  async function startCoreDirect(target: CoreTarget, lease?: WriterLease) {
    const { id, tab } = target
    if (parts.lifecycle().attached[id] || !parts.acquire(id, lease)) return false
    let started: Promise<boolean> | undefined
    try {
      dispatch(
        { type: 'attach', sessionId: id, owner: core, size: { cols: 100, rows: 30 }, direct: true },
        (effect) => {
          const own = openAttachPty(ptyParts, { ...target, onDiscovered: parts.changed }, effect, undefined, dispatch)
          // Nach dem Spawn zählt nur noch der Prozessnachweis. Ein verlorener Host bestätigt keinen Fehlstart.
          target.taken?.()
          started = own.pty.started
          if (tab && target.canShow) {
            visible.set(own, target.canShow)
            own.shellId = 'agent-' + id
            own.tab = tab.id
            own.shellInfo = { shell: target.instanceId!, agent: target.instanceId!, folder: target.cwd }
          }
          return own
        }
      )
    } catch {
      const open = parts.lifecycle().attached[id]
      if (open)
        dispatch({
          type: 'exit',
          pty: open.pty,
          exit: { kind: 'open-failed', error: 'unavailable' },
          processEnded: true
        })
      return false
    }
    dispatch({ type: 'detach-window', owner: core })
    if (tab) parts.watch(tab)
    return !!started && (await started)
  }
  function tabInfo(owner: WindowConnection, shellId: string) {
    for (const { sessionId } of Object.values(parts.lifecycle().attached)) {
      const own = runtime(sessionId)
      if (own?.tab === owner.id && own.shellId === shellId && visible.get(own)?.(owner)) return own.shellInfo
    }
    return undefined
  }
  function closeTab(owner: WindowConnection, shellId: string) {
    if (!tabInfo(owner, shellId)) return
    const open = Object.values(parts.lifecycle().attached).find((item) => 'agent-' + item.sessionId === shellId)
    if (open && (open.away || open.owner === owner.id)) dispatch({ type: 'close', sessionId: open.sessionId })
  }
  function tabs(owner: WindowConnection): ShellKept[] {
    return Object.values(parts.lifecycle().attached).flatMap(({ sessionId }) => {
      const own = runtime(sessionId)
      if (own?.tab !== owner.id || !own.shellId || !own.shellInfo || !visible.get(own)?.(owner)) return []
      return [{ ...own.shellInfo, shellId: own.shellId, terminalId: own.terminalId, ended: false }]
    })
  }
  function showTab(owner: WindowConnection, shellId: string, size: TerminalSize, connection: string) {
    const tab = tabs(owner).find((item) => item.shellId === shellId)
    if (!tab) return
    const open = Object.values(parts.lifecycle().attached).find(
      (item) => runtime(item.sessionId)?.terminalId === tab.terminalId
    )
    if (!open || (!open.away && open.owner !== owner.id)) return
    dispatch(
      { type: 'attach', owner: owner.id, sessionId: open.sessionId, size, connection, direct: true, reopenTab: true },
      undefined,
      owner
    )
    parts.watch(owner)
    return { shell: tab.shell, folder: tab.folder }
  }
  function program({ owner, shellId }: ShellQuery) {
    if (!owner || !shellId) return []
    const tab = tabs(owner).find((item) => item.shellId === shellId)
    return tab?.agent ? [{ owner, shellId, program: { running: true as const, command: tab.agent } }] : []
  }
  return { startCoreDirect, tabs, showTab, program, tabInfo, closeTab }
}
