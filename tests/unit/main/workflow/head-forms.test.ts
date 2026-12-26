import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'
import { entryPath } from '@src/shared/brands'
import { splitHead } from '@src/shared/frontmatter'
import type { Change } from '@src/shared/workflow/apply-change'
import type { Feature } from '@src/shared/workflow/model'
import { createFeature } from '@src/main/workflow/write-feature'
import { setFeatureMark } from '@src/main/workflow/write-marks'
import { assignEpic, editFeature, linkFeatureSession, unlinkFeatureSession } from '@src/main/workflow/write-spec'
import { setFeatureSunset } from '@src/main/workflow/write-sunset'
import { updateTicket, writeTicket } from '@src/main/workflow/write-ticket'
import { adoptSelection } from '@src/main/autopilot/adopt-selection'
import { linkStarted } from '@src/main/autopilot/link-started'
import { DEFAULT_AUTOPILOT, type AutopilotConfig } from '@src/shared/autopilot/config'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { sid } from '@tests/fakes/session-id'
import {
  config,
  environment,
  put,
  readWorkflow,
  state,
  ticketAt,
  useWorkflowEnvironment,
  write
} from './workflow.testutil'

useWorkflowEnvironment()

/** Die Schreiber des Boards an Köpfen, die Minimap nicht selbst so schreibt (workflow-board/92), auf echten Dateien. */

const TICKET = '.scratch/a/issues/01-eins.md'
const BODY = '# 01: Eins\n\n- [x] a\n'
const spec = (id: string): string => `.scratch/${id}/spec.md`
const text = (path: string): Promise<string> => readFile(join(environment, path), 'utf8')
const withHead = (head: string, body = BODY): string => `---\n${head}\n---\n${body}`
const headOf = async (path: string): Promise<Record<string, unknown>> => {
  const source = await text(path)
  return (parse(`${splitHead(source)?.yaml ?? ''}\n`) ?? {}) as Record<string, unknown>
}
const change = async (what: Change, path = TICKET): Promise<string> => {
  const result = await updateTicket(write(), entryPath(path), (await ticketAt(path)).hash, what)
  return result.kind === 'failed' ? `${result.kind}: ${result.reason}, ${result.entry}` : result.kind
}
const featureAt = async (id: string): Promise<Feature> =>
  (await readWorkflow(environmentFiles, environment, '.scratch')).features.find((one) => one.id === id)!

const lists: [string, string][] = [
  ['[ … ] über mehrere Zeilen', '[\n  "eins",\n  "zwei"\n]'],
  ['[ … ] mit Kommentaren', '[ # K\n  eins, # L\n  "zwei"\n]'],
  ['- … mit Kommentarzeile', '\n  - eins\n  # K\n  - zwei'],
  ['- … mit Leerzeile', '\n  - eins\n\n  - zwei'],
  ['- … mit Kommentar am Eintrag', '\n  - eins # K\n  - zwei # L'],
  ['[ … ] mit gemischten Anführungszeichen', '[\'eins\', "zwei"]']
]

