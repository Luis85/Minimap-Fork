/**
 * Board und Schreiber nehmen dasselbe Feature (workflow-board/67, BOARD67-1): Zeigt `board.show` es als eingestellt,
 * behält jedes seiner Tickets Spalte und Status, sonst lehnt keine Änderung mit `feature-sunset` ab. Mit echten Dateien
 * in Hauptordner und Worktrees, über die Operation wie über das Fenster. Fester `seed`: Jeder Lauf prüft dieselben Fälle.
 */
import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import * as fc from 'fast-check'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { absolutePath } from '@src/shared/brands'
import { workflow } from '@src/shared/contract/workflow'
import type { ViewWithChanges } from '@src/shared/workflow/worktree-tickets'
import { boardGate } from '@tests/support/board-gate'

const TICKET = 'issues/04-t.md'
const OPEN = '# 04: T\n\n**Status:** ready-for-agent\n'
const SUNSET = '# F\n\n**Status:** sunset\n'
const ACTIVE = '# F\n\n**Status:** active\n'

let temp: string
beforeEach(async () => {
  temp = await realpath(await mkdtemp(join(tmpdir(), 'minimap-board-eingestellt-')))
})
afterEach(() => rm(temp, { recursive: true, force: true }))

/** Der Inhalt eines Feature-Ordners: Pfad darin und Text; `undefined`: Es gibt den Ordner nicht. */
type FeatureFolder = Record<string, string> | undefined
type Owner = ViewWithChanges['owner']

/** Baut Hauptordner und Worktrees (`w1`, `w2`, …) mit dem Feature `f` auf und öffnet das Board darüber. */
async function boardWith(name: string, main: FeatureFolder, ...copies: { folder: FeatureFolder; owner?: Owner }[]) {
  const roots = [main, ...copies.map(({ folder }) => folder)].map((folder, at) => ({
    path: join(temp, name, at === 0 ? 'projekt' : `w${at}`),
    folder
  }))
  for (const { path, folder } of roots) {
    await mkdir(join(path, '.scratch'), { recursive: true })
    for (const [file, content] of Object.entries(folder ?? {})) {
      const target = join(path, '.scratch/f', file)
      await mkdir(dirname(target), { recursive: true })
      await writeFile(target, content)
    }
  }
  const worktrees = copies.map(({ owner = { kind: 'feature', feature: 'f' } }, at): ViewWithChanges => ({
    path: roots[at + 1]!.path,
    owner,
    branch: null,
    base: null,
    state: null,
    since: 0,
    changed: ['.scratch/f/']
  }))
  return boardGate(absolutePath(roots[0]!.path), { files: environmentFiles, worktrees })
}

/** Was das Board über `f` sagt und ob Spalte und Status je Weg als eingestellt abgelehnt werden. */
async function sunsetSeen({ ask, move, revisionOf, route, page }: Awaited<ReturnType<typeof boardWith>>) {
  const shown = (await ask('board.show')) as { value: { features: { id: string; sunset: boolean }[] } }
  const path = `.scratch/f/${TICKET}`
  const viaWindow = async (change: { kind: 'stage'; stage: string } | { kind: 'status'; status: 'needs-info' }) =>
    route.call(workflow.update, { path, hash: await revisionOf(path), change }, page)
  const answers = {
    column: await move(path, { column: 'build' }),
    status: await move(path, { status: 'needs-info' }),
    windowColumn: await viaWindow({ kind: 'stage', stage: 'inbox' }),
    windowStatus: await viaWindow({ kind: 'status', status: 'needs-info' })
  }
  const refused = Object.entries(answers).map(([way, answer]) => [
    way,
    'reason' in answer && ['feature-sunset', 'sunset'].includes(answer.reason as string)
  ])
  return { board: shown.value.features.find(({ id }) => id === 'f')?.sunset, ...Object.fromEntries(refused) }
}

const everywhere = (sunset: boolean) => ({
  board: sunset,
  column: sunset,
  status: sunset,
  windowColumn: sunset,
  windowStatus: sunset
})

describe('das Feature, das das Board zeigt, gilt auch beim Schreiben (BOARD67-1)', () => {
  it('der Ordner im Hauptordner ist kein Feature: Es gilt das des Worktrees', async () => {
    const copy = { folder: { 'spec.md': SUNSET, [TICKET]: OPEN } }
    expect(await sunsetSeen(await boardWith('a', { 'notiz.txt': 'x' }, copy))).toEqual(everywhere(true))
  })

  it.each([
    ['aktiv', 'eingestellt', ACTIVE, SUNSET, false],
    ['eingestellt', 'aktiv', SUNSET, ACTIVE, true]
  ])('erster Worktree %s, der des Tickets %s: Es gilt der erste', async (_first, _second, first, second, sunset) => {
    const copies = [{ folder: { 'spec.md': first } }, { folder: { 'spec.md': second, [TICKET]: OPEN } }]
    expect(await sunsetSeen(await boardWith('b', undefined, ...copies))).toEqual(everywhere(sunset))
  })

  it('bei jeder Verteilung auf Hauptordner und bis zu drei Worktrees', async () => {
    const part = (...options: Record<string, string>[]) => fc.constantFrom({}, ...options)
    const folder: fc.Arbitrary<FeatureFolder> = fc.option(
      fc
        .tuple(
          part({ 'notiz.txt': 'x' }),
          part({ 'spec.md': SUNSET }, { 'spec.md': ACTIVE }, { 'spec.md': '# F\n' }),
          part({ 'map.md': '# Karte\n' }),
          part({ 'issues/liesmich.txt': 'x' }, { [TICKET]: OPEN }, { [TICKET]: `${OPEN}\nAnders.\n` })
        )
        .map((parts): FeatureFolder => Object.assign({}, ...parts)),
      { nil: undefined }
    )
    const owner = fc.constantFrom<Owner>(
      { kind: 'feature', feature: 'f' },
      { kind: 'feature', feature: 'g' },
      { kind: 'ticket', feature: 'f', number: '04' }
    )
    // Oft ist der Hauptordner selbst kein Feature: Nur dann entscheiden die Worktrees.
    const main = fc.oneof(folder, fc.constantFrom<FeatureFolder>(undefined, { 'notiz.txt': 'x' }))
    const copies = fc.array(fc.record({ folder, owner }), { maxLength: 3 })
    let run = 0
    await fc.assert(
      fc.asyncProperty(main, copies, async (inMain, worktrees) => {
        // Ohne Ticket gibt es nichts zu verschieben.
        fc.pre([inMain, ...worktrees.map((copy) => copy.folder)].some((one) => one && TICKET in one))
        const answer = await sunsetSeen(await boardWith(`z${run++}`, inMain, ...worktrees))
        expect(answer).toEqual(everywhere(answer.board === true))
      }),
      { seed: 67, numRuns: 50 }
    )
  }, 60_000)
})
