/** Remote Control am Terminal (remote-control/146, 369): was getippt wird, was der Kern bekommt und was dasteht. */
import { expect, it, vi } from 'vitest'
import { createServeDevices } from '@src/main/app/serve-devices'
import { createServeQuestions } from '@src/main/app/serve-questions'
import { cliWordsOf } from '@src/shared/agent-api/cli-face'
import { readServedOrder } from '@src/shared/agent-api/core-events'
import type { ServedNews } from '@src/shared/agent-api/core-remote'
import { fakeTerminalInput } from '@tests/fakes/terminal-input'

const [first, second] = [crypto.randomUUID(), crypto.randomUUID()]
const phone = (id: string, over = {}) => ({ id, name: 'iPhone', answer: false, start: false, ...over })
const open = { by: ['terminal' as const], url: 'https://192.168.1.2:47831', fingerprint: 'AB:CD' }
const news = (over: Partial<ServedNews> = {}): ServedNews => ({ event: 'remote-state', open, devices: [], ...over })
/** Die Freigabe ist aus. */
const off = (over: Partial<ServedNews> = {}): ServedNews => ({ event: 'remote-state', devices: [], ...over })

function setup(language: 'de' | 'en' = 'de') {
  const said: string[] = []
  const sent: string[] = []
  const devices = createServeDevices({
    say: (text) => void said.push(text),
    send: (line) => void sent.push(line),
    words: cliWordsOf(language)
  })
  return { devices, said, sent, orders: () => sent.map(readServedOrder) }
}

it('zeigt zu Beginn Adresse, Geräte und Befehle, mit Einladung auch Code und Bild', () => {
  const plain = setup()
  plain.devices.heard(news())
  expect(plain.said.join('')).toBe(
    'Adresse: https://192.168.1.2:47831\nKein Gerät gekoppelt\n' +
      'Befehle: koppeln, geräte, einschalten, ausschalten, erlaube oder verbiete <Nummer> <antworten|starten>, entferne <Nummer>, zurücknehmen <Nummer>, hilfe\n'
  )
  const inviting = setup()
  inviting.devices.heard(news({ open: { ...open, code: '123456' } }))
  expect(inviting.said.join('')).toContain('Code: 123 456 (gilt 30 Minuten für ein Gerät)\nZertifikat · SHA-256: AB:CD')
  expect(inviting.said.join('')).toMatch(/[▀▄█]/u)
})

it('meldet ein neues Gerät ohne Zusatzrechte und schickt jeden Befehl für genau dieses', () => {
  const { devices, said, orders } = setup()
  devices.heard(news({ open: { ...open, code: '123456' } }))
  devices.heard(news({ devices: [phone(first)] }))
  expect(said.at(-1)).toBe('Gerät gekoppelt\n  1: iPhone (lesen und Nachrichten senden)\n')
  for (const line of [
    'erlaube 1 antworten',
    'ERLAUBE  1 starten',
    'verbiete 1 antworten',
    'entferne 1',
    'geräte',
    'koppeln'
  ])
    devices.line(line)
  expect(orders()).toEqual([
    { do: 'allow', device: first, right: 'answer' },
    { do: 'allow', device: first, right: 'start' },
    { do: 'forbid', device: first, right: 'answer' },
    { do: 'remove', device: first },
    { do: 'show' },
    { do: 'pair' }
  ])
})

it('schaltet aus und wieder ein, bleibt dazwischen offen und sagt, wenn auch die App sie einschaltete', () => {
  const { devices, said, orders } = setup()
  devices.heard(news())
  devices.line('ausschalten')
  devices.heard(off({ to: 'off' }))
  expect(said.at(-1)).toBe('Remote Control ist aus, wieder an mit: einschalten\n')
  devices.line('einschalten')
  devices.heard(news({ open: { ...open, by: ['app', 'terminal'] }, to: 'on' }))
  expect(said.at(-1)).toBe('Adresse: https://192.168.1.2:47831\nAuch in der App eingeschaltet\n')
  expect(orders()).toEqual([{ do: 'off' }, { do: 'on' }])
})