describe('Listen: Der neue Wert geht vom ganzen alten aus', () => {
  it.each(lists)('Session am Ticket verknüpfen und lösen: %s', async (_name, list) => {
    await put(TICKET, withHead(`status: ready-for-agent\nsessions: ${list}\neigen: 1`))
    expect(await change({ kind: 'linkSession', sessionId: sid('drei') })).toBe('saved')
    expect(await headOf(TICKET)).toEqual({ status: 'ready-for-agent', sessions: ['eins', 'zwei', 'drei'], eigen: 1 })
    await put(TICKET, withHead(`status: ready-for-agent\nsessions: ${list}\neigen: 1`))
    expect(await change({ kind: 'unlinkSession', sessionIds: [sid('eins')] })).toBe('saved')
    expect(await headOf(TICKET)).toEqual({ status: 'ready-for-agent', sessions: ['zwei'], eigen: 1 })
  })

  it.each(lists)('Referenz hinzufügen und entfernen: %s', async (_name, list) => {
    await put(TICKET, withHead(`references: ${list}\nstatus: ready-for-agent`))
    expect(await change({ kind: 'addReference', path: 'drei' })).toBe('saved')
    expect((await headOf(TICKET))['references']).toEqual(['eins', 'zwei', 'drei'])
    await put(TICKET, withHead(`references: ${list}\nstatus: ready-for-agent`))
    expect(await change({ kind: 'removeReference', path: 'eins' })).toBe('saved')
    expect((await headOf(TICKET))['references']).toEqual(['zwei'])
  })

  it.each(lists)('Session am Feature verknüpfen und lösen: %s', async (_name, list) => {
    const head = `title: A\nsessions: ${list}\neigen: 1`
    await put(spec('a'), withHead(head, '# A\n'))
    expect(await linkFeatureSession(write(), { feature: 'a', sessionId: sid('drei') })).toEqual({ kind: 'saved' })
    expect(await headOf(spec('a'))).toEqual({ title: 'A', sessions: ['eins', 'zwei', 'drei'], eigen: 1 })
    await put(spec('a'), withHead(head, '# A\n'))
    const gone = { feature: 'a', sessionIds: [sid('eins')] }
    expect(await unlinkFeatureSession(write(), gone)).toEqual({ kind: 'saved' })
    expect(await headOf(spec('a'))).toEqual({ title: 'A', sessions: ['zwei'], eigen: 1 })
  })

  it('ein Komma in einem Eintrag trennt ihn nicht', async () => {
    await put(TICKET, withHead('references: [a.md, "b, c.md"]\nstatus: ready-for-agent'))
    expect(await change({ kind: 'addReference', path: 'd.md' })).toBe('saved')
    expect((await headOf(TICKET))['references']).toEqual(['a.md', 'b, c.md', 'd.md'])
  })

  it('in einem Kopf in Klammern, und die letzte Session nimmt das Feld mit', async () => {
    await put(TICKET, withHead('{ status: ready-for-agent, sessions: [eins] }'))
    expect(await change({ kind: 'linkSession', sessionId: sid('zwei') })).toBe('saved')
    expect((await ticketAt(TICKET)).sessions).toEqual(['eins', 'zwei'])
    expect(await change({ kind: 'unlinkSession', sessionIds: [sid('eins'), sid('zwei')] })).toBe('saved')
    expect(await text(TICKET)).toBe(withHead('{ status: ready-for-agent }'))
  })

  it.each([
    ['ein Eintrag ist ein Abschnitt', 'sessions:\n  - eins: x\n  - zwei'],
    ['ein Eintrag ist keine Zeichenkette', 'sessions: [\n  eins,\n  7\n]'],
    ['ein Abschnitt statt einer Liste', 'sessions:\n  eins: x']
  ])('lehnt ab, wenn sich die Liste nicht ganz lesen lässt: %s', async (_name, head) => {
    const before = withHead(`status: ready-for-agent\n${head}`)
    await put(TICKET, before)
    await put(spec('a'), before)
    expect(await change({ kind: 'linkSession', sessionId: sid('neu'), stage: 'build' })).toBe(`failed: head, ${TICKET}`)
    expect(await linkFeatureSession(write(), { feature: 'a', sessionId: sid('neu') })).toEqual({
      kind: 'failed',
      reason: 'head',
      entry: spec('a')
    })
    expect(await text(TICKET)).toBe(before)
    expect(await text(spec('a'))).toBe(before)
  })
})

