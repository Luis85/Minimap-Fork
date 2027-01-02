/**
 * Die Token des Zwischenspeichers im gespeicherten Verlauf (remote-control/257). Alle Chats liegen in einer Datei: Lehnt
 * die vorige App-Fassung ein Ereignis ab, liest sie keinen mehr. Darum stehen neue Angaben in `meter`, das Unbekanntes
 * überliest, und nicht am Ereignis selbst.
 */
import * as v from 'valibot'
import { expect, it } from 'vitest'
import { storedNativeEvent } from '@src/shared/sessions/native-session'

const usage = {
  kind: 'usage',
  sessionId: '5b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b11',
  runId: 'r',
  sequence: 3,
  inputTokens: 3,
  outputTokens: 20
}
const meter = { calls: [], models: [] }

it('überliest in `meter`, was sie nicht kennt, und behält den Verbrauch', () => {
  const read = v.safeParse(storedNativeEvent, { ...usage, meter: { ...meter, spaeter: { read: 1 } } })
  expect(read.output).toEqual({ ...usage, meter })
})

it('liest Verläufe mit und ohne die Token des Zwischenspeichers', () => {
  const cached = { read: 79_557, written: 2_855, long: 2_800 }
  for (const event of [usage, { ...usage, meter }, { ...usage, meter: { ...meter, cached } }])
    expect(v.parse(storedNativeEvent, event)).toEqual(event)
})

it('lehnt eine unbekannte Angabe am Ereignis ab, darum gehört dort keine neue hin', () => {
  expect(v.is(storedNativeEvent, { ...usage, cacheTokens: 1 })).toBe(false)
})
