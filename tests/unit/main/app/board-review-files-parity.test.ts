/**
 * Was zur Prüfung eines Tickets im Projekt landet, über Fenster und CLI (workflow-board/82): Belege, Prüfablauf, Auftrag,
 * ein Bug und die Rücknahme einer schnellen Abnahme. Beide hinterlassen dasselbe, und nach einem Abbruch bleibt nichts
 * Halbes.
 */
import type * as v from 'valibot'
import { describe, expect, it, vi } from 'vitest'
import type { EnvironmentFiles } from '@src/main/ports/environment-files'
import type { ServiceCaller } from '@src/main/ports/environment-services'
import { entryPath } from '@src/shared/brands'
import { workflow } from '@src/shared/contract/workflow'
import type { PointEvidence } from '@src/shared/workflow/point-evidence'
import type { RunbookStep } from '@src/shared/workflow/runbook'
import { takeBackClock } from '@tests/fakes/quick-acceptance'
import { sid } from '@tests/fakes/session-id'
import { boardWriters } from '@tests/support/board-writers'
import {
  DONE,
  evidenceOf,
  FRESH,
  NEW_ID,
  POINT,
  REVIEWED_FILES,
  REVIEWED_PATH,
  reviewedWorld,
  worldPair,
  type ReviewedWorld
} from '@tests/support/reviewed-world'

type Bug = v.InferInput<typeof workflow.reportBug.input>

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13])
/** Belege ohne ihre zufälligen Kennungen. */
const named = (entries: PointEvidence[]) =>
  entries.map(({ files, ...rest }) => ({
    ...rest,
    files: files.map(({ id, src, ...file }) => [src.replace(id, ''), file])
  }))

describe('Belege', () => {
  const change = (kind: v.InferInput<typeof workflow.changePointEvidence.input>['change']) => ({
    ...{ path: REVIEWED_PATH, ...POINT, change: kind }
  })

  it('Text und Dateien kommen über Fenster und CLI gleich an', async () => {
    const [byWindow, byCli] = await worldPair()
    const shown = await byWindow.ask(workflow.changePointEvidence, change({ kind: 'text', text: 'Anders' }))
    expect(shown).toEqual({ entries: await evidenceOf(byWindow) })
    expect(await byCli.cli('board.write-point-text', { ticket: REVIEWED_PATH, ...POINT, text: 'Anders' })).toEqual({})
    await byWindow.ask(workflow.changePointEvidence, change({ kind: 'add', name: 'neu.png', data: PNG }))
    const data = Buffer.from(PNG).toString('base64')
    const added = (await byCli.cli('board.add-point-asset', {
      ticket: REVIEWED_PATH,
      ...POINT,
      name: 'neu.png',
      data
    })) as {
      id: string
      src: string
    }
    const own = (await evidenceOf(byCli))[0]!.files.find(({ id }) => id === added.id)
    expect(own).toMatchObject({ name: 'neu.png', src: added.src, mime: 'image/png' })
    expect(Buffer.from(byCli.contents()[`.scratch/beta/issues/${added.src}`]!, 'base64')).toEqual(Buffer.from(PNG))
    expect(named(await evidenceOf(byCli))).toEqual(named(await evidenceOf(byWindow)))

    const last = (await evidenceOf(byWindow))[0]!.files.at(-1)!
    await byWindow.ask(workflow.changePointEvidence, change({ kind: 'remove', id: last.id }))
    expect(await byCli.cli('board.remove-point-asset', { ticket: REVIEWED_PATH, ...POINT, id: added.id })).toEqual({})
    expect(named(await evidenceOf(byCli))).toEqual(named(await evidenceOf(byWindow)))
    // Nur der Eintrag geht; die Datei bleibt beim Ticket.
    expect(byCli.contents()).toHaveProperty([`.scratch/beta/issues/${added.src}`])
  })

  it('scheitert das Speichern, bleibt weder Datei noch Ordner liegen', async () => {
    for (const ticket of [REVIEWED_PATH, FRESH]) {
      const world = await reviewedWorld()
      if (ticket === REVIEWED_PATH) await world.cli('board.write-point-text', { ticket, ...POINT, text: 'Da' })
      const before = world.contents()
      const { reviewProfile } = world.parts
      const real = reviewProfile.evidence
      reviewProfile.evidence = (root, path, run) => (run ? { reason: 'failed' } : real(root, path))
      const input = { ticket, ...POINT, name: 'a.log', data: 'T0s=' }
      expect(await world.cli('board.add-point-asset', input)).toEqual({ reason: 'write-failed' })
      reviewProfile.evidence = () => {
        throw new Error('weg')
      }
      expect(await world.cli('board.add-point-asset', input)).toHaveProperty('reason')
      expect(world.contents()).toEqual(before)
    }
  })

  it('zwei Bilder zugleich über der Grenze: Eins passt noch, das andere hinterlässt keine Datei', async () => {
    const world = await reviewedWorld()
    const data = Buffer.from(PNG).toString('base64')
    const add = () => world.cli('board.add-point-asset', { ticket: REVIEWED_PATH, ...POINT, name: 'b.png', data })
    for (let n = 0; n < 3; n++) expect(await add()).toHaveProperty('id')
    const answers = await Promise.all([add(), add()])
    expect(answers).toContainEqual({ reason: 'too-many-images' })
    expect(answers.filter((one) => 'id' in (one as object))).toHaveLength(1)
    const files = (await evidenceOf(world))[0]!.files.filter(({ mime }) => mime)
    expect(files).toHaveLength(5)
    const stored = Object.keys(world.contents()).filter((path) => path.endsWith('.png'))
    expect(stored).toHaveLength(5)
    expect(await world.ask(workflow.changePointEvidence, change({ kind: 'add', name: 'c.png', data: PNG }))).toEqual({
      reason: 'count'
    })
  })

  it('nennt für alles, was kein Ticket oder kein Bild ist, `invalid`', async () => {
    const world = await reviewedWorld()
    const before = world.contents()
    for (const ticket of ['README.md', '../x/issues/01-a.md', '.scratch/beta/issues/99-fehlt.md'])
      expect(await world.cli('board.write-point-text', { ticket, ...POINT, text: 'a' })).toEqual({ reason: 'invalid' })
    const fake = { ticket: REVIEWED_PATH, ...POINT, name: 'a.png', data: 'T0s=' }
    expect(await world.cli('board.add-point-asset', fake)).toEqual({ reason: 'invalid' })
    expect(world.contents()).toEqual(before)
  })
})

