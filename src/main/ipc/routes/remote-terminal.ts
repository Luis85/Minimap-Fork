import type { RemoteAction } from '../../../shared/remote'
import type { TerminalScreen } from '../../../shared/terminal'
import type { Session } from '../../../shared/session'
import type { OpenEnvironment } from '../../ports/window-registry'
import { deliverPrompt } from '../../terminal'
import { showsEmptyPrompt } from '../../../shared/rename/prompt-screen'
import type { RemoteSources } from './remote-control'
import type { RemoteView } from '../../ports/remote-control'

const keys = {
  up: '\x1b[A',
  down: '\x1b[B',
  left: '\x1b[D',
  right: '\x1b[C',
  enter: '\r',
  escape: '\x1b',
  tab: '\t',
  backspace: '\x7f',
  interrupt: '\x03'
}
const frame = (identity: string | undefined, screen: TerminalScreen) =>
  JSON.stringify([identity, screen.cursorRow, screen.cursorColumn, screen.rows])
export function terminalAccess({ registry, list, terminals, permitted }: RemoteSources) {
  let sequence = 0
  const tickets = new Map<string, { sequence: number; frame: string; writable: boolean }>()
  return (session: Session, environment: OpenEnvironment, live: () => boolean) => {
    const { id } = session
    const root = environment.path
    const key = JSON.stringify([root, id])
    const inWindow = () => {
      const owner = terminals.terminalOwner(id)
      return (
        !!owner &&
        !owner.isClosed() &&
        registry.environmentPages().some((row) => row.page.id === owner.id && row.environment.path === root)
      )
    }
    const current = () =>
      live() && inWindow() && !terminals.isChanging(id) && permitted(root, session.cwd, session.model)
    async function read(): Promise<RemoteView | undefined> {
      if (!(await list.sessionInEnvironment(root, id)) || !live()) return
      const listed = await list.listedNow(id)
      const status = listed?.status ?? session.status ?? 'running'
      if (status === 'ended') return
      const connection = current() ? terminals.terminalForInput(id) : undefined
      const screen = await connection?.screen()
      if (!live() || (screen && !current())) return
      const answer =
        screen?.rows
          .map((row) => row.text.trimEnd())
          .join('\n')
          .trim() ||
        session.recentMessages?.join('\n') ||
        session.lastMessage ||
        ''
      const writable =
        !!connection &&
        !!screen &&
        listed?.location === 'background' &&
        status === 'free' &&
        showsEmptyPrompt(screen, listed.name)

      if (!screen || !connection) {
        tickets.delete(key)
        return { sequence: 0, status, writable: false, turns: [{ prompt: '', answer: answer.slice(-16000) }] }
      }
      const signature = frame(connection.identity, screen)
      const previous = tickets.get(key)
      const version = previous?.frame === signature && previous.writable === writable ? previous.sequence : ++sequence
      tickets.set(key, { sequence: version, frame: signature, writable })
      return {
        sequence: version,
        status,
        writable,
        turns: [],
        terminal: {
          lines: screen.rows.map((row) => row.text),
          row: screen.cursorRow,
          column: screen.cursorColumn,
          interactive: true
        }
      }
    }
    async function apply(version: number, prompt?: string, keyInput?: string) {
      const ticket = tickets.get(key)
      if (!ticket || ticket.sequence !== version || !current() || !terminals.beginPrompt(id)) return false
      try {
        const connection = terminals.terminalForInput(id)
        if (!connection || !(await list.sessionInEnvironment(root, id))) return false
        const screen = await connection.screen()
        if (
          !screen ||
          frame(connection.identity, screen) !== ticket.frame ||
          !current() ||
          tickets.get(key)?.sequence !== version
        )
          return false
        tickets.delete(key)
        if (keyInput !== undefined) return connection.write(keyInput)
        if (!ticket.writable || !prompt) return false
        return await deliverPrompt(
          {
            current,
            stillAllowed: async () => current(),
            verifyTarget: () => list.sessionInEnvironment(root, id),
            connection: () => connection,
            listed: () => list.listedAfresh(id)
          },
          prompt
        )
      } finally {
        terminals.endPrompt(id)
      }
    }
    async function act(input: RemoteAction) {
      if (input.decision === 'key') return apply(input.sequence, undefined, keys[input.key])
      if (input.decision === 'type') return apply(input.sequence, undefined, '\x1b[200~' + input.text + '\x1b[201~')
      return false
    }
    async function send(prompt: string, version: number) {
      if (/^[!/#]|[\p{Cc}]/u.test(prompt.replaceAll('\n', ' '))) return false
      return apply(version, prompt)
    }
    return { read, send, act }
  }
}
