/** Der Generic-Provider liest über HTTP, einschließlich der Bereiche für den Differenz-Download. */
import { createHash } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, onTestFinished } from 'vitest'
import { parse, stringify } from 'yaml'
import { startFeed } from '../../e2e/updates/feed.mjs'
import { packageFileName } from '../../../scripts/lib/ci-package.mjs'
import { copyUpdateFiles } from '../../../scripts/lib/update-files.mjs'

const bytes = Buffer.from([1, 2, 3, 0, 0, 0, 2])
const sha512 = createHash('sha512').update(bytes).digest('base64')

function fixture(platform: 'win32' | 'linux') {
  const version = '1.0.0'
  const source = mkdtempSync(join(tmpdir(), 'minimap-feed-source-'))
  const target = mkdtempSync(join(tmpdir(), 'minimap-feed-'))
  onTestFinished(() => {
    for (const dir of [source, target]) rmSync(dir, { recursive: true, force: true })
  })
  const name = packageFileName(platform, version, 'abc1234')
  const manifest = platform === 'linux' ? 'latest-linux.yml' : 'latest.yml'
  const file = {
    url: name,
    size: bytes.length,
    sha512,
    ...(platform === 'linux' && { blockMapSize: 2 })
  }
  const raw = stringify({ version, files: [file], path: name, sha512 })
  writeFileSync(join(source, manifest), raw)
  writeFileSync(join(target, name), bytes)
  if (platform === 'win32') writeFileSync(join(source, name + '.blockmap'), 'map')
  copyUpdateFiles(source, target, platform, version, name)
  return { target, name, manifest, raw }
}

describe('Lokaler Update-Feed', () => {
  it.each(['win32', 'linux'] as const)(
    'liefert die Originale und verfälscht nur auf Wunsch alle Prüfsummen (%s)',
    async (platform) => {
      const { target, name, manifest, raw } = fixture(platform)
      const feed = await startFeed()
      try {
        expect(feed.url).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/$/)
        feed.serve(target, false)
        expect(feed.requests()).toBe(0)
        const metadata = await fetch(feed.url + manifest + '?noCache=1')
        expect(await metadata.text()).toBe(raw)
        const head = await fetch(feed.url + name, { method: 'HEAD' })
        expect(head.status).toBe(200)
        expect(head.headers.get('accept-ranges')).toBe('bytes')
        expect(head.headers.get('content-length')).toBe(String(bytes.length))
        expect(await head.text()).toBe('')
        expect(feed.requests()).toBe(2)
        if (platform === 'win32') expect(await (await fetch(feed.url + name + '.blockmap')).text()).toBe('map')
        feed.serve(target, true)
        const data = parse(await (await fetch(feed.url + manifest)).text())
        expect(data.sha512).not.toBe(sha512)
        expect(data.files[0].sha512).toBe(data.sha512)
        expect(Buffer.from(data.sha512, 'base64')).toHaveLength(64)
        if (platform === 'linux') {
          const map = await fetch(feed.url + name, { headers: { range: 'bytes=-6' } })
          expect(Buffer.from(await map.arrayBuffer())).toEqual(bytes.subarray(1))
        }
        expect(feed.downloads()).toBe(0)
        const download = await fetch(feed.url + name)
        expect(Buffer.from(await download.arrayBuffer())).toEqual(bytes)
        expect(feed.downloads()).toBe(1)
        expect(readFileSync(join(target, manifest), 'utf8')).toBe(raw)
        feed.serve(target, false)
        expect(await (await fetch(feed.url + manifest)).text()).toBe(raw)
      } finally {
        await feed.close()
      }
    }
  )

  it('liefert einzelne Bereiche inklusive Endbyte und lehnt ungültige Bereiche ab', async () => {
    const { target, name } = fixture('linux')
    const feed = await startFeed()
    try {
      feed.serve(target, false)
      const get = (range: string) => fetch(feed.url + name, { headers: { range } })
      for (const [range, start, end] of [
        ['1-3', 1, 3],
        ['3-', 3, 6],
        ['-4', 3, 6],
        ['5-21', 5, 6]
      ] as const) {
        const response = await get('bytes=' + range)
        expect(response.status).toBe(206)
        expect(response.headers.get('content-range')).toBe(`bytes ${start}-${end}/7`)
        expect(response.headers.get('content-length')).toBe(String(end - start + 1))
        expect(Buffer.from(await response.arrayBuffer())).toEqual(bytes.subarray(start, end + 1))
      }
      expect(feed.downloads()).toBe(0)
      expect(Buffer.from(await (await get('bytes=0-0')).arrayBuffer())).toEqual(bytes.subarray(0, 1))
      for (const range of ['7-', '5-2', '-0', '0-1,4-6']) {
        const response = await get('bytes=' + range)
        expect(response.status).toBe(416)
        expect(response.headers.get('content-range')).toBe('bytes */7')
      }
      expect(feed.downloads()).toBe(1)
    } finally {
      await feed.close()
    }
  })

  it('veröffentlicht nur die Dateien des gewählten Manifests', async () => {
    const win = fixture('win32')
    const linux = fixture('linux')
    writeFileSync(join(win.target, 'extra.exe'), bytes)
    const feed = await startFeed()
    try {
      feed.serve(win.target, false)
      for (const path of ['extra.exe', '..%2fextra.exe', 'latest-linux.yml']) {
        expect((await fetch(feed.url + path)).status).toBe(404)
      }
      expect((await fetch(feed.url + win.name, { method: 'POST' })).status).toBe(405)
      feed.serve(linux.target, false)
      expect((await fetch(feed.url + win.name)).status).toBe(404)
      expect(feed.requests()).toBe(5)
      expect(feed.downloads()).toBe(0)
    } finally {
      await feed.close()
    }
  })
})

it('trennt eine begonnene Paketübertragung und erlaubt eine vollständige Wiederholung', async () => {
  const { target, name, manifest } = fixture('win32')
  const feed = await startFeed()
  try {
    feed.serve(target, false, true)
    await (await fetch(feed.url + manifest)).text()
    expect(feed.manifests()).toBe(1)
    await expect(fetch(feed.url + name).then((response) => response.arrayBuffer())).rejects.toThrow()
    expect(feed.interruptions()).toBe(1)
    expect(feed.downloads()).toBe(1)
    feed.serve(target, false)
    expect(Buffer.from(await (await fetch(feed.url + name)).arrayBuffer())).toEqual(bytes)
    expect(feed.downloads()).toBe(2)
  } finally {
    await feed.close()
  }
})