describe('Prüfablauf', () => {
  const step: RunbookStep = {
    ...{ id: NEW_ID, type: 'manual', name: 'Neu', reference: '', environment: '', command: '', details: '' },
    status: 'open'
  }
  const read = (world: ReviewedWorld, ticket: string) =>
    world.window('board.runbook', { ticket }) as Promise<{ steps: RunbookStep[]; version: string }>

  it.each([REVIEWED_PATH, FRESH])('%s: Fenster und CLI schreiben dieselbe Datei', async (ticket) => {
    const [byWindow, byCli] = await worldPair()
    const { version } = await read(byWindow, ticket)
    const shown = await byWindow.ask(workflow.saveRunbook, { path: ticket, version, steps: [step] })
    const told = await byCli.cli('board.save-runbook', { ticket, version, steps: [step] })
    const after = await read(byCli, ticket)
    expect(told).toEqual({ version: after.version })
    expect(shown).toEqual(after)
    expect(after.steps).toEqual([step])
    expect(byCli.contents()).toEqual(byWindow.contents())
  })

  it('zwei Schreiber desselben Stands zugleich: Einer gewinnt, der andere erfährt es', async () => {
    const world = await reviewedWorld()
    const { version } = await read(world, REVIEWED_PATH)
    const [shown, told] = await Promise.all([
      world.ask(workflow.saveRunbook, { path: REVIEWED_PATH, version, steps: [{ ...step, name: 'Fenster' }] }),
      world.cli('board.save-runbook', { ticket: REVIEWED_PATH, version, steps: [{ ...step, name: 'CLI' }] })
    ])
    const late = [
      'reason' in shown && shown.reason === 'changed',
      (told as { reason?: string }).reason === 'revision-changed'
    ]
    expect(late.filter(Boolean)).toHaveLength(1)
    expect((await read(world, REVIEWED_PATH)).steps).toMatchObject([{ name: late[0] ? 'CLI' : 'Fenster' }])
  })

  it('scheitert das Schreiben, bleibt auch der neue Ordner nicht stehen', async () => {
    const kinds: unknown[] = []
    const folder = entryPath('.scratch/beta/issues/runbooks')
    let broken = false
    const wrap = (files: EnvironmentFiles): EnvironmentFiles => ({
      ...files,
      update: (async (...given: Parameters<EnvironmentFiles['update']>) =>
        broken ? { reason: 'no-space' } : files.update(...given)) as EnvironmentFiles['update'],
      async removeEmptyFolder(environment, entry) {
        kinds.push(entry)
        return files.removeEmptyFolder(environment, entry)
      }
    })
    const { [`.scratch/beta/issues/runbooks/07.json`]: _book, ...without } = REVIEWED_FILES
    const world = await boardWriters(without, { wrap })
    const { version } = await read(world, FRESH)
    broken = true
    const input = { ticket: FRESH, version, steps: [step] }
    expect(await world.cli('board.save-runbook', input)).toEqual({ reason: 'write-failed' })
    expect(kinds).toEqual([folder])
    expect(await world.ask(workflow.saveRunbook, { path: FRESH, version, steps: [step] })).toEqual({
      reason: 'unavailable'
    })
    broken = false
    expect(await world.cli('board.save-runbook', input)).toHaveProperty('version')
  })
})

