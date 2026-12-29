/** Das Profil der App auf der Platte: die gemeinsamen Dateien, daneben je Chat eine eigene (remote-control/375). */
import type { SessionId } from '../../shared/brands'
import { createAppData } from '../adapters/app-data'
import { nodeChatFiles } from '../adapters/app-data/chat-files'
import { chatHistory } from '../adapters/app-data/chat-history'
import { oldChatFiles } from '../adapters/app-data/old-history'
import { dropOldChatsApart } from '../adapters/app-data/old-chats-thread'
import { jsonProfile } from '../adapters/app-data/profile'
import { withoutDeleted } from '../adapters/app-data/session-remains'
import { projectPlaces } from '../adapters/node-files/project-places'
import type { PlatformId } from '../ports/host-platform'
import type { AppParts } from './app-parts'

export function profileOn(system: PlatformId): AppParts['profile'] {
  return (file, log, paths) => {
    const data = createAppData(file, log)
    const chats = nodeChatFiles(
      { folder: file('native-chats'), old: oldChatFiles(file) },
      system === 'win32',
      dropOldChatsApart,
      log
    )
    const history = chatHistory(data, chats, log)
    const own = withoutDeleted(data, (session) => history.fateOf(session as SessionId) === 'deleted')
    const profile = jsonProfile(own, log, paths, projectPlaces)
    const notices = () => [
      ...history.notices(),
      ...(profile.wasChatListBroken() ? [{ reason: 'list-broken' } as const] : [])
    ]
    return { ...profile, history: { ...history, notices } }
  }
}
