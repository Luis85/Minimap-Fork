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

describe('Falsche Optionen im Projekt-Kit', () => {
  it.each([
    [['board', '--quatsch'], 'Die Option --quatsch gibt es bei board nicht.'],
    [['tickets', '--quatsch=1'], 'Die Option --quatsch gibt es bei tickets nicht.'],
    [['stand', '-x'], 'Die Option -x gibt es bei stand nicht.'],
    [['board', '--__proto__'], 'Die Option --__proto__ gibt es bei board nicht.'],
    [['board', '--spalte'], 'Die Option --spalte braucht einen Wert.'],
    [['tickets', '--status', '--blockiert'], 'Die Option --status braucht einen Wert.'],
    [['prs', '--offen=ja'], 'Die Option --offen nimmt keinen Wert.']
  ])('%j nennt den Fehler auf Deutsch', (args, sentence) => {
    const { err, exitCode } = run(...args)
    expect(exitCode).toBe(2)
    expect(err.split('\n')[0]).toBe(sentence)
    expect(JSON.parse(run(...args, '--json').out).error).toBe(sentence)
  })
})
