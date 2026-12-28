/**
 * Die Prüfung eines Tickets lesen (workflow-board/79): Jede Frage wartet den ersten Blick auf die Worktrees ab, eine
 * liegengebliebene Rückgabe verfällt nie auf Verdacht, und ein anderer als der Besitzer erfährt nichts aus dem Datenordner.
 */
import { expect, it } from 'vitest'
import type { DataFolder } from '@src/main/ports/data-folder'
import type { ServiceViewer } from '@src/main/ports/environment-services'
import { createReviewReadings } from '@src/main/workflow'
import { reviewQueue } from '@src/main/workflow/review-queue'
import type { ReturnSnapshot } from '@src/shared/workflow/return-history'
import { boardParts } from '@tests/fakes/agent-board'
import { memoryFiles } from '@tests/fakes/memory-files'
import { U } from '@tests/support/agent-api-example'
import { HEAD, RETURN_ID, reviewedTicket, reviewSources, WORKTREE } from '@tests/support/reviewed-ticket'

const PATH = '.scratch/beta/issues/07-geprueft.md'
const reviewed = reviewedTicket(PATH, 'Geprüft')
const PENDING = '4b1d5f0e-3c1a-4d52-9d3e-0a6f2f6f9f20'
const asked = { signal: new AbortController().signal }
const [owner, external]: ServiceViewer[] = [{ kind: 'owner' }, { kind: 'external' }]

type Code = NonNullable<ReturnSnapshot['code']>

function setup({
  closed = () => false,
  listed = () => false,
  code
}: { closed?: (path: string) => boolean; listed?: (path: string) => boolean; code?: Partial<Code> } = {}) {
  const parts = boardParts(memoryFiles(reviewed.files))
  reviewed.save(parts.reviewProfile, U)
  const documents = parts.reviewProfile.documents
  documents.changeHistory(U, PATH, (history) => {
    const [first] = history.entries
    if (code && first?.code) Object.assign(first.code, code)
    return true
  })
  const dataFolder = {
    credentials: async (path: string) => listed(path),
    credentialNames: () => listed,
    closed: async (path: string) => closed(path),
    closedInRepository: async (main: string, path: string) => closed(`${main}/${path}`)
  } as unknown as DataFolder
  const files = { ...parts.files, dataFolder: { ...dataFolder, view: (given: object) => given } } as typeof parts.files
  const readings = createReviewReadings({ ...parts, files, reviewSources })(U)
  return { parts, documents, of: (viewer: ServiceViewer) => readings.for(viewer) }
}
const row = (path: string, from: string | null = null) => ({ path, from, change: 'modified', added: 1, deleted: 0 })
const opened = (path: string, from: string | null = null) => ({
  ...row(path, from),
  staging: 'unstaged',
  patch: null,
  text: 'INHALT'
})

it('wartet den ersten Blick auf die Worktrees ab, bevor es antwortet', async () => {
  const { parts, of } = setup()
  let look = (): void => undefined
  parts.board.state.worktreesLooked = () => new Promise((done) => (look = done))
  let answered = false
  const answer = of(external!)
    .runbook(PATH)
    .then((value) => ((answered = true), value))
  await new Promise((done) => setTimeout(done, 20))
  expect(answered).toBe(false)
  look()
  expect(await answer).toMatchObject({ steps: [{ name: 'Geprüft' }] })
})

it('verwirft eine liegengebliebene Rückgabe nicht, solange die Worktrees unbekannt sind', async () => {
  const { parts, documents, of } = setup()
  documents.changeHistory(U, PATH, (history) => {
    history.pending = { ...history.entries[0]!, id: PENDING, returnedHash: 'nur im Worktree' }
    history.marker = [{ line: '- zurück', count: 1 }]
    return true
  })
  const pending = () => documents.history(U, PATH)?.pending?.id
  expect(await of(owner!).returns(PATH, asked)).toEqual({ reason: 'unavailable' })
  expect(pending()).toBe(PENDING)
  // Sind sie gelesen und steht sie nirgends, verfällt sie wie bisher.
  parts.board.state.worktreesKnown = () => true
  expect(await of(owner!).returns(PATH, asked)).toMatchObject({ entries: [{ id: RETURN_ID }] })
  expect(pending()).toBeUndefined()
})

it('lässt aus einer Rückgabe weg, was am Ort im Hauptordner, unter dem alten Namen oder als angenommen im Datenordner liegt', async () => {
  const accepted = (path: string) => ({ path, source: 'committed' as const, stamp: 'c'.repeat(64) })
  const { of } = setup({
    closed: (path) => path.startsWith(`${U}/daten/`),
    code: {
      files: [row('a.ts'), row('daten/geheim.ts')],
      open: [opened('b.ts'), opened('daten/geheim.ts'), opened('offen.ts', 'daten/geheim.ts')],
      accepted: [accepted('a.ts'), accepted('daten/geheim.ts')]
    } as unknown as Partial<Code>
  })
  const seen = await of(external!).returns(PATH, asked)
  expect(JSON.stringify(seen)).not.toContain('geheim')
  expect(seen).toMatchObject({
    entries: [{ code: { files: [{ path: 'a.ts' }], open: [{ path: 'b.ts' }], accepted: [{ path: 'a.ts' }] } }]
  })
  expect(JSON.stringify(await of(owner!).returns(PATH, asked))).toContain('daten/geheim.ts')
})

