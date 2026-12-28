/** Wohin ein Verweis in einem Bericht (remote-control/143) oder im Chat (275) führt; der Rechner hat das Ziel gefunden. */
import * as v from 'valibot'
import { remotePull } from './pulls'

const remotePageLink = v.variant('kind', [
  v.object({ kind: v.literal('pull'), pull: remotePull }),
  v.object({ kind: v.literal('ticket'), ticket: v.string() })
])
export type RemotePageLink = v.InferOutput<typeof remotePageLink>

/** Je Textstelle, wohin sie führt; was hier fehlt, bleibt Text. */
export const remotePageLinks = v.record(v.string(), remotePageLink)
export type RemotePageLinks = v.InferOutput<typeof remotePageLinks>
