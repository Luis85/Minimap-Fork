/**
 * Das Menü im Terminal von `minimap serve` (remote-control/482): der Stand des Servers und was der Mensch hier tun kann,
 * dazu mitlaufend das Protokoll (`serve-log.ts`), die Ereignisse (`serve-events.ts`) und die Leistung (`serve-performance.ts`). Entschieden wird wie bei den getippten Befehlen im Kern.
 *
 * - Es ist nur offen, solange keine Rückfrage steht (`serve-questions.ts`); die braucht das Terminal zeilenweise.
 * - Die Wahl hängt an der Kennung, nie am Platz: Geht ein Gerät, während jemand Enter drückt, trifft es kein anderes.
 * - Was sich nicht zurückdrehen lässt oder Handys trennt, fragt nach, und vorgewählt ist „Nein“.
 * - Was `minimap serve` sonst zeilenweise sagt, steht hier als Hinweis, bis zur nächsten Taste.
 */
import { renderUnicodeCompact } from 'uqr'
import { SERVED_RIGHTS, type ServedDevice, type ServedNews, type ServedOrder } from '../../shared/agent-api/core-remote'
import { performanceOrderLine, servedOrderLine } from '../../shared/agent-api/core-events'
import type { Disposable } from '../ports/disposable'
import type { OpenScreen, ScreenKey, ScreenLine, ScreenSize, TerminalScreen } from '../ports/terminal-screen'
import { shown, type Words } from './own-command'
import { rightsOf } from './serve-devices'
import { createServeEvents } from './serve-events'
import { createServeLog } from './serve-log'
import { createServePerformance } from './serve-performance'
import { clockOf } from './serve-rolling'

interface MenuParts {
  screen: TerminalScreen
  words: Words
  /** Schreibt auf das Terminal, solange das Menü zu ist. */
  say(text: string): void
  /** Schickt dem Kern eine Zeile. */
  send(line: string): void
  /** Bittet den Kern um sein Ende, wie Strg+C. */
  stop(): void
  now?: () => Date
}

/** Die mitlaufenden Ansichten, in der Folge des Menüs. */
const LIVE = ['log', 'events', 'performance'] as const
type Live = (typeof LIVE)[number]

type View =
  | { at: 'menu' | Live | 'pair' | 'devices' }
  | { at: 'device'; id: string }
  | { at: 'confirm'; question: string; yes: () => void; back: View }

interface Choice {
  /** Bleibt gleich, solange dasselbe gemeint ist. */
  id: string
  label: string
  run(): void
}

/** So viele Zeilen Hinweise bleiben stehen. */
const NOTICES = 4

