/**
 * „Fastlane“ an einem Pull Request setzen und aufheben (workflows/87): das Label auf GitHub, danach derselbe Stand in den
 * Daten der App, damit die Ansicht nicht auf das nächste Lesen wartet.
 *
 * Der Datensatz im Repo bleibt unberührt: Eine geänderte Datei im Worktree des Pull Requests hielte gerade den Autopiloten
 * auf, der ihn aufnehmen soll. Ihn gleicht `sync-prs` ab.
 */
import { childEntry, ROOT_ENTRY, type AbsolutePath } from '../../shared/brands'
import type { ClaimTarget, FastlaneTarget } from '../../shared/pull-request-claim'
import { fastlaneLooks, withFastlane } from '../../shared/pr-labels'
import type { PrReason, PullRequest } from '../../shared/pull-requests'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { PullRequestGit } from '../ports/pull-request-git'
import { relabel, type ProjectState } from './state'

const definitions = childEntry(ROOT_ENTRY, '.minimap', 'pr-labels.json')

interface Parts {
  files: Pick<EnvironmentFiles, 'readText'>
  remote: Pick<PullRequestGit, 'fastlane'>
}

/** Nur das Label auf GitHub, auch für einen Pull Request ohne Datensatz (workflows/90). */
export async function labelFastlane(
  { files, remote }: Parts,
  root: AbsolutePath,
  github: ClaimTarget,
  on: boolean
): Promise<PrReason | undefined> {
  const file = await files.readText(root, definitions)
  const looks = fastlaneLooks('text' in file ? file.text : '')
  const reply = await remote.fastlane(root, { github }, { on, looks })
  return 'reason' in reply ? reply.reason : undefined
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
  const refused = await labelFastlane({ files, remote }, root, pr.github, on)
  if (refused) return refused
  relabel(state, { ...pr, github: pr.github }, (labels) => withFastlane(labels, on))
  return undefined
}

/** Derselbe Stand in den Daten der App; falsch, wenn sie den Pull Request nicht kennt. */
export function relabelled(state: ProjectState, items: readonly PullRequest[], target: FastlaneTarget): boolean {
  const { repository, number, on } = target
  const same = (github: ClaimTarget) =>
    github.number === number && github.repository.toLowerCase() === repository.toLowerCase()
  const pr = items.find(({ github }) => github && same(github))
  if (!pr?.github) return false
  relabel(state, { ...pr, github: pr.github }, (labels) => withFastlane(labels, on))
  return true
}
