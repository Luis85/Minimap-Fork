/**
 * Anwendungsfall „Gekoppelte Geräte verwalten“ (agenten-zugriff/59, A23, E149): `devices.set-rights` gibt oder entzieht
 * einem Gerät von Remote Control ein Recht, `devices.revoke` entfernt es, `devices.revoke-all` entfernt alle.
 * `devices.accept-certificate` übernimmt ein Zertifikat, das dieses Profil nicht kannte (agenten-zugriff/63).
 * `devices.activity` zeigt den letzten Besuch und die letzte erfolgreiche Handlung (agenten-zugriff/62). Alle
 * löst nur der Mensch am Fenster aus, auch auf der Startseite und während Remote Control aus ist: Ein Gerät gehört zum
 * Profil, nicht zu einem Ordner (E148). Rein.
 */
import * as v from 'valibot'
import { defineOperation } from '../define-operation'
import { DEVICE_HISTORY_LIMIT, deviceAction, deviceIdSchema } from '../devices'
import { fingerprintSchema } from '../remote-certificate'

/** Vorgaben für die schreibenden Operationen. */
const management = {
  useCase: 'manage-paired-devices',
  access: 'control',
  effect: 'write',
  needsApp: true,
  callers: 'human',
  wholeProfile: true
} as const

const done = v.strictObject({})
const FOR_THE_HUMAN = 'For the human only, in the Minimap window: '
const STILL_STORED = 'write-failed: it applies, but could not be stored; it ends with the next restart.'

export const devicesSetRights = defineOperation({
  ...management,
  id: 'devices.set-rights',
  input: v.strictObject({
    device: deviceIdSchema,
    control: v.optional(v.boolean()),
    start: v.optional(v.boolean())
  }),
  output: done,
  reasons: { 'not-found': 'absent', 'not-recorded': 'other', 'not-saved': 'other', 'write-failed': 'other' },
  description:
    `${FOR_THE_HUMAN}gives a paired phone of Remote Control a right or takes it away: "control" (answer approvals, type ` +
    'into a terminal) and "start" (start sessions). A right that is left out stays. not-found: no such device. ' +
    'not-recorded: the journal of access grants cannot be written, the right was not given. not-saved: the right ' +
    `could not be stored and was not given. ${STILL_STORED}`
})

export const devicesRevoke = defineOperation({
  ...management,
  id: 'devices.revoke',
  input: v.strictObject({ device: deviceIdSchema }),
  output: done,
  reasons: { 'not-found': 'absent', 'write-failed': 'other' },
  description:
    `${FOR_THE_HUMAN}removes a paired phone of Remote Control; its token and its open streams end at once. ` +
    `not-found: no such device. ${STILL_STORED}`
})

export const devicesRevokeAll = defineOperation({
  ...management,
  id: 'devices.revoke-all',
  input: v.strictObject({}),
  output: done,
  reasons: { 'write-failed': 'other' },
  description: `${FOR_THE_HUMAN}removes every paired phone of Remote Control. ${STILL_STORED}`
})

export const devicesAcceptCertificate = defineOperation({
  ...management,
  id: 'devices.accept-certificate',
  input: v.strictObject({ fingerprint: fingerprintSchema }),
  output: done,
  reasons: { 'not-found': 'absent', 'not-recorded': 'other', 'not-saved': 'other' },
  description:
    `${FOR_THE_HUMAN}accepts the certificate Remote Control wants to start with, after it changed without Minimap ` +
    'renewing it. fingerprint: its SHA-256 as shown in the window. not-found: this certificate is not waiting for ' +
    'approval. not-recorded: the journal of access grants cannot be written. not-saved: the fingerprint could not be ' +
    'stored. In all three cases nothing was accepted.'
})

const timestamp = v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(8_640_000_000_000_000))

export const devicesActivity = defineOperation({
  ...management,
  id: 'devices.activity',
  access: 'see',
  effect: 'read',
  input: v.strictObject({ id: deviceIdSchema }),
  output: v.strictObject({
    seen: v.optional(timestamp),
    acted: v.optional(timestamp),
    unavailable: v.optional(v.boolean()),
    actions: v.optional(v.pipe(v.array(deviceAction), v.maxLength(DEVICE_HISTORY_LIMIT)))
  }),
  reasons: { 'not-loaded': 'other' },
  description:
    `${FOR_THE_HUMAN}shows when this device last connected ("seen") and last acted successfully ("acted"), ` +
    'in milliseconds since the Unix epoch. Missing times have not been recorded. not-loaded: no device journal. ' +
    'actions lists recent actions, newest first. unavailable indicates recording failed.'
})
