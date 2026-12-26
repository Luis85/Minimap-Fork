/**
 * Die Datei mit dem Fingerabdruck des bekannten Zertifikats (agenten-zugriff/63, Port `CertificateFile`): JSON in den
 * Nutzerdaten neben dem Bestand der Geräte, geschrieben über `../private-file.ts`, also 0600 im Ordner 0700. Unter Windows
 * gilt die Zugriffsliste, die sie vom Profilordner erbt.
 */
import * as v from 'valibot'
import { fingerprintSchema } from '../../../shared/agent-api/remote-certificate'
import type { CertificateFile } from '../../ports/certificate-file'
import { tightenPrivateFile, writePrivateFile } from '../private-file'
import { contentOf, makeWay } from './kept-file'

const VERSION = 1

const fileSchema = v.pipe(
  v.string(),
  v.parseJson(),
  v.object({ version: v.pipe(v.number(), v.integer(), v.minValue(VERSION)), fingerprint: v.optional(v.unknown()) })
)

function parsed(text: string): { fingerprint: string } | { reason: 'broken' | 'newer' } {
  const file = v.safeParse(fileSchema, text)
  if (!file.success) return { reason: 'broken' }
  if (file.output.version > VERSION) return { reason: 'newer' }
  const fingerprint = v.safeParse(fingerprintSchema, file.output.fingerprint)
  return fingerprint.success ? { fingerprint: fingerprint.output } : { reason: 'broken' }
}

export function nodeCertificateFile(file: string): CertificateFile {
  return {
    async read() {
      const content = await contentOf(file, parsed)
      if (!('reason' in content)) {
        await tightenPrivateFile(file)
        return content
      }
      if (content.reason === 'missing') return { fingerprint: undefined }
      return { reason: content.reason === 'broken' ? 'broken' : 'unreadable' }
    },
    async write(fingerprint) {
      const text = JSON.stringify({ version: VERSION, fingerprint }, null, 2) + '\n'
      const written = (await makeWay(file, await contentOf(file, parsed))) && (await writePrivateFile(file, text))
      return written ? { ok: true } : { reason: 'write-failed' }
    }
  }
}
