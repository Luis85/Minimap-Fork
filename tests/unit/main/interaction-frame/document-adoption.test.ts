// Ticket 16: Die beantwortete Fragerunde geht erst nach der Änderungsvorschau in die Feature-Spezifikation. Die
// Vorschau liest nur; eine Änderung der Datei dazwischen verhindert das Schreiben; eine Wiederholung legt keinen
// zweiten Abschnitt an.
import grilling from '@fixtures/agent-driven-interactions/quick/grilling.json'
import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import { createInteractionFrame } from '@src/main/interaction-frame'
import { createDocumentAdoption } from '@src/main/interaction-frame/document-adoption'
import { createStoredController } from '@src/main/interaction-mcp'
import { de } from '@src/shared/i18n/de'
import { eventIdFrom, interactionIdFrom, type InteractionEventId } from '@src/shared/interactions/ids'
import { interactionRequestSchema } from '@src/shared/interactions/mcp'
import type { GrillingOp } from '@src/shared/interactions/quick/grilling-round'
import { fakeBrowserHost } from '../../../fakes/browser-host'
import { fakePage } from '../../../fakes/connection'
import { fakeInteractionPackages } from '../../../fakes/interaction-packages'
import { memoryInteractionStore } from '../../../fakes/interaction-store'
import { memoryFiles } from '../../../fakes/memory-files'
import { sessionA } from '../interaction-mcp/harness'

const T0 = Date.parse('2026-12-19T10:00:00Z')
const ENV = '/projekt'
const SPEC = 'docs/spec.md'
const I1 = interactionIdFrom('i1')!
const eid = (text: string): InteractionEventId => eventIdFrom(text)!
const caller = { environmentId: ENV, principal: 'claude', sessionId: sessionA, runId: 'run-1' }
const decoder = new TextDecoder()

async function answered(
  ops: GrillingOp[],
  answers: unknown[],
  files = memoryFiles({ [SPEC]: '# Spezifikation\n\nZiel.\n' })
) {
  let events = 0
  const controller = createStoredController(
    { now: () => T0, newId: () => I1, newEventId: () => eid(`c${++events}`) },
    memoryInteractionStore(() => T0).store
  )
  const frame = createInteractionFrame({
    controller,
    host: fakeBrowserHost(),
    packages: fakeInteractionPackages(),
    newInstance: () => `g${++events}`
  })
  const content = { ...grilling.example.content, document: { path: SPEC } }
  const request = v.parse(interactionRequestSchema, {
    tool: 'create_interaction',
    input: { ...grilling.example, content }
  })
  await controller.call(caller, request, new AbortController().signal)
  for (const op of ops) frame.select(fakePage(1), I1, { version: 1, grilling: op })
  frame.send(fakePage(1), I1, { action: 'send', version: 1, eventId: eid('s1'), answers: answers as never })
  const adoption = createDocumentAdoption({ files, words: () => de.interactions.adoption.record })
  const interaction = () => controller.book().interactions[I1]!
  const text = () => {
    const bytes = files.contents().get(SPEC)
    return bytes && decoder.decode(bytes)
  }
  return { adoption, interaction, files, text }
}

const pilot: GrillingOp[] = [
  { op: 'choose', stepId: 'audience', optionId: 'pilot' },
  { op: 'next', stepId: 'audience' },
  { op: 'choose', stepId: 'feedback', optionId: 'inbox' },
  { op: 'next', stepId: 'feedback' },
  { op: 'choose', stepId: 'duration', optionId: 'two' },
  { op: 'comment', stepId: 'duration', text: 'Ferien beachten' },
  { op: 'next', stepId: 'duration' }
]
const pilotAnswers = [
  { stepId: 'audience', optionId: 'pilot' },
  { stepId: 'feedback', optionId: 'inbox' },
  { stepId: 'duration', optionId: 'two', comment: 'Ferien beachten' }
]

