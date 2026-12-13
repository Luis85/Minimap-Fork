/** Der englische Katalog. Fehlt ein Eintrag aus `de`, scheitert die Typprüfung. */
import type { Messages } from '../de'
import { documents } from './documents'
import { dialogs } from './dialogs'
import { environment } from './environment'
import { failures } from './failures'
import { files } from './files'
import { inbox } from './inbox'
import { inboxProfile } from './inboxProfile'
import { language } from './language'
import { menu } from './menu'
import { nativeChat } from './native-chat'
import { nativeFork } from './native-fork'
import { nativeExecution } from './native-execution'
import { nativeOptions } from './native-options'
import { nativeChanges } from './native-changes'
import { nativeReferences } from './native-references'
import { sessionDialogs } from './sessionDialogs'
import { setup } from './setup'
import { sidebar } from './sidebar'
import { start } from './start'
import { status } from './status'
import { workflow } from './workflow'
import { workspace } from './workspace'

export const en: Messages = {
  nativeChanges,
  nativeReferences,
  nativeOptions,
  nativeChat,
  nativeFork,
  nativeExecution,
  nativeDecision: {
    command: 'Run command?',
    file: 'Allow file change?',
    question: 'Question',
    approve: 'Allow once',
    deny: 'Decline',
    reply: 'Reply',
    waiting: 'Waiting for confirmation…',
    failed: 'Response unconfirmed. Check the run.'
  },
  language,
  status,
  start,
  menu,
  dialogs,
  ...documents,
  failures,
  environment,
  files,
  sessionDialogs,
  workflow,
  workspace,
  setup,
  inbox,
  inboxProfile,
  sidebar
}