export function createServeMenu({ screen, words, say, send, stop, now = () => new Date() }: MenuParts) {
  const { menu, remote } = words.serve
  const started = now()
  const live = {
    log: createServeLog(words, started),
    events: createServeEvents(words, started),
    performance: createServePerformance(words, started)
  }
  const isLive = (at: View['at']): at is Live => (LIVE as readonly string[]).includes(at)
  let performanceFile = ''
  const since = clockOf(started)
  let news: ServedNews | undefined
  let view: View = { at: 'menu' }
  let selected: string | undefined
  let notices: string[] = []
  let opened: OpenScreen | undefined
  /** Seit dem letzten Schließen stand nur eine Rückfrage da: Von ihr bleibt bloß das Ergebnis. */
  let asked = false

  const order = (what: ServedOrder): void => send(servedOrderLine(what))
  const nameOf = ({ name }: ServedDevice): string => shown(name) || remote.unnamed
  const deviceOf = (id: string): ServedDevice | undefined => news?.devices.find((device) => device.id === id)

  function go(to: View): void {
    view = to
    selected = undefined
    if (isLive(to.at)) live[to.at].follow()
  }
  function notice(text: string): void {
    notices = [...notices, ...text.split('\n').filter((line) => line.trim())].slice(-NOTICES)
    opened?.changed()
  }

  /** Fragt nach und kehrt danach dorthin zurück, wo gefragt wurde. */
  const confirmed = (question: string, yes: () => void) => (): void => {
    const back = view
    go({ at: 'confirm', question, yes, back })
  }
  const goes = (at: Live | 'devices') => (): void => go({ at })
  const back = (): Choice => ({ id: 'back', label: menu.back, run: leave })

  function mainChoices(): Choice[] {
    const on = !!news?.open
    const pair = (): void => {
      if (!news?.open?.code) order({ do: 'pair' })
      go({ at: 'pair' })
    }
    const turnOff = confirmed(menu.askOff, () => order({ do: 'off' }))
    const end = confirmed(menu.askStop, () => {
      notice(menu.stopping)
      stop()
    })
    return [
      ...LIVE.map((id) => ({ id, label: menu[id].open, run: goes(id) })),
      ...(on ? [{ id: 'pair', label: menu.pair, run: pair }] : []),
      ...(news ? [{ id: 'devices', label: menu.manage, run: goes('devices') }] : []),
      ...(news && !on ? [{ id: 'on', label: menu.turnOn, run: () => order({ do: 'on' }) }] : []),
      ...(on ? [{ id: 'off', label: menu.turnOff, run: turnOff }] : []),
      { id: 'stop', label: menu.stop, run: end }
    ]
  }

  function devicesChoices(): Choice[] {
    const devices = (news?.devices ?? []).map((device) => ({
      id: device.id,
      label: `${nameOf(device)} (${rightsOf(device, remote).join(', ')})`,
      run: () => go({ at: 'device', id: device.id })
    }))
    const left = (news?.left ?? []).map(({ session, title, project, device }) => ({
      id: `left:${session}`,
      label: `${remote.left}: ${shown(title)} (${shown(project)}, ${shown(device ?? '') || remote.leftRemoved})`,
      run: confirmed(menu.askTakeBack(shown(title)), () => order({ do: 'take-back', session }))
    }))
    return [...devices, ...left, back()]
  }

  function deviceChoices(id: string): Choice[] {
    const device = deviceOf(id)
    if (!device) return [back()]
    const rights = SERVED_RIGHTS.map((right) => ({
      id: right,
      label: menu.right(remote.rightNames[right], device[right]),
      run: () => order({ do: device[right] ? 'forbid' : 'allow', device: id, right })
    }))
    const remove = confirmed(menu.askRemove(nameOf(device)), () => order({ do: 'remove', device: id }))
    return [...rights, { id: 'remove', label: menu.remove, run: remove }, back()]
  }

  function choices(): Choice[] {
    switch (view.at) {
      case 'log':
      case 'events':
      case 'performance':
        return []
      case 'menu':
        return mainChoices()
      case 'pair':
        return [{ id: 'new', label: menu.newCode, run: () => order({ do: 'pair' }) }, back()]
      case 'devices':
        return devicesChoices()
      case 'device':
        return deviceChoices(view.id)
      case 'confirm': {
        const { yes, back: before } = view
        const accept = (): void => {
          go(before)
          yes()
        }
        return [
          { id: 'no', label: menu.no, run: leave },
          { id: 'yes', label: menu.yes, run: accept }
        ]
      }
    }
  }

  function leave(): void {
    if (view.at === 'confirm') return go(view.back)
    if (view.at !== 'menu') go({ at: view.at === 'device' ? 'devices' : 'menu' })
  }

  const chosen = (list: readonly Choice[]): number =>
    Math.max(
      list.findIndex(({ id }) => id === selected),
      0
    )

  function choose(key: ScreenKey): void {
    const list = choices()
    const at = chosen(list)
    if (key === 'up') selected = list.at(at - 1)?.id
    else if (key === 'down') selected = list[(at + 1) % list.length]?.id
    else if (key === 'home') selected = list[0]?.id
    else if (key === 'end') selected = list.at(-1)?.id
    else if (key === 'enter') list[at]?.run()
    else if (typeof key === 'object' && /^[1-9]$/u.test(key.char)) list[Number(key.char) - 1]?.run()
  }

  const isKey = (pressed: ScreenKey, char: string): boolean =>
    typeof pressed === 'object' && pressed.char.toLowerCase() === char

  function key(pressed: ScreenKey): void {
    if (pressed === 'interrupt') return stop()
    notices = []
    if (pressed === 'back') leave()
    else if (view.at === 'performance' && isKey(pressed, menu.performance.turnKey))
      send(performanceOrderLine(!live.performance.isOn()))
    else if (isLive(view.at)) live[view.at].key(pressed)
    else choose(pressed)
  }

  function standing(): ScreenLine[] {
    const { warn, error } = live.log.problems()
    const open = news?.open
    const also = open?.by.includes('app') ? ` · ${remote.alsoOn}` : ''
    const state = open ? `${menu.remoteOn} · ${open.url}${also}` : menu.remoteOff
    return [
      { text: `${menu.title} · ${menu.since(since)}`, tone: 'title' },
      ...(news ? [{ text: `Remote Control: ${state}` }, { text: menu.devices(news.devices.length) }] : []),
      { text: menu.problems(warn, error), tone: error > 0 ? 'error' : warn > 0 ? 'warn' : undefined },
      ...(live.performance.isOn() ? [{ text: menu.performance.runs }] : [])
    ]
  }

  /** `room`: so viele Zeilen hat das Bild; passt es nicht, genügen Adresse und Code. */
  function invitation(room: number): ScreenLine[] {
    const open = news?.open
    if (!open) return [{ text: `Remote Control: ${menu.remoteOff}` }]
    const { url, fingerprint, code } = open
    if (!code) return [{ text: menu.pairWaits }]
    const facts = [
      `${remote.address}: ${url}`,
      `${remote.code}: ${code.slice(0, 3)} ${code.slice(3)} (${remote.lasts})`,
      `${remote.fingerprint}: ${shown(fingerprint)}`
    ]
    const picture = renderUnicodeCompact(`${url}/#${code}`, { ecc: 'L', border: 2 }).split('\n')
    const fits = picture.length + facts.length <= room
    return [...facts, ...(fits ? picture : [menu.tooSmall])].map((text) => ({ text }))
  }

  function heading(room: number): ScreenLine[] {
    switch (view.at) {
      case 'pair':
        return [{ text: menu.pair, tone: 'title' }, ...invitation(room)]
      case 'devices':
        return [{ text: menu.manage, tone: 'title' }, ...(news?.devices.length ? [] : [{ text: remote.none }])]
      case 'device': {
        const device = deviceOf(view.id)
        return [{ text: device ? nameOf(device) : remote.problems.gone, tone: 'title' }]
      }
      case 'confirm':
        return [{ text: view.question, tone: 'title' }]
      case 'log':
      case 'events':
      case 'performance':
      case 'menu':
        return standing()
    }
  }

  function render(size: ScreenSize): ScreenLine[] {
    const hints = notices.map((text): ScreenLine => ({ text }))
    if (isLive(view.at)) return [...live[view.at].render({ ...size, rows: size.rows - hints.length }), ...hints]
    const list = choices()
    const at = chosen(list)
    const items = list.map(({ label }, index): ScreenLine => {
      const text = `${index === at ? '›' : ' '} ${index < 9 ? index + 1 : ' '}  ${label}`
      return { text, tone: index === at ? 'selected' : undefined }
    })
    const below = [...(hints.length > 0 ? [{ text: '' }, ...hints] : []), { text: '' }]
    const footer: ScreenLine = { text: menu.keys, tone: 'quiet' }
    const top = heading(size.rows - items.length - below.length - 3)
    return [...top, { text: '' }, ...items, ...below, footer]
  }

  return {
    /** Eine Zeile aus dem Protokoll des Kerns. */
    logged(line: string): void {
      if (live.log.add(line)) opened?.changed()
    },
    /** Eine Zeile aus dem Journal der Ereignisse. */
    happened(line: string): void {
      if (live.events.add(line)) opened?.changed()
    },
    /** Eine Zeile aus dem Leistungsprotokoll. */
    measured(line: string): void {
      if (live.performance.add(line)) opened?.changed()
    },
    /** Wo das Leistungsprotokoll steht, wenn es mitschreibt. */
    writesTo: (file: string): void => void (performanceFile = file),
    /** Der Kern schreibt das Leistungsprotokoll jetzt mit oder nicht mehr. */
    measures(on: boolean): void {
      live.performance.turned(on)
      if (on) notice(menu.performance.started(shown(performanceFile)))
      opened?.changed()
    },
    /** Sagt etwas: als Hinweis im offenen Menü, sonst auf dem Terminal und danach auch hier. */
    say(text: string): void {
      if (opened) return notice(text)
      say(text)
      if (asked) notices = []
      notice(text)
    },
    /** Vor dem Ende dieses Terminals: Läuft die Freigabe, bleiben Rückfragen danach ohne Antwort. */
    leaving(warn: (text: string) => void): void {
      if (news?.open) warn(`${remote.unanswered}\n`)
    },
    heard(next: ServedNews): void {
      const before = news
      news = next
      if (next.problem) notice(remote.problems[next.problem])
      // Mit `--pair` gestartet: Der Code steht gleich da.
      if (!before && next.open?.code) go({ at: 'pair' })
      const added = before && next.devices.filter(({ id }) => !before.devices.some((device) => device.id === id))
      if (added?.length) {
        notice(`${remote.paired}: ${added.map(nameOf).join(', ')}`)
        if (view.at === 'pair') go({ at: 'devices' })
      }
      // Wer eben entfernt wurde, hat keine eigene Ansicht mehr.
      if (view.at === 'device' && !deviceOf(view.id)) go({ at: 'devices' })
      opened?.changed()
    },
    /** Zeigt das Menü, bis eine Rückfrage kommt oder der Kern endet. `end`: Niemand drückt mehr eine Taste. */
    open(end: () => void): Disposable {
      const open = screen.open({
        render,
        key,
        end() {
          opened = undefined
          end()
        }
      })
      opened = open
      return {
        dispose() {
          opened = undefined
          asked = true
          open.dispose()
        }
      }
    }
  }
}
