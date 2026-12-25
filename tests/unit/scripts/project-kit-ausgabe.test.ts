// Was das Projekt-Kit Menschen antwortet (geteilte-domaene/10 und 17): Hilfe, falsche Aufrufe, Filter und leere Projekte.
import { describe, expect, it } from 'vitest'
import { projectFiles } from '../../../scripts/project-kit/files.ts'
import { runKit } from '../../../scripts/project-kit/run.ts'
import { FIXTURE } from './project-kit.testutil.ts'

const run = (...args: string[]) => runKit(args, projectFiles(FIXTURE), '')

describe('Hilfe des Projekt-Kits', () => {
  it.each([[['--help']], [['-h']], [['help']], [['board', '--help']], [['-h', 'tickets', '--status', 'x']]])(
    '%j antwortet wie hilfe',
    (args) => {
      expect(run(...args)).toEqual(run('hilfe'))
      expect(run(...args, '--json')).toEqual(run('hilfe', '--json'))
      expect(run(...args).exitCode).toBe(0)
    }
  )

  it('ein Aufruf ohne Befehl bleibt ein falscher', () => {
    expect(run()).toMatchObject({ exitCode: 2, out: '', err: expect.stringContaining('Der Befehl fehlt.') })
  })
})
