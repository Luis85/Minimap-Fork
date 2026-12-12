import { describe, expect, it } from 'vitest'
import { devUrlSource, isSourcePath, sourceUrl } from '@src/shared/studio/source'
import { isStudioId, studioId } from '@src/shared/studio/ids'
import { areaOfSource, clickdummyAt, unsetClickdummies } from '@src/shared/studio/clickdummy'
import { fileSourceRoot } from '@src/shared/studio/source-root'

describe('Dev-URL als Quelle', () => {
  it('speichert nur Loopback-Herkunft und Route', () => {
    expect(devUrlSource('http://localhost:5174/kunden')).toEqual({
      kind: 'url',
      origin: 'http://localhost:5174',
      route: '/kunden'
    })
    expect(devUrlSource(' http://127.0.0.1:3000 ')).toEqual({
      kind: 'url',
      origin: 'http://127.0.0.1:3000',
      route: '/'
    })
    expect(devUrlSource('http://[::1]:8080/a/b')).toMatchObject({ origin: 'http://[::1]:8080', route: '/a/b' })
  })

  it('weist alles andere ab, statt es zu bereinigen', () => {
    expect(devUrlSource('http://localhost:5174/kunden?token=1')).toEqual({ reason: 'query' })
    expect(devUrlSource('http://localhost:5174/kunden#teil')).toEqual({ reason: 'query' })
    expect(devUrlSource('http://localhost:5174/kunden?')).toEqual({ reason: 'query' })
    expect(devUrlSource('http://localhost.evil.com/')).toEqual({ reason: 'not-loopback' })
    expect(devUrlSource('http://example.com/')).toEqual({ reason: 'not-loopback' })
    expect(devUrlSource('http://192.168.0.2:5173/')).toEqual({ reason: 'not-loopback' })
    expect(devUrlSource('http://ich:geheim@localhost:5173/')).toEqual({ reason: 'credentials' })
    expect(devUrlSource('file:///C:/a.html')).toEqual({ reason: 'invalid' })
    expect(devUrlSource('localhost:5173')).toEqual({ reason: 'invalid' })
    expect(devUrlSource('')).toEqual({ reason: 'invalid' })
  })

  it('setzt Herkunft und Route wieder zur Adresse zusammen', () => {
    expect(sourceUrl({ kind: 'url', origin: 'http://localhost:5173', route: '/kunden' })).toBe(
      'http://localhost:5173/kunden'
    )
  })
})

describe('Dateiquelle', () => {
  it('nimmt nur relative Pfade mit / ohne ..', () => {
    expect(isSourcePath('.scratch/a/prototype/b/clickdummy.html')).toBe(true)
    expect(isSourcePath('../a.html')).toBe(false)
    expect(isSourcePath('a/../b.html')).toBe(false)
    expect(isSourcePath('/a.html')).toBe(false)
    expect(isSourcePath('C:/a.html')).toBe(false)
    expect(isSourcePath('a\\b.html')).toBe(false)
  })
})

describe('IDs der Ablage (S7)', () => {
  it('besteht aus Präfix, 10 Zeichen Zeit und 8 Zeichen Zufall', () => {
    const id = studioId('pr', Date.UTC(2026, 11, 10, 8, 30), new Uint8Array([1, 2, 3, 4, 5]))
    expect(id).toMatch(/^pr-[0-9a-hjkmnp-tv-z]{18}$/)
    expect(isStudioId('pr', id)).toBe(true)
    expect(isStudioId('an', id)).toBe(false)
  })

  it('sortiert nach Zeit', () => {
    const random = new Uint8Array([255, 255, 255, 255, 255])
    const early = studioId('pr', 1_000, random)
    const late = studioId('pr', 2_000, new Uint8Array(5))
    expect(early < late).toBe(true)
  })

  it('erkennt die IDs der Beispieldateien', () => {
    expect(isStudioId('pr', 'pr-01m9fh5nt0garhjtdh')).toBe(true)
    // Crockford ohne i, l, o, u.
    expect(isStudioId('pr', 'pr-01m9fh5nt0garhjtdi')).toBe(false)
  })
})

describe('Clickdummies (Q7)', () => {
  it('erkennt die Konvention .scratch/<bereich>/prototype/<thema>/clickdummy.html', () => {
    expect(clickdummyAt('.scratch/kunden/prototype/liste/clickdummy.html')).toEqual({
      path: '.scratch/kunden/prototype/liste/clickdummy.html',
      area: 'kunden',
      topic: 'liste'
    })
    expect(clickdummyAt('.scratch/kunden/prototype/liste/andere.html')).toBeUndefined()
    expect(clickdummyAt('.scratch/kunden/prototype/clickdummy.html')).toBeUndefined()
    expect(clickdummyAt('docs/kunden/prototype/liste/clickdummy.html')).toBeUndefined()
  })

  it('zeigt nur Clickdummies ohne Prototyp als nicht eingerichtet', () => {
    const a = clickdummyAt('.scratch/a/prototype/x/clickdummy.html')!
    const b = clickdummyAt('.scratch/b/prototype/y/clickdummy.html')!
    expect(unsetClickdummies([b, a], [{ source: { kind: 'file', path: a.path } }, { source: null }])).toEqual([b])
  })

  it('nennt den Bereich einer Dateiquelle', () => {
    expect(areaOfSource({ kind: 'file', path: '.scratch/kunden/prototype/x/clickdummy.html' })).toBe('kunden')
    expect(areaOfSource({ kind: 'url', origin: 'http://localhost:1', route: '/' })).toBeUndefined()
    expect(areaOfSource(null)).toBeUndefined()
  })
})

describe('Dateiquelle gegen den Arbeitsordner der Session (S12)', () => {
  it('nimmt den Worktree der Session', () => {
    expect(fileSourceRoot('C:\\p', { worktree: 'C:\\wt\\kunden' })).toEqual({
      root: 'C:\\wt\\kunden',
      where: 'session'
    })
  })

  it('nimmt sonst den Ordner des Fensters, auch bei einer Session im Unterordner', () => {
    expect(fileSourceRoot('C:\\p', undefined)).toEqual({ root: 'C:\\p', where: 'window' })
    expect(fileSourceRoot('C:\\p', {})).toEqual({ root: 'C:\\p', where: 'window' })
    expect(fileSourceRoot('C:\\p', { worktree: 'C:\\wt\\alt', worktreeRemoved: true })).toEqual({
      root: 'C:\\p',
      where: 'window'
    })
  })
})