/** Der Kopf eines Tickets mit diesen Feldern, in den Formen, die das Board früher nicht las. */
const forms: [string, (fields: Record<string, string>) => string][] = [
  [
    'Blocktext',
    (fields) =>
      Object.entries(fields)
        .map(([key, value]) => `${key}: >-\n  ${value}`)
        .join('\n')
  ],
  [
    'Blocktext mit |',
    (fields) =>
      Object.entries(fields)
        .map(([key, value]) => `${key}: |\n  ${value}\n`)
        .join('\n')
  ],
  [
    'Klammern',
    (fields) =>
      `{ ${Object.entries(fields)
        .map(([key, value]) => `${key}: ${value}`)
        .join(', ')} }`
  ],
  [
    'Klammern, eingerückt',
    (fields) =>
      `{\n${Object.entries(fields)
        .map(([key, value]) => `  ${key}: ${value}`)
        .join(',\n')}\n}`
  ],
  [
    'eingerückt',
    (fields) =>
      Object.entries(fields)
        .map(([key, value]) => `  ${key}: ${value}`)
        .join('\n')
  ],
  [
    'Namen in Anführungszeichen',
    (fields) =>
      Object.entries(fields)
        .map(([key, value]) => `"${key}": ${value}`)
        .join('\n')
  ],
  [
    'Kommentar dahinter',
    (fields) =>
      Object.entries(fields)
        .map(([key, value]) => `${key}: ${value} # K`)
        .join('\n')
  ]
]

describe.each(forms)('Der gemerkte Status, Kopf als %s', (_name, form) => {
  const noStatusInBody = async (): Promise<void> => expect(await text(TICKET)).not.toMatch(/Status:\*\*/)

  it('schließen und wieder öffnen, archivieren und zurückholen', async () => {
    for (const [away, back, key] of [
      ['resolve', 'reopen', 'resolved_from'],
      ['archive', 'restore', 'archived_from']
    ] as const) {
      await put(TICKET, withHead(form({ status: 'ready-for-agent', eigen: 'bleibt' })))
      expect((await ticketAt(TICKET)).status).toBe('ready-for-agent')
      expect(await change({ kind: away })).toBe('saved')
      expect(await headOf(TICKET)).toMatchObject({ [key]: 'ready-for-agent' })
      expect(await change({ kind: back })).toBe('saved')
      const head = await headOf(TICKET)
      expect(Object.keys(head)).toEqual(['status', 'eigen'])
      expect(head['status']).toBe('ready-for-agent')
      expect((await ticketAt(TICKET)).status).toBe('ready-for-agent')
      await noStatusInBody()
    }
  })

  it.each([
    ['reopen', 'resolved', 'resolved_from'],
    ['restore', 'archived', 'archived_from']
  ] as const)('%s, wenn der gemerkte Status schon so dasteht', async (back, status, key) => {
    await put(TICKET, withHead(form({ status, [key]: 'ready-for-human' })))
    expect(await change({ kind: back })).toBe('saved')
    expect(await headOf(TICKET)).toEqual({ status: 'ready-for-human' })
    await noStatusInBody()
  })

  it('einstellen und wiederbeleben mit Zurücksetzen der Tickets', async () => {
    await put(TICKET, withHead(form({ status: 'ready-for-agent' })))
    await put(spec('a'), withHead(form({ status: 'active', title: 'A', autopilot: 'true' }), '# A\n'))
    expect(await setFeatureSunset(write(), { feature: 'a', reason: 'Zu teuer' })).toEqual({ kind: 'saved', tickets: 1 })
    expect(await headOf(TICKET)).toEqual({ status: 'wontfix', sunset_from: 'ready-for-agent' })
    const head = await headOf(spec('a'))
    expect(head).toMatchObject({ status: 'sunset', sunset_reason: 'Zu teuer' })
    expect(Object.keys(head)).toEqual(['status', 'title', 'sunset_reason'])
    expect(await setFeatureSunset(write(), { feature: 'a', restoreTickets: true })).toEqual({
      kind: 'saved',
      tickets: 1
    })
    expect(await headOf(TICKET)).toEqual({ status: 'ready-for-agent' })
    expect((await featureAt('a')).sunset).toBe(false)
  })

  it('Status ändern und annehmen im Review', async () => {
    await put(TICKET, withHead(form({ status: 'ready-for-agent', stage: 'verify' })))
    expect(await change({ kind: 'review', action: { kind: 'accept' }, date: '2026-12-26', notes: [] })).toBe('saved')
    expect(await headOf(TICKET)).toMatchObject({ status: 'resolved', resolved_from: 'ready-for-agent' })
    await put(TICKET, withHead(form({ status: 'ready-for-agent', stage: 'build' })))
    expect(await change({ kind: 'status', status: 'ready-for-human' })).toBe('saved')
    expect(await headOf(TICKET)).toEqual({ status: 'ready-for-human' })
    await noStatusInBody()
  })
})

