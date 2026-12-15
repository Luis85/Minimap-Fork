import { computed, shallowRef } from 'vue'
import { countedLines, diffLinesOf, type DiffView } from '../../../shared/git/diff-lines'
import type { GitPatch } from '../../../shared/git/git-bar'
import { reportError } from '../errors/report-error'
import { latest } from '../util/latest'

type DiffAnswer<T, R> = ({ ok: true } & T) | { ok: false; reason: R }
type DiffRead<T, R> = { kind: 'read'; view: DiffView; answer: T } | { kind: 'failed'; reason: R }

const sameAnswer = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b)

/**
 * Liest den Diff eines Feldes (git/06, worktree-management/30): `ask` fragt den
 * Hauptprozess, nur die letzte Antwort zählt, und beim Neulesen bleibt der Stand
 * bis zur Antwort, bei gleichem Inhalt auch danach. `purpose` steht im Protokoll, wenn die Anfrage selbst scheitert (`git`).
 */
export function useDiffRead<T extends GitPatch, R extends string>(
  purpose: string,
  ask: () => Promise<DiffAnswer<T, R>>
) {
  const read = shallowRef<DiffRead<T, R | 'git'>>()
  const next = latest()

  async function load(): Promise<void> {
    const current = next()
    let answer: DiffRead<T, R | 'git'>
    try {
      const result = await ask()
      // Gleicher Inhalt: Der Stand bleibt derselbe, nichts wird neu gezeichnet.
      if (current() && read.value?.kind === 'read' && sameAnswer(read.value.answer, result)) return
      answer = result.ok
        ? { kind: 'read', view: diffLinesOf(result.patch), answer: result }
        : { kind: 'failed', reason: result.reason }
    } catch (error) {
      reportError(purpose, error)
      answer = { kind: 'failed', reason: 'git' }
    }
    if (current()) read.value = answer
  }

  const shown = computed(() => (read.value?.kind === 'read' ? read.value : undefined))
  return {
    load,
    /** Die Antwort, wenn es einen Diff gibt. */
    answer: computed(() => shown.value?.answer),
    view: computed(() => shown.value?.view),
    /** Die gezählten Zeilen dazu und weg. */
    counts: computed(() => shown.value && countedLines(shown.value.view)),
    truncated: computed(() => shown.value?.answer.truncated ?? false),
    reason: computed(() => (read.value?.kind === 'failed' ? read.value.reason : undefined))
  }
}
