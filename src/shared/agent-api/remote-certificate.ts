/**
 * Das Zertifikat von Remote Control, soweit Kern und Fenster darüber reden (agenten-zugriff/63, E188): sein Fingerabdruck
 * und ein Wechsel, den der Besitzer noch bestätigen muss. Rein: kein Node, kein Electron.
 */
import * as v from 'valibot'

/** SHA-256 des Zertifikats, wie Browser und Node ihn schreiben: 32 Paare in Großbuchstaben, mit Doppelpunkten. */
export const fingerprintSchema = v.pipe(v.string(), v.regex(/^[0-9A-F]{2}(:[0-9A-F]{2}){31}$/))

/** Ein Zertifikat, mit dem der Server erst nach der Bestätigung des Besitzers startet. */
export const certificateChangeSchema = v.strictObject({
  fingerprint: fingerprintSchema,
  /** Hinterlegt als `cert.pem`, nicht von Minimap erzeugt. */
  custom: v.boolean(),
  /** Womit Remote Control zuletzt lief; fehlt, wenn das nicht zu lesen ist. */
  known: v.optional(fingerprintSchema)
})
export type CertificateChange = v.InferOutput<typeof certificateChangeSchema>