describe('Kopf und Text nennen nie zwei verschiedene Status', () => {
  it('ein Kopf in Klammern, unter dem Minimap früher eine Statuszeile ergänzt hat', async () => {
    await put(TICKET, withHead('{ status: ready-for-agent }', '# 01: Eins\n\n**Status:** resolved\n'))
    expect(await change({ kind: 'archive' })).toBe('saved')
    expect(await text(TICKET)).toBe(
      withHead('{ status: archived, archived_from: ready-for-agent }', '# 01: Eins\n\n**Status:** archived\n')
    )
  })

  it('lehnt einen Status ab, der kein Text ist', async () => {
    const before = withHead('status:\n  a: b')
    await put(TICKET, before)
    expect(await change({ kind: 'archive' })).toBe(`failed: head, ${TICKET}`)
    expect(await text(TICKET)).toBe(before)
  })
})

/** Ein Kopf, der sich nicht sicher ändern lässt: ein Verweis auf eine andere Stelle. */
const refused = 'title: &t Titel\nzweiter: *t\nepic: farm\nstatus: ready-for-agent'
const problem = (path: string) => ({ kind: 'failed', reason: 'head', entry: path }) as const

describe('Jede Handlung am Feature', () => {
  it.each([
    ['Blocktext', 'title: A\ndescription: |\n  Zeile 1\n  Zeile 2\nepic: >-\n  farm\neigen: bleibt'],
    ['Klammern', '{ title: A, description: "Zeile 1\\nZeile 2", epic: farm, eigen: bleibt }'],
    ['Klammern, nicht eingerückt', '{\ntitle: A,\ndescription: "Zeile 1\\nZeile 2",\nepic: farm,\neigen: bleibt\n}']
  ])('zeigt die ganzen Werte und ändert nur das Gemeinte: %s', async (_name, head) => {
    const before = withHead(head, '# A\n')
    await put(spec('a'), before)
    const feature = await featureAt('a')
    expect(feature).toMatchObject({ title: 'A', description: 'Zeile 1\nZeile 2', epic: 'farm' })
    // Unverändert gespeichert, bleibt die Datei bytegleich.
    const same = { feature: 'a', hash: feature.specHash, title: feature.title, description: feature.description }
    expect(await editFeature(write(), same)).toEqual({ kind: 'saved' })
    expect(await text(spec('a'))).toBe(before)

    expect(await editFeature(write(), { ...same, title: 'B', description: 'Neu', fastlane: true })).toEqual({
      kind: 'saved'
    })
    expect(await headOf(spec('a'))).toEqual({
      title: 'B',
      description: 'Neu',
      epic: 'farm',
      eigen: 'bleibt',
      fastlane: true
    })
    await put(spec('a'), before)
    expect(await editFeature(write(), { ...same, description: '' })).toEqual({ kind: 'saved' })
    expect(await headOf(spec('a'))).toEqual({ title: 'A', epic: 'farm', eigen: 'bleibt' })
  })

  it('Epic zuordnen und löschen: eines wird abgelehnt und genannt, die anderen geschrieben', async () => {
    await put(spec('a'), withHead('{ title: A, epic: farm }', '# A\n'))
    await put(spec('b'), withHead(refused, '# B\n'))
    await put(spec('c'), withHead('title: C\nepic: >-\n  farm', '# C\n'))
    for (const epic of ['welt', '']) {
      const features = await Promise.all(
        ['a', 'b', 'c'].map(async (id) => ({ feature: id, hash: (await featureAt(id)).specHash }))
      )
      expect(await assignEpic(write(), { epic, features })).toEqual([
        { feature: 'a', result: { kind: 'saved' } },
        { feature: 'b', result: problem(spec('b')) },
        { feature: 'c', result: { kind: 'saved' } }
      ])
      expect(await headOf(spec('a'))).toEqual({ title: 'A', ...(epic && { epic }) })
      expect(await headOf(spec('c'))).toEqual({ title: 'C', ...(epic && { epic }) })
      expect(await text(spec('b'))).toBe(withHead(refused, '# B\n'))
    }
  })

  it('Autopilot und Fastlane für ein Epic: Der Kopf in Klammern gehört dazu, das abgelehnte wird genannt', async () => {
    await put(spec('a'), withHead('{ title: A, epic: farm }', '# A\n'))
    await put(spec('b'), withHead(refused, '# B\n'))
    for (const mark of ['autopilot', 'fastlane'] as const) {
      expect(await setFeatureMark(write(), mark, true, { epic: 'farm' })).toEqual([
        { feature: 'a', result: { kind: 'saved' } },
        { feature: 'b', result: problem(spec('b')) }
      ])
      expect((await featureAt('a'))[mark]).toBe(true)
    }
    expect(await text(spec('a'))).toBe(withHead('{ title: A, epic: farm, autopilot: true, fastlane: true }', '# A\n'))
    expect(await text(spec('b'))).toBe(withHead(refused, '# B\n'))
  })

  it('„Fehlendes ergänzen“ setzt das Epic oder meldet die spec.md', async () => {
    const input = { slug: 'a', title: 'A', description: '', complete: true, epic: 'farm', startSession: false }
    await put(spec('a'), withHead('{ title: A }', '# A\n'))
    expect(await createFeature(write(), input)).toMatchObject({ kind: 'created' })
    expect(await text(spec('a'))).toBe(withHead('{ title: A, epic: "farm" }', '# A\n'))
    await put(spec('a'), withHead(refused, '# A\n'))
    expect(await createFeature(write(), input)).toMatchObject(problem(spec('a')))
    expect(await text(spec('a'))).toBe(withHead(refused, '# A\n'))
  })
})

