// Ticket 24 (sicherheit.md): Das HTML des Exports ist eigenständig, ohne Skript und ohne fremde Ressource, maskiert
// jeden Text des Agenten, kennzeichnet aktiven Inhalt, nennt die Grenzen ohne App und trägt die Kennung des Stands,
// die auch JSON hat.
import { describe, expect, it } from 'vitest'
import { exportDocumentOf, NOTHING_PRIVATE } from '@src/shared/interactions/export/document'
import { EXPORT_CSP, exportHtml, exportWordsOf } from '@src/shared/interactions/export/html'
import { interactionExport as exportCatalog } from '@src/shared/i18n/de/interaction-export'
import { interactions } from '@src/shared/i18n/de/interactions'
import { opened, T0 } from '../interactions.testutil'

const words = exportWordsOf(exportCatalog, interactions)

const hostile = {
  requestKey: 'k1',
  title: '<script>alert(1)</script>',
  content: {
    type: 'choice',
    question: '<img src=x onerror=alert(1)> "quoted"',
    options: [
      { id: 'a', label: '<a href="https://example.com">A</a>' },
      { id: 'b', label: 'B & C' }
    ]
  }
}

function documentOf(args: Record<string, unknown>) {
  const interaction = opened(args)
  return exportDocumentOf({
    interaction,
    stored: {
      version: 1,
      content: interaction.content,
      ...(interaction.title && { title: interaction.title }),
      savedAt: T0
    },
    view: undefined,
    selection: NOTHING_PRIVATE,
    exportedAt: T0 + 5
  })
}

describe('HTML des Exports (Ticket 24)', () => {
  it('maskiert jeden Text und enthält weder Skript noch Ereignisattribut noch fremde Adresse', () => {
    const html = exportHtml(documentOf(hostile), words)
    const tags = html.match(/<[^>]*>/g) ?? []
    const names = new Set(tags.map((tag) => /^<\/?([a-z0-9!]+)/i.exec(tag)?.[1]?.toLowerCase()))
    expect(
      [...names].filter((name) =>
        ['script', 'img', 'a', 'iframe', 'link', 'object', 'embed', 'form'].includes(name ?? '')
      )
    ).toEqual([])
    expect(tags.filter((tag) => /\son\w+=|\shref=|\ssrc=/i.test(tag))).toEqual([])
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
    expect(html).toContain('B &amp; C')
    expect(html).toContain('&quot;quoted&quot;')
  })

  it('sperrt per CSP Skripte, Verbindungen, Rahmen und Formulare', () => {
    const html = exportHtml(documentOf(hostile), words)
    expect(html).toContain(`<meta http-equiv="Content-Security-Policy" content="${EXPORT_CSP}">`)
    expect(EXPORT_CSP).toMatch(/^default-src 'none';/)
    expect(EXPORT_CSP).not.toMatch(/script-src|connect-src|unsafe-eval/)
  })

  it('trägt die Kennung des Stands, die das JSON aus denselben Feldern hat', () => {
    const document = documentOf(hostile)
    const html = exportHtml(document, words)
    expect(document.stand).toBe('i7/v1')
    expect(html).toContain('<meta name="minimap-interaction-export" content="i7/v1">')
  })

  it('nennt Status als Wort, Version und die Grenzen ohne App', () => {
    const html = exportHtml(documentOf(hostile), words)
    expect(html).toContain('Offen · Version 1')
    expect(html).toContain('<h2>Ohne App</h2><ul class="limits"><li>Statische Ansicht</li></ul>')
  })

  it('nennt eine frühere Fassung so statt mit dem Statuswort der gezeigten', () => {
    const html = exportHtml({ ...documentOf(hostile), current: false }, words)
    expect(html).toContain('Frühere Version · Version 1')
    expect(html).not.toContain('Offen ·')
  })

  it('kennzeichnet aktiven Inhalt einer Custom-Seite und nimmt ihren Code nicht mit', () => {
    const document = {
      ...documentOf(hostile),
      contentType: 'custom',
      content: { type: 'custom', question: { id: 'q', options: [] } },
      active: 'embedded_code' as const,
      limits: ['static_view' as const, 'no_script' as const]
    }
    const html = exportHtml(document, words)
    expect(html).toContain('<p class="active"><strong>Aktiver Inhalt</strong> · Code nicht enthalten</p>')
    expect(html).toContain('<li>Ohne Skripte</li>')
  })
})
