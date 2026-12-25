/** Gemeinsames der Tests zu `zaehlen`: ein Repository mit Tickets und Merges. */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gitIn, workshop } from './leitstand.testutil.ts'

/** Zwei Stand-Branches über einem Haupt-Branch; `put` schreibt ein Ticket, wie der Tracker es kennt. */
export function strandRepository(run: object) {
  const place = workshop(run)
  const { root } = place
  const git = (...args: string[]) => gitIn(root, ...args)
  const put = (file: string, lines: string, stage = '') => {
    const folder = join(root, '.scratch', file.split('/')[0] ?? '', 'issues')
    mkdirSync(folder, { recursive: true })
    const head = stage && `---\nstage: ${stage}\n---\n\n`
    const criteria = '## Abnahmekriterien\n\n- [x] Eins\n- [ ] Zwei\n\n## Comments\n\n- [ ] keines\n'
    writeFileSync(join(folder, `${file.split('/')[1]}.md`), `${head}# Ticket\n\n${lines}\n\n${criteria}`)
  }
  const commit = (message: string) => {
    git('add', '.scratch')
    git('commit', '-q', '--allow-empty', '-m', message)
  }
  const merge = (branch: string, message: string) => {
    git('switch', '-q', '-c', branch)
    commit('Arbeit')
    git('switch', '-q', '-')
    git('merge', '-q', '--no-ff', '-m', message, branch)
  }
  git('init', '-q', '-b', 'main')
  return { ...place, git, put, commit, merge }
}

/** Die Statuszeile eines Tickets, das ein Agent bauen darf. */
export const ready = '**Status:** ready-for-agent'
