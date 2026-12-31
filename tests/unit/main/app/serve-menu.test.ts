/** Das Menü im Terminal des Servers (remote-control/482): was dasteht, was eine Taste tut und was der Kern bekommt. */
import { expect, it, vi } from 'vitest'
import { createServeMenu } from '@src/main/app/serve-menu'
import { createServeQuestions } from '@src/main/app/serve-questions'
import { cliWordsOf } from '@src/shared/agent-api/cli-face'
import { readServedOrder } from '@src/shared/agent-api/core-events'
import type { ServedNews } from '@src/shared/agent-api/core-remote'
import { fakeTerminalInput } from '@tests/fakes/terminal-input'
import { fakeTerminalScreen } from '@tests/fakes/terminal-screen'

const [first, second] = [crypto.randomUUID(), crypto.randomUUID()]
const phone = (id: string, name = 'iPhone', over = {}) => ({ id, name, answer: false, start: false, ...over })
const open = { by: ['terminal' as const], url: 'https://192.168.1.2:47831', fingerprint: 'AB:CD' }
const news = (over: Partial<ServedNews> = {}): ServedNews => ({ event: 'remote-state', open, devices: [], ...over })

function setup({ show = true, size = { rows: 40, columns: 100 } } = {}) {
  const terminal = fakeTerminalScreen(size)
  const said: string[] = []
  const sent: string[] = []
  const stop = vi.fn()
  const end = vi.fn()
  const menu = createServeMenu({
    screen: terminal.screen,
    words: cliWordsOf('de'),
    say: (text) => void said.push(text),
    send: (line) => void sent.push(line),
    stop,
    now: () => new Date(2026, 11, 30, 8, 52, 36)
  })
  const shown = show ? menu.open(end) : undefined
  return { ...terminal, menu, said, sent, stop, end, shown, orders: () => sent.map(readServedOrder) }
}

it('zeigt den Stand und alle Punkte, ohne Freigabe nur Protokoll und Ende', () => {
  const { menu, text } = setup()
  expect(text()).toContain('Minimap-Server · läuft seit 08:52:36')
  expect(text()).toContain('1  Protokoll live ansehen')
  expect(text()).toContain('4  Server beenden')
  expect(text()).not.toContain('Geräte')
  menu.heard(news({ devices: [phone(first)] }))
  expect(text()).toContain('Remote Control: an · https://192.168.1.2:47831\nGeräte: 1')
  expect(text()).toMatch(
    /1 .*Protokoll.*\n.*2 .*Ereignisse.*\n.*3 .*Leistung.*\n.*4 .*koppeln\n.*5 .*Geräte und Rechte\n.*6 .*ausschalten\n.*7 .*beenden/u
  )
})

it('öffnet das Protokoll, zeigt neue Zeilen und kehrt mit Esc zurück', () => {
  const { menu, press, text } = setup()
  menu.logged('{"at":"2026-12-30T17:41:23.588Z","level":"warn","operation":"app-data.slow","ms":104}')
  expect(text()).toContain('Protokoll: Warnungen 1, Fehler 0')
  press('enter')
  expect(text()).toContain('app-data.slow  ms=104')
  menu.logged('{"at":"2026-12-30T17:41:24.588Z","level":"info","operation":"danach"}')
  expect(text()).toContain('Info     danach')
  press('back')
  expect(text()).toContain('Server beenden')
})

it('koppelt: holt einen Code, zeigt ihn mit Bild und meldet das neue Gerät', () => {
  const { menu, press, text, orders } = setup()
  menu.heard(news())
  press('4')
  expect(orders()).toEqual([{ do: 'pair' }])
  expect(text()).toContain('Code wird geholt')
  menu.heard(news({ open: { ...open, code: '123456' }, to: 'pair' }))
  expect(text()).toContain('Code: 123 456 (gilt 30 Minuten für ein Gerät)\nZertifikat · SHA-256: AB:CD')
  expect(text()).toMatch(/[▀▄█]/u)
  menu.heard(news({ devices: [phone(first)] }))
  expect(text()).toContain('Gerät gekoppelt: iPhone')
  expect(text()).toContain('iPhone (lesen und Nachrichten senden)')
})

it('zeigt den Code nach „--pair“ gleich, in einem kleinen Fenster ohne Bild', () => {
  const { menu, text } = setup({ size: { rows: 20, columns: 80 } })
  menu.heard(news({ open: { ...open, code: '123456' } }))
  expect(text()).toContain('Code: 123 456')
  expect(text()).toContain('Fenster zu klein')
  expect(text()).toContain('Zurück')
  expect(text()).not.toMatch(/[▀▄█]/u)
})

