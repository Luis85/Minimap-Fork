/** Der deutsche Katalog. Er ist die Quelle: Sein Typ ist `Messages`. */
import { dialogs } from './dialogs'
import { inboxExchange } from './inbox-exchange'
import { inboxArtifacts } from './inbox-artifacts'
import { inboxAlerts } from './inbox-alerts'
import { inboxBackground } from './inbox-background'
import { inboxDiagnosis } from './inbox-diagnosis'
import { environment } from './environment'
import { failures } from './failures'
import { files } from './files'
import { gitBar } from './git-bar'
import { inbox } from './inbox'
import { inboxProfile } from './inboxProfile'
import { inboxJobs } from './inbox-jobs'
import { inboxAccess } from './inbox-access'
import { language } from './language'
import { menu } from './menu'
import { sessionDialogs } from './sessionDialogs'
import { setup } from './setup'
import { sidebar } from './sidebar'
import { start } from './start'
import { status } from './status'
import { workflow } from './workflow'
import { workspace } from './workspace'
import { search } from './search'
import { gitActions } from './git-actions'
import { gitCommit } from './git-commit'
import { gitStashes } from './git-stashes'
import { gitDiscard } from './git-discard'
import { gitSync } from './git-sync'
import { gitCommitSuggest } from './git-commit-suggest'
import { gitConflicts } from './git-conflicts'
import { gitBranches } from './git-branches'

export const de = {
  language,
  status,
  start,
  menu,
  dialogs,
  inboxAlerts,
  inboxArtifacts,
  inboxExchange,
  inboxDiagnosis,
  inboxBackground,
  failures,
  environment,
  files,
  gitBar,
  sessionDialogs,
  workflow,
  workspace,
  setup,
  inbox,
  inboxProfile,
  inboxAccess,
  inboxJobs,
  sidebar,
  search,
  gitActions,
  gitCommit,
  gitStashes,
  gitDiscard,
  gitSync,
  gitCommitSuggest,
  gitConflicts,
  gitBranches
}

export type Messages = typeof de
