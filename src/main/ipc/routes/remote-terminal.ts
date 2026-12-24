import type { RemoteAction, RemoteView } from '../../../shared/remote'
import type { TerminalScreen } from '../../../shared/terminal'
import type { Session } from '../../../shared/session'
import type { OpenEnvironment } from '../../ports/window-registry'
import { deliverPrompt } from '../../terminal'
import { bracketedPaste } from '../../../shared/prompts/encode/terminal'
import { showsEmptyPrompt } from '../../../shared/rename/prompt-screen'
import type { RemoteSources } from './remote-control'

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
function acceptsInput(
  listed: import('../../../shared/sessions/listed-activity').ListedNow | undefined,
  screen: TerminalScreen
) {
  return listed?.location === 'background' && listed.status === 'free' && showsEmptyPrompt(screen, listed.name)
}
/**
 * Was das Handy zuletzt sah. `run`: das Terminal und ob die Session darin arbeitet; `since`: die erste Nummer, seit der
 * beides gilt. Strg+C meint den Lauf, alles andere genau diesen Bildschirm.
 */
interface Ticket {
  sequence: number
  frame: string
  writable: boolean
  run: string
  since: number
}
const runOf = (identity: string | undefined, status: RemoteView['status']) =>
  JSON.stringify([identity, status === 'free'])

/** `readOnly` liest eine Session, deren Eingabe hier nicht verbunden ist (`remote-reading.ts`). */
export function terminalAccess(
  { registry, list, terminals, permitted }: RemoteSources,
  readOnly: (session: Session, environment: OpenEnvironment) => Promise<RemoteView | undefined>
) {
  let sequence = 0
  const tickets = new Map<string, Ticket>()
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
    const statusOf = async () => {
      const listed = await list.listedNow(id)
      return { listed, status: listed?.status ?? session.status ?? 'running' }
    }
    async function read(): Promise<RemoteView | undefined> {
      if (!(await list.sessionInEnvironment(root, id)) || !live()) return
      const { listed, status } = await statusOf()
      if (status === 'ended') return
      const connection = current() ? terminals.terminalForInput(id) : undefined
      const screen = await connection?.screen()
      if (!live() || (screen && !current())) return
      if (!screen || !connection) {
        tickets.delete(key)
        const view = await readOnly(session, environment)
        // Das Lesen dauert: Inzwischen kann die Freigabe enden oder das Projekt zugehen.
        return live() ? view : undefined
      }
      const writable = acceptsInput(listed, screen)
      return rendered(screen, connection.identity, writable, status)
    }
    function rendered(
      screen: TerminalScreen,
      identity: string | undefined,
      writable: boolean,
      status: RemoteView['status']
    ): RemoteView {
      const signature = frame(identity, screen)
      const previous = tickets.get(key)
      const version = previous?.frame === signature && previous.writable === writable ? previous.sequence : ++sequence
      const run = runOf(identity, status)
      const since = previous?.run === run ? previous.since : version
      tickets.set(key, { sequence: version, frame: signature, writable, run, since })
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
    /** Schreibt Strg+C, solange im selben Terminal derselbe Lauf arbeitet, auch wenn der Bildschirm weiterlief. */
    async function interrupt(version: number) {
      const shown = tickets.get(key)
      if (!shown || version < shown.since || version > shown.sequence) return false
      return exclusively(async () => {
        const connection = await openInput()
        const { status } = await statusOf()
        const latest = tickets.get(key)
        const same = latest?.since === shown.since && latest.run === runOf(connection?.identity, status)
        if (!connection || !same || !current()) return false
        // Ein zweites Strg+C kann die CLI beenden: Es braucht einen neuen Stand.
        tickets.delete(key)
        return connection.write(keys.interrupt)
      })
    }
    async function openInput() {
      const connection = terminals.terminalForInput(id)
      return connection && (await list.sessionInEnvironment(root, id)) ? connection : undefined
    }
    /** Solange tippt hier niemand sonst automatisch. */
    async function exclusively(work: () => Promise<boolean>): Promise<boolean> {
      if (!current() || !terminals.beginPrompt(id)) return false
      try {
        return await work()
      } finally {
        terminals.endPrompt(id)
      }
    }
    async function sameScreen(version: number, signature: string) {
      const connection = await openInput()
      if (!connection) return
      const screen = await connection.screen()
      if (
        !screen ||
        frame(connection.identity, screen) !== signature ||
        !current() ||
        tickets.get(key)?.sequence !== version
      )
        return
      return connection
    }
    async function apply(version: number, prompt?: string, keyInput?: string) {
      const ticket = tickets.get(key)
      if (!ticket || ticket.sequence !== version) return false
      return exclusively(async () => {
        const connection = await sameScreen(version, ticket.frame)
        if (!connection || !current()) return false
        tickets.delete(key)
        if (keyInput !== undefined) return connection.write(keyInput)
        if (!ticket.writable || !prompt) return false
        return deliverPrompt(
          {
            current,
            stillAllowed: async () => current(),
            verifyTarget: () => list.sessionInEnvironment(root, id),
            connection: () => connection,
            listed: () => list.listedAfresh(id)
          },
          prompt
        )
      })
    }
    async function act(input: RemoteAction) {
      if (input.decision === 'key' && input.key === 'interrupt') return interrupt(input.sequence)
      if (input.decision === 'key') return apply(input.sequence, undefined, keys[input.key])
      if (input.decision === 'type') return apply(input.sequence, undefined, bracketedPaste(input.text))
      return false
    }
    async function send(prompt: string, version: number) {
      if (/^[!/#]|[\p{Cc}]/u.test(prompt.replaceAll('\n', ' '))) return false
      return apply(version, prompt)
    }
    return { read, send, act }
  }
}
