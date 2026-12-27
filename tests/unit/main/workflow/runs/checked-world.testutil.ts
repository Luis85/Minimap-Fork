/** Ein Projekt mit einem Ticket in der Prüfspalte, dessen Prüfplan den Workflow `bauen@v1` nennt (workflow-board/88, 90). */
import { vi } from 'vitest'
import { sha256OfText } from '@src/main/adapters/node-hash'
import { createBoard } from '@src/main/workflow'
import type { BoardState } from '@src/main/workflow/board'
import { readCheckPlan } from '@src/shared/workflow/check-plan'
import type { WorkflowDefinition } from '@src/shared/workflows/model'
import { fakeFileWatcher } from '@tests/fakes/file-watcher'
import { runsWorld } from './runs-harness'

/**
 * `check`: die Prüfung, die eine Wiederholung nennt. Sie ist sofort vorbei; mit `asking` hängt sie an einem Auftrag, den der
 * Ausführer des Tests beantwortet.
 */
export async function checkedWorld({ asking = false } = {}) {
  const path = '.scratch/a/issues/01-a.md'
  const text =
    '---\nstage: verify\n---\n\n# 01: A\n\n**Type:** task\n\n**Status:** ready-for-agent\n\n## Abnahmekriterien\n\n- [x] Baut\n  - Prüfung: standard · Bau · workflow:bauen@v1\n'
  const head = 'a'.repeat(40)
  // Eine Regel ohne Auftrag; der Schritt dahinter gibt der Fassung ein Recht, das jemand erteilen kann.
  const box = { x: 0, y: 0, width: 40, height: 30 }
  const rule: WorkflowDefinition = {
    ...{ id: 'bauen', name: 'Bauen', lanes: [] },
    settings: { startFields: [{ name: 'go', type: 'boolean', default: !asking }] },
    nodes: [
      { ...box, id: 'start', kind: 'start' },
      { ...box, id: 'wahl', kind: 'exclusive' },
      { ...box, id: 'ende', kind: 'end' },
      { ...box, id: 'mensch', kind: 'human', settings: { completion: 'confirmation' } }
    ],
    flows: [
      { id: 'eins', sourceId: 'start', targetId: 'wahl' },
      { id: 'zwei', sourceId: 'wahl', targetId: 'ende', condition: 'start.go == true' },
      { id: 'sonst', sourceId: 'wahl', targetId: 'mensch' },
      { id: 'drei', sourceId: 'mensch', targetId: 'ende' }
    ]
  }
  const git = { workflow: { head: async () => ({ value: head }) }, review: { head: async () => ({ value: head }) } }
  const world = await runsWorld(rule, { [path]: text }, (files) => {
    const board = createBoard({ files, watcher: fakeFileWatcher(), log: { error: vi.fn() } })
    const plans = [readCheckPlan('standard · Bau · workflow:bauen@v1')]
    board.state.assignments = { read: () => ({ criteria: ['Baut'], plans }) } as unknown as NonNullable<
      BoardState['assignments']
    >
    return { board, git }
  })
  return { ...world, check: { path, hash: sha256OfText(text), index: 0, head, id: 'bauen', version: 'v1' } }
}
