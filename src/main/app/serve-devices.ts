/**
 * Die Geräte des Servers am Terminal von `minimap serve --remote` (remote-control/146): koppeln, zeigen, Rechte ändern,
 * entfernen. Gelesen wird nur, solange keine Rückfrage steht (`serve-questions.ts`); entschieden wird im Kern.
 *
 * Jedes Gerät behält für die Dauer dieses Laufs seine Nummer, auch wenn ein anderes geht: Sonst träfe ein Befehl, der
 * schon getippt ist, ein anderes Gerät. Der Code steht nur hier am Bildschirm.
 */
import { renderUnicodeCompact } from 'uqr'
import {
  SERVED_RIGHTS,
  type ServedDevice,
  type ServedNews,
  type ServedOrder,
  type ServedRight
} from '../../shared/agent-api/core-remote'
import { servedOrderLine } from '../../shared/agent-api/core-events'
import { shown, type Words } from './own-command'

interface DeviceParts {
  /** Schreibt auf das Terminal. */
  say(text: string): void
  /** Schickt dem Kern eine Zeile. */
  send(line: string): void
  words: Words
}

/** Der Befehl zu einer Zeile, oder `undefined`, wenn sie keiner der gezeigten ist. */
type Command =
  | { do: 'help' }
  | { do: 'show' }
  | { do: 'pair' }
  | { do: 'allow' | 'forbid'; number: number; right: ServedRight }
  | { do: 'remove'; number: number }

function commandOf(text: string, { commands, rights }: Words['serve']['remote']): Command | undefined {
  const [verb = '', number, right, ...more] = text.trim().toLowerCase().split(/\s+/u)
  const named = (Object.keys(commands) as (keyof typeof commands)[]).find((name) => commands[name] === verb)
  if (!named || more.length > 0) return undefined
  if (named === 'help' || named === 'show' || named === 'pair') return number === undefined ? { do: named } : undefined
  if (!number || !/^\d{1,3}$/u.test(number)) return undefined
  if (named === 'remove') return right === undefined ? { do: named, number: Number(number) } : undefined
  const wanted = SERVED_RIGHTS.find((name) => rights[name] === right)
  return wanted && { do: named, number: Number(number), right: wanted }
}

export function createServeDevices({ say, send, words }: DeviceParts) {
  const { remote } = words.serve
  /** Die Kennung je Nummer, ab 1; eine Nummer wird nie neu vergeben. */
  const numbers: string[] = []
  let current: readonly ServedDevice[] | undefined

  const numberOf = (id: string): number => numbers.indexOf(id) + 1 || numbers.push(id)
  function lineOf({ id, name, ...has }: ServedDevice): string {
    const rights = [
      remote.always,
      ...SERVED_RIGHTS.filter((right) => has[right]).map((right) => remote.rightNames[right])
    ]
    return `  ${numberOf(id)}: ${shown(name) || remote.unnamed} (${rights.join(', ')})\n`
  }
  const list = (devices: readonly ServedDevice[]): string =>
    devices.length > 0 ? `${remote.devices}\n${devices.map(lineOf).join('')}` : `${remote.none}\n`
  const help = (): string => `${remote.help(remote.commands, remote.rights)}\n`

  function invitation({ url, fingerprint }: ServedNews, open: string): string {
    const picture = renderUnicodeCompact(`${url}/#${open}`, { ecc: 'L', border: 2 })
    return `\n${picture}\n${remote.address}: ${url}\n${remote.code}: ${open.slice(0, 3)} ${open.slice(3)} (${remote.lasts})\n${remote.fingerprint}: ${shown(fingerprint)}\n`
  }

  return {
    heard(news: ServedNews): void {
      const { url, code: open, devices, to, problem } = news
      const before = current
      current = devices
      if (!before) {
        say(`${open ? '' : `${remote.address}: ${url}\n`}${list(devices)}${help()}`)
      }
      if (open && (to === 'pair' || !before)) say(invitation(news, open))
      if (problem) say(`${remote.problems[problem]}\n`)
      if (!before || to === 'pair') return
      if (to) return say(list(devices))
      // Von selbst: ein neues Gerät. Alles andere kam von hier und hat seine eigene Antwort.
      for (const device of devices)
        if (!before.some(({ id }) => id === device.id)) say(`${remote.paired}\n${lineOf(device)}`)
    },
    /** Eine getippte Zeile außerhalb jeder Rückfrage. */
    line(text: string): void {
      if (!text.trim()) return
      const command = commandOf(text, remote)
      if (!command) return say(`${remote.unclear}. ${help()}`)
      if (command.do === 'help') return say(help())
      if (command.do === 'show' || command.do === 'pair') return send(servedOrderLine({ do: command.do }))
      const device = numbers[command.number - 1]
      if (!device || !current?.some(({ id }) => id === device)) return say(`${remote.problems.gone}\n`)
      const order: ServedOrder =
        command.do === 'remove' ? { do: 'remove', device } : { do: command.do, device, right: command.right }
      send(servedOrderLine(order))
    }
  }
}
