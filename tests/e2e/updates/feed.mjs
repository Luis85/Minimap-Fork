/** Lokaler Generic-Provider für den E2E-Test. Nur die im Manifest benannten Pakete sind erreichbar. */
import { once } from 'node:events'
import { createReadStream, readFileSync, readdirSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { join } from 'node:path'
import { pipeline } from 'node:stream'
import { parse, stringify } from 'yaml'

function routes(folder, broken) {
  const files = new Set(
    readdirSync(folder, { withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => entry.name)
  )
  const paths = new Map()
  function add(name, blockMapSize) {
    if (!files.has(name)) throw new Error(`Update-Datei fehlt: ${name}`)
    const path = join(folder, name)
    const size = statSync(path).size
    // Im AppImage folgen auf die Nutzdaten die Blockmap und vier Bytes mit ihrer Länge.
    const trailer = name.endsWith('.AppImage') && blockMapSize ? blockMapSize + 4 : 0
    const payloadSize = name.endsWith('.blockmap') ? 0 : size - trailer
    paths.set('/' + name, { path, size, payloadSize })
  }
  for (const [feed, suffix] of Object.entries({ 'latest.yml': '.exe', 'latest-linux.yml': '.AppImage' })) {
    if (!files.has(feed)) continue
    const raw = readFileSync(join(folder, feed))
    // Gleiche Länge und gültiges Base64, damit erst die Prüfung des Downloads scheitert.
    const data = parse(raw.toString('utf8'), (key, value) =>
      broken && key === 'sha512' && typeof value === 'string'
        ? (value.startsWith('A') ? 'B' : 'A') + value.slice(1)
        : value
    )
    for (const { url, blockMapSize } of data.files) {
      if (!url.endsWith(suffix)) throw new Error(`Falsches Paket in ${feed}`)
      add(url, blockMapSize)
      if (suffix === '.exe') add(url + '.blockmap')
    }
    const bytes = broken ? Buffer.from(stringify(data)) : raw
    paths.set('/' + feed, { bytes, size: bytes.length, payloadSize: 0 })
  }
  if (!paths.size) throw new Error('Kein Update-Manifest gefunden')
  return paths
}

/** Ein einzelner Bereich je Abruf (useMultipleRangeRequest: false); das Ende zählt mit. */
function rangeOf(header, size) {
  if (!header) return { start: 0, end: size - 1 }
  const match = /^bytes=(\d*)-(\d*)$/i.exec(header)
  if (!match || (!match[1] && !match[2])) return
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]))
  const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1
  if (start <= end) return { start, end }
}

export async function startFeed(beforePackage = async () => {}) {
  let count = 0
  let downloads = 0
  let interruptions = 0
  let manifests = 0
  let interrupt = false
  let paths = new Map()
  const server = createServer(async (request, response) => {
    count++
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.writeHead(405, { Allow: 'GET, HEAD' }).end()
      return
    }
    const file = paths.get(request.url?.split('?')[0])
    if (!file) {
      response.writeHead(404).end()
      return
    }
    if (!file.bytes && request.method === 'GET') await beforePackage()
    const range = rangeOf(request.headers.range, file.size)
    response.setHeader('Accept-Ranges', 'bytes')
    response.setHeader('Cache-Control', 'no-store')
    if (!range) {
      response.writeHead(416, { 'Content-Range': `bytes */${file.size}` }).end()
      return
    }
    const { start, end } = range
    const download = request.method === 'GET' && start < file.payloadSize
    if (download) downloads++
    if (request.headers.range) {
      response.statusCode = 206
      response.setHeader('Content-Range', `bytes ${start}-${end}/${file.size}`)
    }
    response.setHeader('Content-Length', end - start + 1)
    response.setHeader('Content-Type', file.bytes ? 'application/yaml' : 'application/octet-stream')
    if (request.method === 'HEAD' || !file.size) response.end()
    else if (file.bytes) {
      manifests++
      response.end(file.bytes.subarray(start, end + 1))
    } else if (interrupt && download && end > start) {
      // Keine vollständige Antwort, auch beim Rückfall auf den ganzen Installer.
      // Die echte Länge bleibt angekündigt. Erst nach den ersten Nutzdaten die Verbindung trennen.
      const source = createReadStream(file.path, { start, end: start + Math.min(65535, Math.floor((end - start) / 2)) })
      source.on('error', () => response.destroy())
      source.once('data', (chunk) => {
        source.destroy()
        response.write(chunk, (error) => {
          if (!error) interruptions++
          response.destroy()
        })
      })
    } else
      pipeline(createReadStream(file.path, range), response, () => {
        /* pipeline schließt beide Seiten auch beim Abbruch des Downloads. */
      })
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const address = server.address()
  if (!address || typeof address === 'string') throw new Error('Keine lokale Adresse für den Update-Feed')
  return {
    url: `http://127.0.0.1:${address.port}/`,
    serve(folder, broken, cut = false) {
      interrupt = cut
      paths = routes(folder, broken)
    },
    requests: () => count,
    downloads: () => downloads,
    manifests: () => manifests,
    interruptions: () => interruptions,
    async close() {
      const closed = once(server, 'close')
      server.close()
      server.closeAllConnections()
      await closed
    }
  }
}
