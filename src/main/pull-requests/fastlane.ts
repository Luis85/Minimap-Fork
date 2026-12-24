/**
 * „Fastlane“ an einem Pull Request setzen und aufheben (workflows/87): das Label auf GitHub, danach derselbe Stand in den
 * Daten der App, damit die Ansicht nicht auf das nächste Lesen wartet.
 *
 * Der Datensatz im Repo bleibt unberührt: Eine geänderte Datei im Worktree des Pull Requests hielte gerade den Autopiloten
 * auf, der ihn aufnehmen soll. Ihn gleicht `sync-prs` ab.
 */
import { childEntry, ROOT_ENTRY, type AbsolutePath } from '../../shared/brands'
import { fastlaneLooks, withFastlane } from '../../shared/pr-labels'
import type { PrReason, PullRequest } from '../../shared/pull-requests'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { PullRequestGit } from '../ports/pull-request-git'
import { updateRemote, type ProjectState } from './state'

const definitions = childEntry(ROOT_ENTRY, '.minimap', 'pr-labels.json')

interface Parts {
  files: Pick<EnvironmentFiles, 'readText'>
  remote: Pick<PullRequestGit, 'fastlane'>
}

export async function setFastlane(
  { files, remote }: Parts,
  root: AbsolutePath,
  state: ProjectState,
  pr: PullRequest,
  on: boolean
): Promise<PrReason | undefined> {
  if (!pr.github) return 'unsupported'
  if (pr.closed || pr.merged) return 'blocked'
  const file = await files.readText(root, definitions)
  const looks = fastlaneLooks('text' in file ? file.text : '')
  const reply = await remote.fastlane(root, pr, { on, looks })
  if ('reason' in reply) return reply.reason
  updateRemote(state, pr, { ...pr.github, labels: withFastlane(pr.github.labels, on) })
  return undefined
}