describe('Auftrag zum Beginn', () => {
  it('hält ihn über Fenster und CLI gleich fest, nur im gelesenen Stand und nur einmal', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: 1_000 })
    try {
      const [byWindow, byCli] = await worldPair()
      const revision = byCli.revision(FRESH)
      expect(await byCli.cli('board.begin-assignment', { ticket: FRESH, revision: 'alt' })).toEqual({
        reason: 'revision-changed'
      })
      expect(await byWindow.ask(workflow.beginAssignment, { path: FRESH, hash: 'alt' })).toBe(false)
      const missing = { ticket: '.scratch/beta/issues/99-fehlt.md', revision }
      expect(await byCli.cli('board.begin-assignment', missing)).toEqual({ reason: 'not-found' })
      expect(await byWindow.ask(workflow.beginAssignment, { path: FRESH, hash: revision })).toBe(true)
      expect(await byCli.cli('board.begin-assignment', { ticket: FRESH, revision })).toEqual({ recorded: true })
      const [shown, told] = [byWindow, byCli].map((world) => world.window('board.assignment', { ticket: FRESH }))
      expect(await told).toMatchObject({ original: { title: 'Neu', hash: revision } })
      expect(await told).toEqual(await shown)
    } finally {
      vi.useRealTimers()
    }
  })

  it('lässt er sich nicht speichern, sagen es beide', async () => {
    const world = await reviewedWorld()
    world.parts.reviewProfile.capture = () => false
    const revision = world.revision(FRESH)
    expect(await world.cli('board.begin-assignment', { ticket: FRESH, revision })).toEqual({ reason: 'write-failed' })
    expect(await world.ask(workflow.beginAssignment, { path: FRESH, hash: revision })).toBe(false)
  })
})

describe('Bug aus der Prüfung', () => {
  const bug = (hash: string): Bug => ({
    ...{ path: REVIEWED_PATH, hash, requestId: NEW_ID, pointId: 'criterion:0', revision: 'r1', pointTitle: 'Eins' },
    ...{ anchorKey: 'Eins', title: 'Leer', actual: 'Nichts', expected: 'Etwas', steps: '' }
  })
  const asInput = ({ path, hash, ...rest }: Bug) => ({ ...rest, ticket: path, ticketRevision: hash })

  it('Fenster und CLI legen dasselbe Ticket an, mit derselben Kennung nur eins', async () => {
    const [byWindow, byCli] = await worldPair()
    const request = bug(byCli.revision(REVIEWED_PATH))
    const shown = await byWindow.ask(workflow.reportBug, request)
    const told = await byCli.cli('board.report-bug', asInput(request))
    expect(shown).toEqual({ path: '.scratch/beta/issues/09-leer.md' })
    expect(told).toEqual({ ticket: '.scratch/beta/issues/09-leer.md' })
    expect(byCli.contents()).toEqual(byWindow.contents())
    expect(await byCli.cli('board.report-bug', asInput(request))).toEqual(told)
    const board = (await byCli.cli('board.show', {})) as { tickets: object[] }
    expect(board.tickets).toHaveLength(4)
  })

  it('jede Ablehnung hat ihren Grund und im Fenster ihr altes Wort, und nichts entsteht', async () => {
    const world = await reviewedWorld()
    const before = world.contents()
    const both = async (request: Bug) => [
      await world.cli('board.report-bug', asInput(request)),
      await world.ask(workflow.reportBug, request)
    ]
    const request = bug(world.revision(REVIEWED_PATH))
    expect(await both({ ...request, hash: 'alt' })).toEqual([{ reason: 'revision-changed' }, { reason: 'changed' }])
    expect(await both({ ...request, path: 'README.md' })).toEqual([{ reason: 'invalid' }, { reason: 'invalid' }])
    const { files } = world.parts
    const { createExclusive, readBytes } = files
    files.createExclusive = async () => ({ reason: 'no-space' })
    expect(await both(request)).toEqual([{ reason: 'write-failed' }, { reason: 'failed' }])
    files.createExclusive = createExclusive
    files.readBytes = async () => ({ reason: 'missing' })
    expect(await both(request)).toEqual([{ reason: 'evidence-unreadable' }, { reason: 'asset' }])
    files.readBytes = readBytes
    expect(world.contents()).toEqual(before)
  })
})