it('nennt in einer Rückgabe eine Datei mit Zugangsdaten nur mit ihrem Namen (agenten-zugriff/73)', async () => {
  const code = { open: [opened('b.ts'), opened('.env'), opened('werte.txt', '.env')] } as unknown as Partial<Code>
  const { of } = setup({ code, listed: (path) => path === '.env' })
  const seen = await of(external!).returns(PATH, asked)
  expect(seen).toMatchObject({
    entries: [
      {
        code: {
          open: [
            { path: 'b.ts', text: 'INHALT' },
            { path: '.env', text: null },
            { path: 'werte.txt', text: null }
          ]
        }
      }
    ]
  })
  expect(JSON.stringify(await of(owner!).returns(PATH, asked)).match(/INHALT/g)).toHaveLength(3)
})

it('zeigt in einer Rückgabe den Inhalt eines ersetzten Ordners nicht unter der gleichnamigen Datei (agenten-zugriff/73)', async () => {
  const code = { open: [opened('conf'), opened('conf/.env')] } as unknown as Partial<Code>
  const { of } = setup({ code, listed: (path) => path.endsWith('.env') })
  expect(JSON.stringify(await of(external!).returns(PATH, asked))).not.toContain('INHALT')
})

it('gibt den festgehaltenen Auftrag nach der Liste von jetzt heraus, auch in einer Rückgabe (agenten-zugriff/73)', async () => {
  let list: string[] = []
  const { documents, parts, of } = setup({ listed: (path) => list.some((name) => path.endsWith(name)) })
  const original = parts.reviewProfile.assignment(U, PATH)!
  const { path, text } = original.sources[0]!
  documents.changeHistory(U, PATH, (history) => {
    history.entries[0]!.original = original
    return true
  })
  const answers = async (viewer: ServiceViewer) =>
    JSON.stringify([await of(viewer).assignment(PATH), await of(viewer).returns(PATH, asked)])
  const said = JSON.stringify(text)
  expect(await answers(external!)).toContain(said)
  list = [path]
  expect(await answers(external!)).not.toContain(said)
  expect(await of(external!).assignment(PATH)).toMatchObject({ original: { sources: [{ path, text: null }] } })
  expect(await of(external!).returns(PATH, asked)).toMatchObject({
    entries: [{ original: { sources: [{ path, text: null }] } }]
  })
  expect(await answers(owner!)).toContain(said)
})

it('sagt zu einem Ticket der Liste den Grund, statt Gespeichertes daraus zu nennen (agenten-zugriff/73)', async () => {
  const { of } = setup({ listed: (path) => path === PATH || path === `${U}/${PATH}` })
  const refused = { reason: 'credential-file' }
  expect(await of(external!).assignment(PATH)).toEqual(refused)
  expect(await of(external!).runbook(PATH)).toEqual(refused)
  expect(await of(owner!).runbook(PATH)).toMatchObject({ steps: [{ name: 'Geprüft' }] })
})

it('liegt der ganze Worktree im Datenordner, nennt eine Rückgabe keinen Code', async () => {
  const { of } = setup({ closed: (path) => path.startsWith(WORKTREE) })
  const seen = await of(external!).returns(PATH, asked)
  expect(seen).toMatchObject({ entries: [{ id: RETURN_ID, code: null }] })
  expect(JSON.stringify(seen)).not.toContain(WORKTREE)
})

it('nennt auch unter den seither geänderten Dateien keine aus dem Datenordner', async () => {
  const { of } = setup({ closed: (path) => path === `${U}/b.ts` })
  const question = { ticket: PATH, id: RETURN_ID, head: HEAD }
  expect(await of(external!).changedSince(question, asked)).toEqual([])
  expect(await of(owner!).changedSince(question, asked)).toEqual(['b.ts'])
})

it('nennt in den Entscheidungen zu weiteren Dateien keine aus dem Datenordner', async () => {
  const { of } = setup({ closed: (path) => path === `${U}/Geprüft.ts` })
  expect(await of(external!).extraChoices(reviewed.scope)).toEqual([])
  expect(await of(owner!).extraChoices(reviewed.scope)).toMatchObject([{ path: 'Geprüft.ts' }])
})

it('liest Rückgaben in derselben Warteschlange, in der Prüfung und Entscheidung schreiben', async () => {
  const { parts, of } = setup()
  let free = (): void => undefined
  const busy = new Promise<void>((done) => (free = done))
  const { state } = parts.board
  const { serially } = state
  const keys: string[] = []
  state.serially = (key, run) => (keys.push(key), serially(key, run))
  // Jemand schreibt gerade an dieser Prüfung.
  const writing = reviewQueue(parts)(U, PATH, () => busy)
  let answered = false
  const answer = of(owner!)
    .returns(PATH, asked)
    .then((value) => ((answered = true), value))
  await new Promise((done) => setTimeout(done, 20))
  expect(answered).toBe(false)
  free()
  await writing
  expect(await answer).toMatchObject({ entries: [{ id: RETURN_ID }] })
  expect(new Set(keys).size).toBe(1)
})
