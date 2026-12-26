/**
 * Die Datei der gekoppelten Geräte (agenten-zugriff/59, Port `DeviceFile`): JSON in den Nutzerdaten, geschrieben über
 * `../private-file.ts`, also 0600 im Ordner 0700. Unter Windows gilt die Zugriffsliste, die sie vom Profilordner erbt.
 * Eine kaputte Datei behält beim nächsten Schreiben als `….corrupt-<Zeit>` ihren Inhalt.
 *
 * Der Bestand bis zum Umzug lag je Profil in `~/.minimap-remote/<Prüfwert>.json`. Seine Sicherung heißt nach ihrem Inhalt:
 * Ein zweiter Versuch legt keine zweite an, und ein Bestand, den ein älterer Build später anlegt, überschreibt sie nicht.
 */
import { readdir, readFile, rename, rm } from 'node:fs/promises'
import { basename, dirname, join } from 'node:path'
import * as v from 'valibot'
import { deviceHashSchema, deviceIdSchema } from '../../../shared/agent-api/devices'
import type { DeviceFile, StoredDevice } from '../../ports/devices'
import { sha256OfText } from '../node-hash'
import { tightenPrivateFile, writePrivateFile } from '../private-file'

const VERSION = 1

const time = v.pipe(v.number(), v.safeInteger(), v.minValue(0))
const fileSchema = v.pipe(
  v.string(),
  v.parseJson(),
  v.object({ version: v.pipe(v.number(), v.integer(), v.minValue(VERSION)), devices: v.optional(v.unknown()) })
)
const entrySchema = v.object({
  id: deviceIdSchema,
  name: v.pipe(v.string(), v.maxLength(60)),
  hash: deviceHashSchema,
  pairedAt: time,
  until: time,
  control: v.boolean(),
  start: v.boolean()
})

type Content = { devices: readonly StoredDevice[] } | { reason: 'missing' | 'io' | 'broken' | 'newer' }

function parsed(text: string): Content {
  const file = v.safeParse(fileSchema, text)
  if (!file.success) return { reason: 'broken' }
  const { version, devices } = file.output
  if (version > VERSION) return { reason: 'newer' }
  if (!Array.isArray(devices)) return { reason: 'broken' }
  return {
    devices: devices.flatMap((entry: unknown) => {
      const one = v.safeParse(entrySchema, entry)
      return one.success ? [one.output] : []
    })
  }
}

/** Der Text einer Datei; `undefined`, wenn es sie nicht gibt. */
async function textOf(file: string): Promise<string | undefined | { reason: 'io' }> {
  try {
    return await readFile(file, 'utf8')
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === 'ENOENT' ? undefined : { reason: 'io' }
  }
}

async function contentOf(file: string): Promise<Content> {
  const text = await textOf(file)
  if (text === undefined) return { reason: 'missing' }
  return typeof text === 'string' ? parsed(text) : text
}

const succeeded = (work: Promise<unknown>): Promise<boolean> =>
  work.then(
    () => true,
    () => false
  )

/** Macht Platz für eine neue Datei; `false`, wenn die alte stehen bleiben muss. */
async function makeWay(file: string): Promise<boolean> {
  const content = await contentOf(file)
  if (!('reason' in content) || content.reason === 'missing') return true
  if (content.reason !== 'broken') return false
  return succeeded(rename(file, `${file}.corrupt-${new Date().toISOString().replace(/[:.]/g, '-')}`))
}

/** `file` ist der Bestand im Profil, `old` der von vor dem Umzug. */
export function nodeDeviceFile(file: string, old: string): DeviceFile {
  const folder = dirname(file)
  const backupPrefix = `${basename(file, '.json')}-before-profile-`
  const hasBackup = async (): Promise<boolean> =>
    (await readdir(folder).catch(() => [])).some((name) => name.startsWith(backupPrefix))
  return {
    async read() {
      const content = await contentOf(file)
      if (!('reason' in content)) {
        await tightenPrivateFile(file)
        return content.devices
      }
      if (content.reason === 'missing') return []
      return { reason: content.reason === 'broken' ? 'broken' : 'unreadable' }
    },
    async write(entries) {
      const text = JSON.stringify({ version: VERSION, devices: entries }, null, 2) + '\n'
      return (await makeWay(file)) && (await writePrivateFile(file, text)) ? { ok: true } : { reason: 'write-failed' }
    },
    async moveOld() {
      const text = await textOf(old)
      if (text === undefined) return (await hasBackup()) ? 'earlier' : 'none'
      if (typeof text !== 'string') return 'failed'
      const backup = join(folder, `${backupPrefix}${sha256OfText(text).slice(0, 12)}.json`)
      return (await writePrivateFile(backup, text)) && (await succeeded(rm(old))) ? 'now' : 'failed'
    }
  }
}
