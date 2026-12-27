import { describe, it, expect } from 'vitest'
import { handoffSections, messageExcerpt, listExcerpts } from '@src/renderer/src/preview/markdown-message'

describe('Übergabeabschnitte', () => {
  it('erhält Reihenfolge, Vorspann und Code mit scheinbaren Zwischenüberschriften', () => {
    const sections = handoffSections('Vorspann\n## Ziel\nPrüfen\n~~~md\n## kein Abschnitt\n~~~\n## Quelle\nQuelle.md')
    expect(sections.map((s) => s.title)).toEqual(['', 'Ziel', 'Quelle'])
    expect(sections[0]?.body).toBe('Vorspann')
    expect(sections[1]?.body).toContain('## kein Abschnitt')
    expect(sections[2]?.body).toBe('Quelle.md')
  })
  it('erhält die unveränderte Markdown-Ansicht als Rückfall', () => {
    expect(handoffSections('Nur **Markdown**')).toEqual([{ title: '', body: 'Nur **Markdown**' }])
  })
})

it('kürzt Auszüge nur vor ganzen Emoji, auch schon beim Lesen der ersten 256 Zeichen', () => {
  const body = 'a'.repeat(89)
  for (const emoji of ['😀', '👩‍💻', '🇩🇪']) {
    expect(messageExcerpt(body + emoji, 'Bild')).toBe(body)
    expect(messageExcerpt(' '.repeat(254) + 'A' + emoji, 'Bild')).toBe('A')
  }
})

it('liest lange Listen als Klartext und aktualisiert geänderte Zeilen und Bildbeschriftungen', () => {
  const rows = Array.from({ length: 2000 }, (_, i) => ({ body: i + ' **Quelle** `__init__.py` ![](a.png)' }))
  const excerpt = listExcerpts()
  const read = () => rows.map((row) => excerpt(row, row.body, 'Bild'))
  const first = read()
  expect(first[1999]).toBe('1999 Quelle __init__.py Bild')
  expect(read()).toEqual(first)
  const row = rows[0]!
  expect(excerpt(row, row.body, 'Image')).toBe('0 Quelle __init__.py Image')
  expect(excerpt(row, '**Neu**', 'Image')).toBe('Neu')
})

it('behält Text hinter einem angefangenen <img und lässt das Bild selbst weg', () => {
  expect(messageExcerpt('Bitte <img kaputt prüfen und danach löschen', 'Bild')).toBe(
    'Bitte <img kaputt prüfen und danach löschen'
  )
  expect(messageExcerpt('Vor <img src="a.png"> nach', 'Bild')).toBe('Vor Bild nach')
  expect(messageExcerpt('Vor <img src="' + 'a'.repeat(400), 'Bild')).toBe('Vor Bild')
})

it('liest auch einen kaputten Titel mit vielen <img sofort', () => {
  const started = performance.now()
  handoffSections('## <img' + ' '.repeat(60_000) + '\nText\n## ' + '<img '.repeat(12_000) + '\nText', 'Bild')
  expect(performance.now() - started).toBeLessThan(1500)
})
