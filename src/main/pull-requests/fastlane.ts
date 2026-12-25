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
async function labelFastlane(
  { files, remote }: Parts,
  root: AbsolutePath,
  github: ClaimTarget,
  on: boolean
): Promise<PrReason | undefined> {
  const file = await files.readText(root, definitions)
  const looks = fastlaneLooks('text' in file ? file.text : '')
  const reply = await remote.fastlane(root, { github }, { on, looks }).catch(() => ({ reason: 'unavailable' as const }))
  return 'reason' in reply ? reply.reason : undefined
}

/** Vorrang hat nur ein offener Pull Request auf GitHub, gleich über welchen Weg. */
const refusal = ({ github, closed, merged }: PullRequest): PrReason | undefined =>
  github ? (closed || merged ? 'blocked' : undefined) : 'unsupported'

function linked(items: readonly PullRequest[], { repository, number }: FastlaneTarget): PullRequest | undefined {
  const same = (github: ClaimTarget) =>
    github.number === number && github.repository.toLowerCase() === repository.toLowerCase()
  return items.find(({ github }) => github && same(github))
}

/** Dieselbe Regel für eine Nummer; den Rest nennt der Stapel, und der zeigt nur offene. */
function refusalAt(items: readonly PullRequest[], target: FastlaneTarget): PrReason | undefined {
  const pr = linked(items, target)
  return pr && refusal(pr)
}

export async function setFastlane(
  { files, remote }: Parts,
  root: AbsolutePath,
  state: ProjectState,
  pr: PullRequest,
  on: boolean
): Promise<PrReason | undefined> {
  const { github } = pr
  if (!github) return refusal(pr)
  const refused = refusal(pr) ?? (await labelFastlane({ files, remote }, root, github, on))
  if (refused) return refused
  relabel(state, { ...pr, github }, (labels) => withFastlane(labels, on))
  return undefined
}

/** Derselbe Stand in den Daten der App; falsch, wenn sie den Pull Request nicht kennt. */
function relabelled(state: ProjectState, target: FastlaneTarget): boolean {
  const pr = linked(state.remote, target)
  if (!pr?.github) return false
  relabel(state, { ...pr, github: pr.github }, (labels) => withFastlane(labels, target.on))
  return true
}

/** Der gemerkte Stand des Projekts, frisch gelesen und gesichert. */
interface StateStore {
  read(): ProjectState | undefined
  save(state: ProjectState): unknown
}

/** Setzen über die Nummer: Was GitHub angenommen hat, gilt; der gemerkte Stand folgt, wenn er den Pull Request kennt. */
export async function fastlaneAt(
  parts: Parts,
  root: AbsolutePath,
  target: FastlaneTarget,
  store: StateStore | undefined
): Promise<PrReason | undefined> {
  const known = store?.read()
  const refused = (known && refusalAt(known.remote, target)) ?? (await labelFastlane(parts, root, target, target.on))
  if (refused) return refused
  // Neu gelesen: Während GitHub antwortete, kann sich der Stand geändert haben.
  const state = store?.read()
  if (state && relabelled(state, target)) store?.save(state)
  return undefined
}
