/**
 * Was der Rechner über seine Freigabe sagt und annimmt: gekoppelte Geräte, Rechte, Zertifikat und ein Entzug, der noch
 * nicht gespeichert ist. Das Handy bekommt davon nichts; was es liest, steht in `./index`.
 */
import * as v from 'valibot'
import { deviceNoticeSchema } from '../agent-api/devices'
import { certificateChangeSchema, fingerprintSchema } from '../agent-api/remote-certificate'

const uuid = v.pipe(v.string(), v.uuid())
const pairedDevice = v.strictObject({
  id: uuid,
  name: v.string(),
  until: v.number(),
  control: v.boolean(),
  start: v.boolean()
})
export type RemoteDevice = v.InferOutput<typeof pairedDevice>
export const remoteSettings = v.strictObject({
  enabled: v.boolean(),
  inspect: v.optional(v.boolean()),
  forget: v.optional(v.boolean()),
  invite: v.optional(v.boolean()),
  /** Schreibt den Entzug, der noch nicht gespeichert ist, und ändert sonst nichts; geht auch ohne laufende Freigabe. */
  save: v.optional(v.boolean()),
  /** Ohne `control` und `start` entfernt es das Gerät, sonst ändert es nur das genannte Recht; geht auch ohne laufende Freigabe. */
  device: v.optional(uuid),
  control: v.optional(v.boolean()),
  start: v.optional(v.boolean()),
  /** Nimmt in diesem Chat jede gemerkte Erlaubnis zurück (`left`); geht auch ohne laufende Freigabe. */
  takeBack: v.optional(uuid),
  /** Übernimmt das Zertifikat mit diesem Fingerabdruck, wenn der Start darauf wartet, und schaltet ein (agenten-zugriff/63). */
  certificate: v.optional(fingerprintSchema)
})
export type RemoteSettings = v.InferOutput<typeof remoteSettings>
const remoteDetails = v.strictObject({
  fingerprint: v.string(),
  custom: v.boolean(),
  firewall: v.picklist(['blocked', 'unknown', 'no-match']),
  checked: v.boolean()
})
export type RemoteDetails = v.InferOutput<typeof remoteDetails>

/**
 * Ein Entzug, der gilt, aber weder im Journal noch im Bestand steht: Nach einem Neustart gälte wieder der alte Stand.
 * `removal-unsaved`: Das Gerät oder alle Geräte sind getrennt. `right-unsaved`: Nur ein Recht ist weg.
 */
const withdrawal = v.picklist(['removal-unsaved', 'right-unsaved'])
/** Ein Chat, in dem noch eine Erlaubnis gilt, die ihr Gerät nicht mehr geben dürfte; ohne `device` ist es entfernt. */
export const remoteLeft = v.strictObject({
  session: v.string(),
  title: v.string(),
  project: v.string(),
  device: v.optional(v.string())
})
export type RemoteLeft = v.InferOutput<typeof remoteLeft>
/**
 * In jeder Antwort der Freigabe, auch ohne laufende Freigabe (agenten-zugriff/59): die gekoppelten Geräte, was im Bestand
 * steht und nicht gilt, und der Entzug, der noch nicht gespeichert ist, auch ein früherer. Was fehlt, gibt es nicht.
 */
export const remoteStock = {
  devices: v.optional(v.array(pairedDevice)),
  notices: v.optional(v.array(deviceNoticeSchema)),
  left: v.optional(v.array(remoteLeft)),
  unsaved: v.optional(withdrawal),
  /** Ein Zertifikat, mit dem der Server erst nach der Bestätigung des Besitzers startet (agenten-zugriff/63). */
  certificate: v.optional(certificateChangeSchema)
}
export type RemoteStock = v.InferOutput<v.StrictObjectSchema<typeof remoteStock, undefined>>
/**
 * Wie es um das Einschalten mit der App steht (`remoteControlAutoStart`), solange die Freigabe aus ist: Sie wartet auf das
 * Netzwerk, oder der Grund, aus dem sie nicht begann. Fehlt, sobald jemand selbst ein- oder ausschaltet.
 */
const remoteLaunch = v.picklist([
  'waiting',
  'certificate',
  'certificate-changed',
  'certificate-not-saved',
  'network',
  'unbuilt',
  'unavailable'
])
export type RemoteLaunch = v.InferOutput<typeof remoteLaunch>
export const remoteLaunching = { launch: v.optional(remoteLaunch) }
/** Weshalb die Freigabe läuft: in der App eingeschaltet, oder ein `minimap serve --remote` ist offen (remote-control/369). */
export const remoteReason = v.picklist(['app', 'terminal'])
export type RemoteReason = v.InferOutput<typeof remoteReason>
export const remoteInfo = v.strictObject({
  ...remoteStock,
  /** Jeder Grund, aus dem sie läuft. */
  by: v.array(remoteReason),
  url: v.string(),
  code: v.string(),
  remembered: v.boolean(),
  details: v.optional(remoteDetails)
})
export type RemoteInfo = v.InferOutput<typeof remoteInfo>
/** Die Antwort auf einen Entzug, der gilt, aber nicht gespeichert ist. */
export const remoteUnsaved = v.strictObject({ ...remoteStock, reason: withdrawal })
export type RemoteUnsaved = v.InferOutput<typeof remoteUnsaved>