describe('Übernahme der Fragerunde in die Spezifikation', () => {
  it('zeigt die geplante Änderung als Diff und schreibt dabei nichts', async () => {
    const app = await answered(pilot, pilotAnswers)
    const preview = await app.adoption.preview(app.interaction(), 1)
    if ('reason' in preview) throw new Error(preview.reason)
    expect(preview).toMatchObject({ path: SPEC, adopted: false })
    expect(preview.fileVersion).toEqual(expect.any(String))
    const added = preview.diff.hunks.flatMap((hunk) => hunk.lines.filter((line) => line.kind === 'added'))
    expect(added.map((line) => line.text)).toEqual([
      '',
      '<!-- minimap:interaction:i1 -->',
      '## Release planen',
      '',
      '### Annahmen',
      '',
      '- Zielgruppe: Pilotteam',
      '- Rückmeldungen: Agent Inbox',
      '',
      '### Abweichungen',
      '',
      '- Pilotdauer: Zwei Wochen · Empfehlung: Eine Woche · Kommentar: Ferien beachten',
      '<!-- /minimap:interaction:i1 -->'
    ])
    expect(app.text()).toBe('# Spezifikation\n\nZiel.\n')
  })

  it('schreibt nach Bestätigung einmal; eine Wiederholung dupliziert keinen Abschnitt', async () => {
    const app = await answered(pilot, pilotAnswers)
    const preview = await app.adoption.preview(app.interaction(), 1)
    if ('reason' in preview) throw new Error(preview.reason)
    const confirm = { version: 1, fileVersion: preview.fileVersion }
    expect(await app.adoption.adopt(app.interaction(), confirm)).toEqual({ written: true })
    const written = app.text()
    expect(written?.match(/<!-- minimap:interaction:i1 -->/g)).toHaveLength(1)
    // Doppelklick mit dem alten Stand, dann eine neue Vorschau: nichts mehr zu schreiben.
    expect(await app.adoption.adopt(app.interaction(), confirm)).toEqual({ written: false })
    expect(app.text()).toBe(written)
    expect(await app.adoption.preview(app.interaction(), 1)).toMatchObject({ adopted: true, diff: { hunks: [] } })
  })

  it('verweigert das Schreiben, wenn sich die Datei nach der Vorschau änderte', async () => {
    const app = await answered(pilot, pilotAnswers)
    const preview = await app.adoption.preview(app.interaction(), 1)
    if ('reason' in preview) throw new Error(preview.reason)
    await app.files.writeText(ENV as never, SPEC as never, '# Spezifikation\n\nZiel geändert.\n', 'any')
    expect(await app.adoption.adopt(app.interaction(), { version: 1, fileVersion: preview.fileVersion })).toEqual({
      reason: 'conflict',
      path: '/fileVersion'
    })
    expect(app.text()).toBe('# Spezifikation\n\nZiel geändert.\n')
    // Die Antwort bleibt; eine neue Vorschau zeigt den neuen Stand und lässt sich übernehmen.
    const again = await app.adoption.preview(app.interaction(), 1)
    if ('reason' in again) throw new Error(again.reason)
    expect(await app.adoption.adopt(app.interaction(), { version: 1, fileVersion: again.fileVersion })).toEqual({
      written: true
    })
    expect(app.text()).toContain('Ziel geändert.')
  })

  it('legt eine fehlende Spezifikation an, aber nicht, wenn sie inzwischen entstand', async () => {
    const app = await answered(pilot, pilotAnswers, memoryFiles({ 'docs/readme.md': '' }))
    const preview = await app.adoption.preview(app.interaction(), 1)
    expect(preview).toMatchObject({ fileVersion: null, adopted: false })
    await app.files.writeText(ENV as never, SPEC as never, 'Von außen\n', 'absent')
    expect(await app.adoption.adopt(app.interaction(), { version: 1, fileVersion: null })).toMatchObject({
      reason: 'conflict'
    })
    expect(app.text()).toBe('Von außen\n')
  })

  it('übernimmt nach dem Wechsel zu „Alle Nutzer“ weder Pilotdauer noch ihren Kommentar', async () => {
    const switched: GrillingOp[] = [
      ...pilot,
      { op: 'choose', stepId: 'audience', optionId: 'all' },
      { op: 'next', stepId: 'audience' },
      { op: 'choose', stepId: 'start', optionId: 'monday' },
      { op: 'next', stepId: 'start' }
    ]
    const answers = [
      { stepId: 'audience', optionId: 'all' },
      { stepId: 'feedback', optionId: 'inbox' },
      { stepId: 'start', optionId: 'monday' }
    ]
    const app = await answered(switched, answers)
    expect(app.interaction().events[0]?.payload).toEqual({ answers })
    const preview = await app.adoption.preview(app.interaction(), 1)
    if ('reason' in preview) throw new Error(preview.reason)
    const text = preview.diff.hunks.flatMap((hunk) => hunk.lines.map((line) => line.text)).join('\n')
    expect(text).toContain('Starttag: Montag')
    expect(text).not.toContain('Pilotdauer')
    expect(text).not.toContain('Ferien beachten')
  })

  it('bietet ohne gesendete Antwort oder für eine andere Fassung nichts an', async () => {
    const app = await answered([], [])
    expect(app.interaction().state).toBe('pending')
    expect(await app.adoption.preview(app.interaction(), 1)).toEqual({ reason: 'conflict', path: '/version' })
    expect(await app.adoption.preview(app.interaction(), 2)).toEqual({ reason: 'conflict', path: '/version' })
    expect(app.text()).toBe('# Spezifikation\n\nZiel.\n')
  })
})
