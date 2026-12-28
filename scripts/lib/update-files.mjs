/** Die Dateien eines Release-Baus. Der signierbare Feed bleibt nach dem Bau bytegenau erhalten. */
import { createHash } from 'node:crypto'
import { copyFileSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'yaml'
import * as v from 'valibot'

const feeds = new Map([
  ['win32', 'latest.yml'],
  ['darwin', 'latest-mac.yml'],
  ['linux', 'latest-linux.yml']
])
const manifest = v.object({
  version: v.string(),
  files: v.strictTuple([
    v.object({
      url: v.string(),
      sha512: v.string(),
      size: v.number(),
      blockMapSize: v.optional(v.number())
    })
  ])
})

/** Ein bereits umbenanntes Paket würde die URL im Manifest ungültig machen. */
export function copyUpdateFiles(source, target, platform, version, name) {
  const feed = feeds.get(platform)
  if (!feed) throw new Error('Unbekanntes System für den Update-Feed')
  const path = join(source, feed)
  const data = v.parse(manifest, parse(readFileSync(path, 'utf8')))
  const [file] = data.files
  if (data.version !== version || file.url !== name) throw new Error(`${feed} nennt eine andere Version oder Datei`)
  const bytes = readFileSync(join(target, name))
  if (file.size !== bytes.length || file.sha512 !== createHash('sha512').update(bytes).digest('base64'))
    throw new Error(`${feed} passt nicht zum abgelegten Paket`)
  if (platform === 'linux') {
    // AppImage trägt die Blockmap am Ende, gefolgt von ihrer Länge (4 Bytes, Big Endian).
    if (
      !file.blockMapSize ||
      file.blockMapSize > bytes.length - 4 ||
      bytes.readUInt32BE(bytes.length - 4) !== file.blockMapSize
    )
      throw new Error('Die eingebettete Blockmap des AppImage fehlt oder stimmt nicht')
  } else {
    const map = name + '.blockmap'
    const blockmap = statSync(join(source, map))
    if (!blockmap.isFile() || !blockmap.size) throw new Error(`Ungültige Blockmap ${map}`)
    copyFileSync(join(source, map), join(target, map))
  }
  copyFileSync(path, join(target, feed))
}
