/** Die Paketprobe hat nur ihren Testchat. Sie zeigt weder ein Projekt noch ein echtes Terminal. */
import { sessionsGet, sessionsList, sessionsRead, sessionsWatch } from '../../shared/agent-api/operations/read-sessions'
import {
  sessionsSend,
  sessionsSteer,
  sessionsAnswer,
  sessionsInterrupt,
  sessionsTimeline
} from '../../shared/agent-api/operations/native-turns'
import { remoteProjectsOperation as remoteProjects } from '../../shared/agent-api/operations/remote-projects'

export const probeOperations = [
  sessionsGet,
  sessionsList,
  sessionsRead,
  sessionsWatch,
  sessionsTimeline,
  sessionsSend,
  sessionsSteer,
  sessionsAnswer,
  sessionsInterrupt,
  remoteProjects
] as const