describe('Mehrere Dateien: Eine Ablehnung ist kein voller Erfolg', () => {
  const second = '.scratch/a/issues/02-zwei.md'
  const third = '.scratch/a/issues/03-drei.md'
  const open = withHead('status: ready-for-agent')

  it('Einstellen hält beim abgelehnten Ticket an, nennt es und lässt das Feature aktiv; danach geht es weiter', async () => {
    await put(spec('a'), withHead('title: A', '# A\n'))
    await put(TICKET, open)
    await put(second, withHead(refused))
    await put(third, open)
    const input = { feature: 'a', reason: '' }
    expect(await setFeatureSunset(write(), input)).toEqual({ ...problem(second), tickets: 1 })
    expect((await featureAt('a')).sunset).toBe(false)
    expect(await text(second)).toBe(withHead(refused))
    expect((await ticketAt(third)).status).toBe('ready-for-agent')
    await put(second, open)
    expect(await setFeatureSunset(write(), input)).toEqual({ kind: 'saved', tickets: 2 })
    expect((await featureAt('a')).sunset).toBe(true)
  })

  it('Wiederbeleben hält beim abgelehnten Ticket an und nennt es; das Feature ist schon aktiv', async () => {
    const closed = 'status: wontfix\nsunset_from: ready-for-agent'
    const stuck = withHead(`${closed}\na: &x 1\nb: *x`)
    await put(spec('a'), withHead('title: A\nstatus: sunset', '# A\n'))
    await put(TICKET, withHead(closed))
    await put(second, stuck)
    await put(third, withHead(closed))
    expect(await setFeatureSunset(write(), { feature: 'a', restoreTickets: true })).toEqual({
      ...problem(second),
      tickets: 1
    })
    expect((await featureAt('a')).sunset).toBe(false)
    expect(await text(second)).toBe(stuck)
    expect((await ticketAt(third)).status).toBe('wontfix')
  })

  it('Einstellen meldet auch die spec.md, die sich nicht ändern lässt', async () => {
    await put(spec('a'), withHead(refused, '# A\n'))
    expect(await setFeatureSunset(write(), { feature: 'a', reason: 'x' })).toEqual({
      ...problem(spec('a')),
      tickets: 0
    })
    expect(await text(spec('a'))).toBe(withHead(refused, '# A\n'))
  })

  it('Die Übernahme der Autopilot-Auswahl behält die lokale Auswahl und nennt das Feature', async () => {
    await put(spec('a'), withHead('{ title: A }', '# A\n'))
    await put(spec('b'), withHead(refused, '# B\n'))
    const scope = { kind: 'picked' as const, features: ['a', 'b'], epics: [] }
    let local: AutopilotConfig = { ...DEFAULT_AUTOPILOT, scope }
    const adopt = () =>
      adoptSelection({
        config: () => local,
        features: async () => (await readWorkflow(environmentFiles, environment, '.scratch')).features,
        mark: (features) => setFeatureMark(write(), 'autopilot', true, { features }),
        save: (next) => {
          local = next
        }
      })
    expect(await adopt()).toEqual({ reason: 'write-failed', features: ['b'] })
    expect(local.scope).toEqual(scope)
    expect((await featureAt('a')).autopilot).toBe(true)
    await put(spec('b'), withHead('title: B', '# B\n'))
    expect(await adopt()).toEqual({ adopted: ['a', 'b'] })
  })
})

