import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { RECENT_FOLDERS, listRecentItems, rememberRecentItem } from '@src/main/environment/recent-items'
import { createAppData } from '@src/main/adapters/app-data'
import type { AppData } from '@src/main/ports/app-data'
import { absolutePath } from '@src/shared/brands'
import { RECENT_PER_KIND } from '@src/shared/recent-items'

let folder: string
let file: string
let data: AppData
const here = absolutePath('/projekte/minimap')
const there = absolutePath('/projekte/anderes')

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'minimap-recent-items-'))
  file = join(folder, 'recent-items.json')
  data = createAppData((name) => join(folder, name))
})

afterEach(() => rmSync(folder, { recursive: true, force: true }))

describe('listRecentItems', () => {
  it('ist ohne Datei und bei kaputtem Inhalt leer', () => {
    expect(listRecentItems(data, here)).toEqual([])
    writeFileSync(file, '{ kein json')
    expect(listRecentItems(data, here)).toEqual([])
  })

  it('übergeht fremde Einträge und nennt das Neueste zuerst', () => {
    writeFileSync(
      file,
      JSON.stringify({
        [here]: [
          { kind: 'file', id: 'a.md', openedAt: 1 },
          { kind: 'person', id: 'x', openedAt: 5 },
          { kind: 'ticket', openedAt: 4 },
          { kind: 'session', id: 's1', openedAt: 3 }
        ],
        [there]: 'kaputt'
      })
    )
    expect(listRecentItems(data, here)).toEqual([
      { kind: 'session', id: 's1', openedAt: 3 },
      { kind: 'file', id: 'a.md', openedAt: 1 }
    ])
    expect(listRecentItems(data, there)).toEqual([])
  })
})

describe('rememberRecentItem', () => {
  it('führt die Liste je Ordner, ohne Doppel, das Neueste zuerst', () => {
    rememberRecentItem(data, here, { kind: 'file', id: 'a.md' }, 1)
    rememberRecentItem(data, here, { kind: 'ticket', id: '.scratch/suche/issues/05.md' }, 2)
    rememberRecentItem(data, there, { kind: 'file', id: 'b.md' }, 3)
    rememberRecentItem(data, here, { kind: 'file', id: 'a.md' }, 4)
    expect(listRecentItems(data, here)).toEqual([
      { kind: 'file', id: 'a.md', openedAt: 4 },
      { kind: 'ticket', id: '.scratch/suche/issues/05.md', openedAt: 2 }
    ])
    expect(listRecentItems(data, there)).toEqual([{ kind: 'file', id: 'b.md', openedAt: 3 }])
  })

  it('begrenzt je Art und die Zahl der Ordner', () => {
    for (let index = 0; index < RECENT_PER_KIND + 3; index++) {
      rememberRecentItem(data, here, { kind: 'file', id: `${index}.md` }, index)
    }
    expect(listRecentItems(data, here)).toHaveLength(RECENT_PER_KIND)
    expect(listRecentItems(data, here)[0]?.id).toBe(`${RECENT_PER_KIND + 2}.md`)
    for (let index = 0; index < RECENT_FOLDERS + 2; index++) {
      rememberRecentItem(data, absolutePath(`/ordner/${index}`), { kind: 'action', id: 'save' }, 100 + index)
    }
    const stored = JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>
    expect(Object.keys(stored).filter((key) => key !== 'version')).toHaveLength(RECENT_FOLDERS)
    expect(listRecentItems(data, here)).toEqual([])
    expect(listRecentItems(data, absolutePath(`/ordner/${RECENT_FOLDERS + 1}`))).toHaveLength(1)
  })
})
