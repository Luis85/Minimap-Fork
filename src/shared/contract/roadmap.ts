/** Vertrag der Roadmap (remote-control/570): der eine Eintrag ist die Operation `roadmap.read` und geht durch das Tor. */
import { roadmapRead } from '../agent-api/operations/read-the-roadmap'
import { operationRequest } from './operation-request'

export const roadmap = {
  /** Die Vorhaben der Umgebung des Fensters mit ihrem Fortschritt. */
  read: operationRequest(roadmapRead)
}
