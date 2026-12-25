/**
 * Git für die Befehle der Factory, nur lesend. Namen kommen aus der Befehlszeile und aus fremden Repositorys: Sie gehen als
 * einzelne Argumente ohne Shell an Git, werden nie zur Option und danach nur noch als voller Hash verwendet.
 */
import { spawnSync } from 'node:child_process'

interface Answer {
  /** `null`: nicht gestartet oder abgebrochen. */
  status: number | null
  stdout: string
}

export interface Git {
  /** Der rohe Aufruf, in der Form, die `scripts/lib/doc-readers.mjs` erwartet. */
  run(args: string[]): Answer
  /** Die Ausgabe; ein Fehler von Git wirft, denn weiterzurechnen hieße, etwas Ungeprüftes für geprüft zu halten. */
  text(...args: string[]): string
  lines(...args: string[]): string[]
  /** Der volle Hash des Commits; `undefined`, wenn Git ihn nicht kennt. */
  commit(ref: string): string | undefined
  /** Ob `older` in `newer` steckt. */
  contains(newer: string, older: string): boolean
}

/** Git kann eine Frage nicht beantworten, etwa weil dem Klon Commits fehlen. */
export class GitProblem extends Error {}

export function gitAt(root: string): Git {
  const run = (args: string[]): Answer => {
    const { status, stdout } = spawnSync('git', ['-c', 'core.quotePath=false', ...args], {
      cwd: root,
      encoding: 'utf8',
      maxBuffer: 2 ** 28,
      windowsHide: true
    })
    return { status, stdout: stdout ?? '' }
  }
  const text = (...args: string[]): string => {
    const { status, stdout } = run(args)
    if (status !== 0)
      throw new GitProblem(`Git antwortet nicht auf „git ${args[0] ?? ''}“ (Exit ${status ?? 'keiner'}).`)
    return stdout
  }
  return {
    run,
    text,
    lines: (...args) =>
      text(...args)
        .split('\n')
        .filter(Boolean),
    commit: (ref) =>
      run(['rev-parse', '--verify', '--quiet', '--end-of-options', `${ref}^{commit}`]).stdout.trim() || undefined,
    contains(newer, older) {
      const { status } = run(['merge-base', '--is-ancestor', older, newer])
      if (status !== 0 && status !== 1) throw new GitProblem('Git kann die beiden Stände nicht vergleichen.')
      return status === 0
    }
  }
}

/** Für die Anzeige: So nennt der Befehl Commits im Text, das JSON führt sie ganz. */
export const short = (commit: string): string => commit.slice(0, 10)
