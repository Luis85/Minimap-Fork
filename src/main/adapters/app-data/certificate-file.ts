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
  v.looseObject({ version: v.pipe(v.number(), v.integer(), v.minValue(VERSION)) })
)
/** Der Inhalt dieser Fassung: der bekannte Fingerabdruck, ein angekündigter oder beide. */
const contentSchema = v.object({ fingerprint: v.optional(fingerprintSchema), pending: v.optional(fingerprintSchema) })

type Content = Exclude<Awaited<ReturnType<CertificateFile['read']>>, { reason: string }>

function parsed(text: string): Content | { reason: 'broken' | 'newer' } {
  const file = v.safeParse(fileSchema, text)
  if (!file.success) return { reason: 'broken' }
  if (file.output.version > VERSION) return { reason: 'newer' }
  const content = v.safeParse(contentSchema, file.output)
  if (!content.success) return { reason: 'broken' }
  const { fingerprint, pending } = content.output
  if (fingerprint === undefined && pending === undefined) return { reason: 'broken' }
  return { fingerprint, ...(pending !== undefined && { pending }) }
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
    async write(fingerprint, pending) {
      const text = JSON.stringify({ version: VERSION, fingerprint, pending }, null, 2) + '\n'
      const written = (await makeWay(file, await contentOf(file, parsed))) && (await writePrivateFile(file, text))
      return written ? { ok: true } : { reason: 'write-failed' }
    }
  }
}