it('nennt Erlaubnisse, deren Gerät sie nicht mehr geben dürfte, und nimmt genau die gewählte zurück', () => {
  const { devices, said, orders } = setup()
  const chat = (session: string, title: string) => ({ session, title, project: 'minimap' })
  devices.heard(news({ devices: [phone(first)] }))
  devices.heard(news({ to: 'remove', left: [chat(first, 'Export'), chat(second, 'Import')] }))
  expect(said.at(-1)).toBe(
    'Kein Gerät gekoppelt\nErlaubnisse gelten noch: zurücknehmen\n' +
      '  1: Export (minimap, entferntes Gerät)\n  2: Import (minimap, entferntes Gerät)\n'
  )
  devices.line('zurücknehmen 2')
  devices.heard(news({ to: 'take-back', left: [chat(first, 'Export')] }))
  devices.line('zurücknehmen 2')
  expect(orders()).toEqual([{ do: 'take-back', session: second }])
})

it('sagt vor dem Ende, dass danach niemand mehr antworten kann, nur solange die Freigabe läuft', () => {
  const { devices } = setup()
  const warned: string[] = []
  const leave = () => devices.leaving((text) => void warned.push(text))
  devices.heard(news())
  leave()
  devices.heard(off())
  leave()
  expect(warned).toEqual(['Danach kann niemand mehr Rückfragen beantworten\n'])
})

it('behält die Nummern, wenn ein Gerät geht: Ein Befehl trifft nie ein anderes', () => {
  const { devices, said, sent, orders } = setup()
  devices.heard(news({ devices: [phone(first), phone(second)] }))
  devices.heard(news({ devices: [phone(second)], to: 'remove' }))
  expect(said.at(-1)).toBe('Geräte\n  2: iPhone (lesen und Nachrichten senden)\n')
  devices.line('entferne 1')
  expect(sent).toEqual([])
  expect(said.at(-1)).toBe('Kein Gerät mit dieser Nummer, nichts geändert\n')
  devices.line('entferne 2')
  expect(orders()).toEqual([{ do: 'remove', device: second }])
})

it.each([
  '',
  'entferne',
  'entferne alle',
  'erlaube 1',
  'erlaube 1 alles',
  'erlaube 1 starten jetzt',
  'geräte 1',
  '1h',
  'ja'
])('„%s“ ändert nichts', (line) => {
  const { devices, sent } = setup()
  devices.heard(news({ devices: [phone(first)] }))
  devices.line(line)
  expect(sent).toEqual([])
})

it('nennt ein Problem und den Stand danach; ein Gerätename bringt keine Steuerzeichen mit', () => {
  const { devices, said } = setup('en')
  devices.heard(news({ devices: [phone(first)] }))
  devices.heard(
    news({ devices: [phone(first, { name: 'A\u001B[2J', start: true })], to: 'allow', problem: 'not-granted' })
  )
  expect(said.slice(-2)).toEqual([
    'Not saved, right not granted\n',
    expect.stringMatching(/^Devices\n {2}1: A.+\(read and send messages, start sessions\)\n$/u)
  ])
  expect(said.join('').replaceAll('\n', '')).not.toMatch(/\p{Cc}/u)
})

it('nimmt einer Rückfrage keine Zeile ab und liest danach weiter', async () => {
  const keyboard = fakeTerminalInput()
  const idle = vi.fn()
  const sent: string[] = []
  const questions = createServeQuestions({
    ...{ input: keyboard.input, say: () => {}, send: (line) => void sent.push(line) },
    ...{ interrupt: vi.fn(), words: cliWordsOf('de') },
    idle: (end) => keyboard.input.lines({ line: idle, end })
  })
  // Ohne Freigabe liest zwischen den Fragen niemand.
  expect(keyboard.reads()).toBe(false)
  questions.rest()
  keyboard.type('geräte')
  const holder = { kind: 'client', id: 'c', name: 'Skript' } as const
  questions.heard({ event: 'access-asked', request: 1, holder, folder: '/projekt', level: 'control' })
  // Bis die Frage dasteht, zählt nichts.
  keyboard.type('entferne 1')
  await vi.waitFor(() => expect(keyboard.reads()).toBe(true))
  keyboard.type('entferne 1')
  keyboard.type('nein')
  questions.heard({ event: 'access-answered', request: 1, outcome: 'declined' })
  keyboard.type('koppeln')
  expect(idle.mock.calls).toEqual([['geräte'], ['koppeln']])
  expect(sent).toHaveLength(1)
  questions.dispose()
  expect(keyboard.reads()).toBe(false)
})
