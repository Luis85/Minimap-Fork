/** Die Handyseite liest die Antwort von `roadmap.read`; bei einer fehlenden oder unlesbaren Datei genügt der Grund ohne Dateiangaben. */
import * as v from 'valibot'
import { roadmapRead } from '../agent-api/operations/read-the-roadmap'

export const remoteRoadmap = v.union([
  roadmapRead.output,
  v.object({ reason: v.picklist(['roadmap-missing', 'roadmap-unreadable']) })
])
export type RemoteRoadmap = v.InferOutput<typeof remoteRoadmap>
export type Roadmap = v.InferOutput<typeof roadmapRead.output>
