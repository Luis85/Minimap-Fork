/** Was der PR-Dienst aus dem Zusammenbau braucht, und der Stand eines Projekts, wie ihn ein Vorgang liest. */
import type { AbsolutePath } from '../../shared/brands'
import type { ImplOf } from '../../shared/capabilities'
import type { PrSnapshot, PullRequest } from '../../shared/pull-requests'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { Git } from '../ports/git'
import type { WatchedLogger } from '../ports/logger'
import type { PersonalGit } from '../ports/personal-git'
import type { BranchTip, PullRequestGit } from '../ports/pull-request-git'
import type { PullRequestProfile } from '../ports/pull-request-profile'
import type { WorkflowProfile } from '../ports/workflow-profile'
import type { WorkContexts } from '../work-contexts'
import type { Fetches } from './fetches'
import type { Catalog } from './files'
import type { RecordFolders } from './record-folders'
import type { ProjectState } from './state'

export interface PrParts {
  packageTickets?: (root: AbsolutePath, target: AbsolutePath, id: string) => Promise<Map<string, string> | undefined>
  git: Git
  files: EnvironmentFiles
  /** `during` nennt das Lesen der Akten in der Aufzeichnung (remote-control/538). */
  log?: Pick<WatchedLogger, 'error' | 'during'> | undefined
  prProfile: PullRequestProfile
  workflows: WorkflowProfile
  workContexts: Pick<WorkContexts, 'projectId' | 'as' | 'assign' | 'assignments'>
  /** Die Abrufe bei der Plattform, geteilt mit den Ansprüchen; ohne Angabe eigene. */
  fetches?: Fetches | undefined
  /** Wer weiß, ob sich an den Akten etwas getan hat; ohne sieht jeder Abruf nach. */
  recordFolders?: RecordFolders | undefined
  /** Wer die Checks des Projekts kennt (`project-checks`); bei jeder Frage neu. */
  projectChecks?: () => ImplOf<'project-checks', 'main'> | undefined
  ports: { pullRequestGit: PullRequestGit; prPersonalGit?: PersonalGit | undefined }
}

export interface Workspace {
  root: AbsolutePath
  project: string
  catalog: Catalog
  state: ProjectState
  view: PrSnapshot
  /** Branches, zu denen kein offener Pull Request bekannt ist. */
  unassigned: BranchTip[]
}

/** Weder gemergt noch geschlossen. */
export const open = (p: PullRequest): boolean => !p.merged && !p.closed
