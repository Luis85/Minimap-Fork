// Was das Projekt-Kit Menschen antwortet (geteilte-domaene/10 und 17): Hilfe, falsche Aufrufe, Filter und leere Projekte.
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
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

describe('Das Projekt-Kit in einem Projekt ohne Tickets', () => {
  let root = ''
  const inProject = async (...args: string[]) => {
    root ||= await mkdtemp(join(tmpdir(), 'minimap-project-kit-'))
    return runKit(args, projectFiles(root), '')
  }
  afterEach(async () => {
    await rm(root, { recursive: true, force: true })
    root = ''
  })

  it.each(['stand', 'board', 'tickets', 'blocker'])(
    '%s sagt, dass es noch keine gibt, und endet mit 0',
    async (name) => {
      const { out, exitCode } = await inProject(name)
      expect(exitCode).toBe(0)
      expect(out).toContain('Tickets gibt es noch nicht: Der Ordner .scratch fehlt.')
      expect(out).not.toContain('Nicht lesbar')
      expect(JSON.parse((await inProject(name, '--json')).out).problems).toEqual([])
    }
  )

  it('ein Ticket oder Bereich darin ist ein falscher Aufruf, keine offene Frage', async () => {
    for (const args of [
      ['ticket', 'a/01'],
      ['tickets', 'a']
    ])
      expect(await inProject(...args)).toMatchObject({ exitCode: 2, err: expect.stringContaining('gibt es nicht.') })
  })

  it('ein in workflow.json genannter Ordner, der fehlt, bleibt ein Problem', async () => {
    await inProject('stand')
    await mkdir(join(root, '.minimap'))
    const columns = [{ id: 'offen', title: 'Offen', color: 'slate' }]
    const config = { version: 1, root: 'arbeit', columns, mapping: {}, fallback: 'offen', sessionTarget: 'offen' }
    await writeFile(join(root, '.minimap/workflow.json'), JSON.stringify(config))
    const { out, exitCode } = await inProject('stand', '--json')
    expect(exitCode).toBe(1)
    expect(JSON.parse(out).problems).toEqual([{ file: 'arbeit', reason: 'missing' }])
  })

  it('ein Verweis ins Leere an der Stelle des Ordners oder der workflow.json bleibt ein Problem', async () => {
    await inProject('stand')
    await symlink(join(root, 'nirgends'), join(root, '.scratch'), 'junction')
    expect((await inProject('stand')).exitCode).toBe(1)
    await rm(join(root, '.scratch'))
    await mkdir(join(root, '.minimap'))
    await symlink(join(root, 'nirgends'), join(root, '.minimap/workflow.json'), 'junction')
    expect((await inProject('stand')).exitCode).toBe(1)
  })
})
