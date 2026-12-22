/** Ersatz für den Port `SandboxGit` (ADR 0045): merkt sich die Aufrufe und legt nur den Ordner `.git` an. */
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import type { AbsolutePath } from '../../src/shared/brands'
import type { SandboxGit, SandboxGitRefusal } from '../../src/main/ports/sandbox-git'

export const FAKE_COMMIT = 'c'.repeat(40)

export function fakeSandboxGit({ ready = true, refusal }: { ready?: boolean; refusal?: SandboxGitRefusal } = {}) {
  const commits: { folder: AbsolutePath; message: string; excluded: readonly string[] }[] = []
  const git: SandboxGit = {
    ready: async () => ready,
    async firstCommit(folder, commit) {
      commits.push({ folder, ...commit })
      mkdirSync(join(folder, '.git'))
      return refusal ?? { hash: FAKE_COMMIT }
    }
  }
  return { ...git, commits }
}
