/** Der englische Katalog. Fehlt ein Eintrag aus `de`, scheitert die Typprüfung. */
import type { Messages } from '../de'
import { tables } from './tables'
import { codeBlocks } from './code-blocks'
import { documentFind } from './document-find'
import { documentLinks } from './document-links'
import { selectionActions } from './selection-actions'
import { tasks } from './tasks'
import { reviewNotes } from './review-notes'
import { dialogs } from './dialogs'
import { environment } from './environment'
import { failures } from './failures'
import { imageInsert } from './imageInsert'
import { externalImages } from './externalImages'
import { imageViewer } from './imageViewer'
import { diagrams } from './diagrams'
import { files } from './files'
import { inbox } from './inbox'
import { inboxProfile } from './inboxProfile'
import { language } from './language'
import { menu } from './menu'
import { sessionDialogs } from './sessionDialogs'
import { setup } from './setup'
import { sidebar } from './sidebar'
import { start } from './start'
import { status } from './status'
import { workflow } from './workflow'
import { workspace } from './workspace'

export const en: Messages = {
  language,
  status,
  start,
  menu,
  dialogs,
  reviewNotes,
  tasks,
  selectionActions,
  documentLinks,
  documentFind,
  codeBlocks,
  tables,
  failures,
  environment,
  files,
  diagrams,
  imageViewer,
  externalImages,
  imageInsert,
  sessionDialogs,
  workflow,
  workspace,
  setup,
  inbox,
  inboxProfile,
  sidebar
}
