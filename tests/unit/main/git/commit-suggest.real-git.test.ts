/** Der vorgemerkte Diff mit echtem `git` und eigenen Vorsätzen des Nutzers: Zugangsdaten gehen nie an das Modell (agenten-zugriff/73). */
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { CREDENTIAL_FILES } from '@src/shared/credential-files'
import { credentialList } from '@src/shared/credential-list'
import { withoutCredentials } from '@src/shared/git/diff-parts'
import { realGitRepo } from './real-git'

it.each(['diff.noprefix', 'diff.mnemonicPrefix'])('erkennt sie auch mit %s=true', async (setting) => {
  const { repo, cli, git } = await realGitRepo()
  await git('config', setting, 'true')
  const names = ['.env', '.npmrc', 'id_rsa', 'mein server.key']
  for (const name of names) await writeFile(join(repo, name), 'TOKEN=GEHEIM\n')
  await writeFile(join(repo, 'a.ts'), 'offen\n')
  await git('add', '.')
  const run = await cli.stagedDiff(repo)
  const diff = 'stdout' in run ? run.stdout : ''
  expect(diff).toContain('GEHEIM')
  const said = withoutCredentials(diff, credentialList(CREDENTIAL_FILES).isListed)
  expect(said).not.toContain('GEHEIM')
  for (const name of names) expect(said).toContain(`diff --git a/${name} b/${name}`)
  expect(said).toContain('+offen')
})