describe('Rücknahme einer schnellen Abnahme', () => {
  async function accepted(world: ReviewedWorld) {
    const before = world.text(DONE)
    const target = { caller: { kind: 'owner' } as const, environment: world.environment }
    const reply = await world.services.use('quickAcceptance', target, (quick) =>
      quick.accept(entryPath(DONE), world.revision(DONE), async () => true)
    )
    if ('reason' in reply) throw new Error(reply.reason)
    expect(world.text(DONE)).toContain('**Status:** resolved')
    return { before, token: reply.token }
  }

  it('im Fenster abgenommen, innerhalb der Frist über die CLI zurückgenommen; danach und ein zweites Mal `expired`', async () => {
    const clock = takeBackClock()
    const world = await reviewedWorld({ clock })
    const { before, token } = await accepted(world)
    clock.advance(14_999)
    expect(await world.cli('board.undo-quick-acceptance', { token })).toEqual({
      ...{ ticket: DONE, status: 'ready-for-agent', revision: world.revision(DONE) }
    })
    expect(world.text(DONE)).toBe(before)
    expect(await world.cli('board.undo-quick-acceptance', { token })).toEqual({ reason: 'expired' })

    const late = await accepted(world)
    clock.advance(15_000)
    for (const one of [late.token, NEW_ID])
      expect(await world.cli('board.undo-quick-acceptance', { token: one })).toEqual({ reason: 'expired' })
    expect(await world.ask(workflow.undoQuick, late.token)).toEqual({ reason: 'expired' })
    expect(world.text(DONE)).toContain('**Status:** resolved')
  })

  it('das Fenster bekommt das ganze Ticket, wie die Karte es zeigt; wer dem Board folgt, liest neu', async () => {
    const world = await reviewedWorld()
    const refresh = vi.spyOn(world.parts.board.watch, 'refresh')
    const { token } = await accepted(world)
    expect(await world.ask(workflow.undoQuick, token)).toMatchObject({
      ticket: { path: DONE, status: 'ready-for-agent', title: 'Fertig' }
    })
    expect(refresh).toHaveBeenCalledExactlyOnceWith(world.environment, DONE)
  })

  /** Am Ticket: eine bloß von Hand verknüpfte Session in der Datei und eine, die nur der Rechner kennt und die arbeitet. */
  async function linkedWorld() {
    const world = await reviewedWorld()
    const { files, boardSessions, board } = world.parts
    const path = entryPath(DONE)
    await files.update(world.environment, path, (text) => text.replace('stage:', 'sessions: ["s1"]\nstage:'))
    const row = { kind: 'ticket', id: 'gamma/01', title: 'Fertig' } as const
    boardSessions.link(world.environment, [
      { ...row, session: sid('s1'), linked: true, file: path },
      { ...row, session: sid('s2') }
    ])
    const onBoard = async () =>
      (await board.read(world.environment, '.scratch')).tickets.find((ticket) => ticket.path === path)
    return { world, onBoard }
  }
  const LINKS = { sessions: ['s1', 's2'], onlyLinked: ['s1'] }

  it.each<ServiceCaller>([
    ...[{ kind: 'owner' } as const, { kind: 'device' } as const],
    ...[{ kind: 'external' } as const, { kind: 'minimap-agent' } as const]
  ])('$kind: die Antwort nennt dieselben Sessions wie danach das Board (workflow-board/103)', async (caller) => {
    const { world, onBoard } = await linkedWorld()
    const { token } = await accepted(world)
    const reply = await world.services.use('quickAcceptance', { caller, environment: world.environment }, (quick) =>
      quick.undo(token)
    )
    expect(reply).toMatchObject({ ticket: { status: 'ready-for-agent', ...LINKS } })
    expect(reply).toEqual({ ticket: await onBoard() })
  })

  it('am Fenster stehen dieselben Sessions auf der Karte wie danach auf dem Board (workflow-board/103)', async () => {
    const { world, onBoard } = await linkedWorld()
    const { token } = await accepted(world)
    const reply = await world.ask(workflow.undoQuick, token)
    expect(reply).toMatchObject({ ticket: { status: 'ready-for-agent', ...LINKS } })
    expect(reply).toEqual({ ticket: await onBoard() })
  })

  it('hat jemand das Ticket seither geändert, bleibt es stehen', async () => {
    const world = await reviewedWorld()
    const { token } = await accepted(world)
    await world.parts.files.update(world.environment, entryPath(DONE), (text) => `${text}\nFremd\n`)
    expect(await world.cli('board.undo-quick-acceptance', { token })).toEqual({ reason: 'revision-changed' })
    expect(world.text(DONE)).toContain('Fremd')
  })
})
