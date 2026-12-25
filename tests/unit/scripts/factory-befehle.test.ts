// `npm run factory` ohne Prozess: die Hilfe und die CI mit eingesetztem `gh`, damit der Weg auch unter Windows geprüft ist; dazu
// ein fremder Name im Push-Befehl. Den Einstieg selbst fahren factory-liefern.test.ts und factory-schnitt.platform.test.ts.
import { expect, it } from 'vitest'
import { factory } from '@scripts/factory/befehle.ts'
import { shop } from './factory.testutil.ts'

it('nennt in der Hilfe beide Befehle und sagt, dass keiner pusht', async () => {
  const { out, exitCode } = await factory(['hilfe'], '.')
  expect(out).toMatch(
    /liefern <branch> --basis <ref>[\s\S]*schnitt <commit> --basis <main>[\s\S]*Keiner der Befehle pusht/
  )
  expect(exitCode).toBe(0)
})

it('fragt die CI nur lesend und in jedem GitHub-Repository der Remotes; antwortet eines nicht, ist nichts geprüft', async () => {
  const at = shop()
  at.git('remote', 'add', 'origin', 'git@github.com:kasse/kasse.git')
  at.git('remote', 'add', 'fork', 'https://github.com/acme/kasse')
  at.git('remote', 'add', 'lager', 'https://example.invalid/kasse.git')
  // Ein grüner Lauf im Fork hülfe nicht: Der jüngste könnte im anderen liegen.
  const run = { id: 7, path: '.github/workflows/checks.yml', head_sha: at.base, status: 'completed', created_at: '' }
  const asked: string[][] = []
  const gh = (args: string[]) => {
    asked.push(args)
    const fork = args.at(-1)?.startsWith('repos/acme/')
    return { status: fork ? 0 : 1, stdout: fork ? JSON.stringify({ workflow_runs: [run] }) : '' }
  }
  // Unsauber, damit die Regeltests nicht laufen.
  at.write('neu.txt', '')
  const { out } = await factory(['schnitt', 'HEAD', '--basis', 'main'], at.root, { gh, now: () => 0 })
  expect(out).toContain('CI-Lauf: nicht geprüft, kein Zugriff über gh auf kasse/kasse')
  expect(asked).toEqual(
    ['acme/kasse', 'kasse/kasse'].map((name) => [
      ...['api', '--method', 'GET'],
      `repos/${name}/actions/runs?head_sha=${at.base}&per_page=100`
    ])
  )
})

it('setzt im Push-Befehl auch ein Remote mit Leerzeichen und Semikolon in Anführungszeichen', () => {
  const at = shop()
  at.git('switch', '-q', '-c', 'pr-12/kasse-04')
  const commit = at.commit({ 'docs/kasse.md': '# Kasse\n' })
  at.git('config', 'remote.pushDefault', 'fork; touch schaden')
  const { json } = at.factory(['liefern', 'pr-12/kasse-04', '--basis', 'main', '--json'])
  expect(json().push).toBe(`git push 'fork; touch schaden' ${commit}:refs/heads/pr-12/kasse-04`)
  expect(at.has('schaden')).toBe(false)
}, 60_000)
