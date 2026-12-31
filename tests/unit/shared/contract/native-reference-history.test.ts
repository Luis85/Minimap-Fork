/** Drei Grenzen für Verweise im Auftrag, im früheren Journal und beim Anzeigen (native-agent-sessions/127). */
import { expect, it } from 'vitest'
import * as v from 'valibot'
import { conversation, native, storedConversation } from '@src/shared/contract/native'
import { nativeMessage } from '@src/shared/sessions/native-provider'
import { visibleConversation } from '@src/shared/sessions/native-visible-history'

const sessionId = 'c3d1f0a2-5b7e-4c1d-9a86-2f4e6b8d0c13'
const snapshot = {
  sessionId,
  phase: 'free',
  providerId: 'codex',
  accountId: 'eins',
  threadId: sessionId,
  sequence: 0,
  lastRun: null
}
const files = Array.from({ length: 50 }, (_, i) => ({ kind: 'file', entry: `notiz-${i}.txt` }))
const extra = Array.from({ length: 8 }, (_, i) => ({ kind: 'attachment', name: `quelle-${i}.md` }))
const question = { commandId: 'frage', prompt: 'Vergleiche die Fristen', events: [] }
const options = { model: 'm', profile: 'read-only', effort: null }

function chat(references: unknown[], display = {}) {
  return { snapshot, history: [{ ...question, references, ...display }] }
}

it('belässt die Versandgrenze bei 50 und nimmt keine Anzeigefelder vom Fenster an', () => {
  const draft = { sessionId, commandId: question.commandId, prompt: question.prompt, options, references: files }
  expect(v.is(native.start.input, draft)).toBe(true)
  expect(v.is(native.start.input, { ...draft, references: [...files, extra[0]] })).toBe(false)
  expect(v.is(nativeMessage.references, [...files, extra[0]])).toBe(false)
  expect(v.is(native.start.input, { ...draft, earlierAttachments: ['quelle.md'] })).toBe(false)
})

it('lässt nur überzählige ganze Anzahlen ohne Ablehnungsbeleg zu', () => {
  const refused = { reason: 'invalid' }
  const receipt = { refusedCommandId: 'frage' }
  const output = native.start.output
  expect(v.is(output, refused)).toBe(true)
  expect(v.is(output, { ...refused, ...receipt })).toBe(true)
  for (const referenceCount of [51, 52, 59]) {
    const reply = { ...refused, referenceCount }
    expect(v.parse(output, reply)).toStrictEqual(reply)
    expect(v.is(output, { ...reply, ...receipt })).toBe(false)
    expect(v.is(output, { ...reply, reason: 'busy' })).toBe(false)
  }
  for (const referenceCount of [-1, 0, 50, 51.5, '51', null, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    expect(v.is(output, { ...refused, referenceCount })).toBe(false)
  }
})

it('erhält nur einen vollständigen Pausenbeleg für die Ablehnung wegen zu vieler Verweise', () => {
  const output = native.start.output
  const pause = { previous: 'r', revision: 's', id: `recover:${sessionId}:origin` }
  const reply = { reason: 'invalid', referenceCount: 51, pause }

  expect(v.parse(output, reply)).toStrictEqual(reply)
  for (const incomplete of [
    { ...pause, id: 'origin' },
    { ...pause, id: 'recover:keine-uuid:origin' },
    { previous: pause.previous, revision: pause.revision },
    { previous: pause.previous, id: pause.id },
    { revision: pause.revision, id: pause.id }
  ]) {
    expect(v.is(output, { ...reply, pause: incomplete })).toBe(false)
  }
  expect(v.is(output, { reason: 'invalid', pause })).toBe(false)
  expect(v.is(output, { ...reply, refusedCommandId: 'frage' })).toBe(false)
})

it('behält bis zu acht nachträgliche Anhänge intern und stellt allein die Namen getrennt dar', () => {
  const raw = chat([...files, ...extra])
  const loaded = v.parse(storedConversation, structuredClone(raw))
  const view = visibleConversation(loaded)
  expect(loaded).toStrictEqual(raw)
  expect(view).toStrictEqual(chat(files, { earlierAttachments: extra.map(({ name }) => name) }))
  expect(visibleConversation(view)).toEqual(view)
  expect(v.is(storedConversation, view)).toBe(false)
  expect(v.is(conversation, raw)).toBe(false)
  for (const output of [
    native.start.output,
    native.snapshot.output,
    native.resume.output,
    native.acceptLogin.output,
    native.replay.output
  ]) {
    expect(v.is(output, { value: view })).toBe(true)
    expect(v.is(output, { value: raw })).toBe(false)
  }
})

it('macht weder einen beliebigen 51. Verweis noch einen neunten Zusatz zum früheren Anhang', () => {
  for (const last of [files[0], { kind: 'quote', text: 'Zitat' }, { kind: 'glance' }]) {
    expect(v.is(storedConversation, chat([...files, last]))).toBe(false)
  }
  expect(v.is(storedConversation, chat([...files, ...extra, extra[0]]))).toBe(false)
  expect(v.is(conversation, chat(files.slice(1), { earlierAttachments: ['quelle.md'] }))).toBe(false)
  for (const earlierAttachments of [[], ['../quelle.md'], [''], Array(9).fill('quelle.md')]) {
    expect(v.is(conversation, chat(files, { earlierAttachments }))).toBe(false)
  }
})