it('ändert Rechte genau eines Geräts und entfernt es erst nach Rückfrage', () => {
  const { menu, press, text, selected, orders } = setup()
  menu.heard(news({ devices: [phone(first), phone(second, 'iPad', { start: true })] }))
  press('5', 'down', 'enter')
  expect(text()).toContain('iPad')
  expect(text()).toContain('Freigaben beantworten: nicht erlaubt')
  expect(text()).toContain('Sessions starten: erlaubt')
  press('1', '2', '3')
  expect(text()).toContain('„iPad“ entfernen?')
  expect(selected()).toContain('Nein')
  press('enter')
  expect(orders()).toEqual([
    { do: 'allow', device: second, right: 'answer' },
    { do: 'forbid', device: second, right: 'start' }
  ])
  press('3', 'down', 'enter')
  expect(orders().at(-1)).toEqual({ do: 'remove', device: second })
})

it('hält die Wahl am Gerät fest, auch wenn ein anderes davor geht', () => {
  const { menu, press, selected, text } = setup()
  menu.heard(news({ devices: [phone(first), phone(second, 'iPad')] }))
  press('5', 'down')
  menu.heard(news({ devices: [phone(second, 'iPad')] }))
  expect(selected()).toContain('iPad')
  press('enter')
  menu.heard(news())
  expect(text()).toContain('Kein Gerät gekoppelt')
})

it('nimmt übrige Erlaubnisse eines Chats nach Rückfrage zurück', () => {
  const { menu, press, text, orders } = setup()
  menu.heard(news({ left: [{ session: first, title: 'Export', project: 'minimap' }] }))
  press('5')
  expect(text()).toContain('Erlaubnisse gelten noch: Export (minimap, entferntes Gerät)')
  press('1', '2')
  expect(orders()).toEqual([{ do: 'take-back', session: first }])
})

it('schaltet nach Rückfrage aus, ohne sie wieder ein, und nennt ein Problem', () => {
  const { menu, press, text, orders } = setup()
  menu.heard(news())
  press('6', '2')
  menu.heard({ event: 'remote-state', devices: [], to: 'off' })
  expect(text()).toContain('Remote Control: aus')
  expect(text()).not.toContain('koppeln')
  press('5')
  menu.heard({ event: 'remote-state', devices: [], to: 'on', problem: 'failed' })
  expect(text()).toContain('Remote Control nicht eingeschaltet')
  expect(orders()).toEqual([{ do: 'off' }, { do: 'on' }])
})

it('beendet erst nach „Ja“, mit Strg+C sofort, und zeigt, was den Server hält', () => {
  const { menu, press, text, stop } = setup()
  press('4', 'enter')
  expect(stop).not.toHaveBeenCalled()
  press('4', '2')
  expect(stop).toHaveBeenCalledTimes(1)
  expect(text()).toContain('Server wird beendet')
  menu.say('Kern läuft weiter: Session arbeitet\n')
  expect(text()).toContain('Kern läuft weiter: Session arbeitet')
  press('interrupt')
  expect(stop).toHaveBeenCalledTimes(2)
  expect(text()).toContain('Kern läuft weiter')
  press('down')
  expect(text()).not.toContain('Kern läuft weiter')
})

it('macht einer Rückfrage Platz und zeigt danach nur ihr Ergebnis', async () => {
  const { menu, said, isOpen, text } = setup({ show: false })
  const { input, type } = fakeTerminalInput()
  const words = cliWordsOf('de')
  const questions = createServeQuestions({ input, words, say: menu.say, idle: menu.open, send() {}, interrupt() {} })
  menu.say('Kern bereit\n')
  questions.rest()
  expect(isOpen()).toBe(true)
  expect(text()).toContain('Kern bereit')
  const holder = { kind: 'client', id: 'c-1', name: 'Skript' } as const
  questions.heard({ event: 'access-asked', request: 1, holder, folder: '/projekt', level: 'see' })
  expect(isOpen()).toBe(false)
  await vi.waitFor(() => expect(said.at(-1)).toContain('Client: Skript'))
  type('1h')
  questions.heard({ event: 'access-answered', request: 1, outcome: 'granted' })
  expect(isOpen()).toBe(true)
  expect(text()).toContain('Zugriff erteilt')
  expect(text()).not.toContain('Skript')
  questions.dispose()
  expect(isOpen()).toBe(false)
})