describe('Alles oder nichts in einer Datei', () => {
  it('der Start durch den Autopiloten trägt Spalte und Session ein oder sagt, dass es nicht ging', async () => {
    const deps = { files: environmentFiles, board: state, language: () => 'de' as const }
    const plan = { config, entry: entryPath(TICKET), stage: 'build' }
    const start = () => linkStarted(deps, environment, plan, sid('neu'), environment)
    await put(TICKET, withHead('{ status: ready-for-agent }'))
    expect(await start()).toEqual({ sessionId: 'neu', worktree: environment })
    expect(await headOf(TICKET)).toEqual({ status: 'ready-for-agent', sessions: ['neu'], stage: 'build' })
    // `stage` ließe sich setzen, `sessions` nicht: Dann bleibt beides, wie es war.
    const before = withHead('status: ready-for-agent\nsessions:\n  eins: x\nstage: >-\n  ready')
    await put(TICKET, before)
    expect(await start()).toMatchObject({ reason: 'link-failed', launched: true })
    expect(await text(TICKET)).toBe(before)
  })

  it('Zurückgeben im Review, Verschieben und writeTicket ohne Stand', async () => {
    const task: Change = {
      kind: 'review',
      action: { kind: 'return', task: 'Bitte ändern', selected: [] },
      date: '2026-12-26',
      notes: []
    }
    await put(TICKET, withHead('status: ready-for-agent\nstage: >-\n  verify'))
    expect(await change(task)).toBe('saved')
    expect((await headOf(TICKET))['stage']).toBe((await ticketAt(TICKET)).stage)
    expect(await change({ kind: 'stage', stage: 'verify' })).toBe('saved')
    expect((await headOf(TICKET))['stage']).toBe('verify')

    const before = withHead('status: ready-for-agent\nstage: verify\na: &x 1\nb: *x')
    await put(TICKET, before)
    expect(await change(task)).toBe(`failed: head, ${TICKET}`)
    const written = await writeTicket(write(), entryPath(TICKET), undefined, { kind: 'stage', stage: 'build' })
    expect(written).toEqual(problem(TICKET))
    expect(await text(TICKET)).toBe(before)
  })
})
