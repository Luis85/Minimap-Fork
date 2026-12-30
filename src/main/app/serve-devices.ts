/**
 * Remote Control am Terminal von `minimap serve --remote` (remote-control/146, 369): ein- und ausschalten, koppeln,
 * Geräte zeigen, ihre Rechte ändern und sie entfernen. Nur für ein Terminal ohne Bildschirmsteuerung; sonst zeigt
 * `serve-menu.ts` dasselbe als Menü. Gelesen wird nur, solange keine Rückfrage steht (`serve-questions.ts`); entschieden wird im Kern.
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
import type { RemoteLeft } from '../../shared/remote/settings'
import { shown, type Words } from './own-command'

interface DeviceParts {
  /** Schreibt auf das Terminal. */
  say(text: string): void
  /** Schickt dem Kern eine Zeile. */
  send(line: string): void
  words: Words
}

type Open = NonNullable<ServedNews['open']>

/** Der Befehl zu einer Zeile, oder `undefined`, wenn sie keiner der gezeigten ist. */
type Command =
  | { do: 'help' }
  | { do: 'show' }
  | { do: 'pair' }
  | { do: 'on' | 'off' }
  | { do: 'allow' | 'forbid'; number: number; right: ServedRight }
  | { do: 'remove' | 'take-back'; number: number }

function commandOf(text: string, { commands, rights }: Words['serve']['remote']): Command | undefined {
  const [verb = '', number, right, ...more] = text.trim().toLowerCase().split(/\s+/u)
  const named = (Object.keys(commands) as (keyof typeof commands)[]).find((name) => commands[name] === verb)
  if (!named || more.length > 0) return undefined
  if (named === 'help' || named === 'show' || named === 'pair' || named === 'on' || named === 'off')
    return number === undefined ? { do: named } : undefined
  if (!number || !/^\d{1,3}$/u.test(number)) return undefined
  if (named === 'remove' || named === 'take-back')
    return right === undefined ? { do: named, number: Number(number) } : undefined
  const wanted = SERVED_RIGHTS.find((name) => rights[name] === right)
  return wanted && { do: named, number: Number(number), right: wanted }
}

/** Was ein Gerät darf, als Wörter; lesen und Nachrichten senden darf jedes. */
export const rightsOf = (device: ServedDevice, remote: Words['serve']['remote']): string[] => [
  remote.always,
  ...SERVED_RIGHTS.filter((right) => device[right]).map((right) => remote.rightNames[right])
]

export function createServeDevices({ say, send, words }: DeviceParts) {
  const { remote } = words.serve
  /** Die Kennung je Nummer, ab 1; eine Nummer wird nie neu vergeben. */
  const numbers: string[] = []
  let current: readonly ServedDevice[] | undefined
  let on = false
  /** Die Chats je Nummer, wie bei den Geräten. */
  const chats: string[] = []
  let left: readonly RemoteLeft[] = []

  const numberOf = (id: string): number => numbers.indexOf(id) + 1 || numbers.push(id)
  const lineOf = (device: ServedDevice): string =>
    `  ${numberOf(device.id)}: ${shown(device.name) || remote.unnamed} (${rightsOf(device, remote).join(', ')})\n`
  const list = (devices: readonly ServedDevice[]): string =>
    devices.length > 0 ? `${remote.devices}\n${devices.map(lineOf).join('')}` : `${remote.none}\n`
  /** Erlaubnisse, die noch gelten, obwohl ihr Gerät sie nicht mehr geben dürfte. */
  function leftOver(): string {
    if (left.length === 0) return ''
    const lines = left.map(({ session, title, project, device }) => {
      const number = chats.indexOf(session) + 1 || chats.push(session)
      return `  ${number}: ${shown(title)} (${shown(project)}, ${shown(device ?? '') || remote.leftRemoved})\n`
    })
    return `${remote.left}: ${remote.commands['take-back']}\n${lines.join('')}`
  }
  const help = (): string => `${remote.help(remote.commands, remote.rights)}\n`

  function invitation({ url, fingerprint }: Open, open: string): string {
    const picture = renderUnicodeCompact(`${url}/#${open}`, { ecc: 'L', border: 2 })
    return `\n${picture}\n${remote.address}: ${url}\n${remote.code}: ${open.slice(0, 3)} ${open.slice(3)} (${remote.lasts})\n${remote.fingerprint}: ${shown(fingerprint)}\n`
  }

  /** Läuft sie, wo und ob auch die App sie einschaltete; sonst, dass sie aus ist und wie sie wieder angeht. */
  function standing(open: Open | undefined): string {
    if (!open) return `${remote.off}: ${remote.commands.on}\n`
    const also = open.by.includes('app') ? `${remote.alsoOn}\n` : ''
    return `${remote.address}: ${open.url}\n${also}`
  }

  return {
    /** Vor dem Ende dieses Terminals: Läuft die Freigabe, bleiben Rückfragen danach ohne Antwort. */
    leaving(warn: (text: string) => void): void {
      if (on) warn(`${remote.unanswered}\n`)
    },
    heard(news: ServedNews): void {
      const { open, devices, to, problem } = news
      const before = current
      const changed = !before || on !== !!open
      current = devices
      on = !!open
      left = news.left ?? []
      if (changed) say(standing(open))
      if (!before) say(`${list(devices)}${leftOver()}${help()}`)
      if (open?.code && (to === 'pair' || !before)) say(invitation(open, open.code))
      if (problem) say(`${remote.problems[problem]}\n`)
      if (!before || to === 'pair' || to === 'on' || to === 'off') return
      if (to) return say(`${list(devices)}${leftOver()}`)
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
      if (!('number' in command)) return send(servedOrderLine({ do: command.do }))
      if (command.do === 'take-back') {
        const session = chats[command.number - 1]
        if (!session || !left.some((chat) => chat.session === session)) return say(`${remote.unclear}\n`)
        return send(servedOrderLine({ do: 'take-back', session }))
      }
      const device = numbers[command.number - 1]
      if (!device || !current?.some(({ id }) => id === device)) return say(`${remote.problems.gone}\n`)
      const order: ServedOrder =
        'right' in command ? { do: command.do, device, right: command.right } : { do: 'remove', device }
      send(servedOrderLine(order))
    }
  }
}
