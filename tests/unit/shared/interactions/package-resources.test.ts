// Die Verweise eines Pakets vor der Veröffentlichung (agent-driven-interactions/12, sicherheit.md „Pfade kanonisch auf
// Zugehörigkeit prüfen … Ausbruch aus dem Paket ausschließen“): fremde Ressourcen und Ausbrüche sperren, fehlende
// Dateien und ein fehlender Antwortweg ebenso; Gestaltungshinweise nicht.
import { describe, expect, it } from 'vitest'
import { checkAnswerPath, checkResources, TRIAL_WIDTHS } from '@src/shared/interactions/package-resources'

const encode = (text: string) => new TextEncoder().encode(text)
const pkg = (files: Record<string, string>) =>
  new Map(Object.entries(files).map(([path, text]) => [path, encode(text)]))
const VIEWPORT = '<meta name="viewport" content="width=device-width">'

describe('checkResources', () => {
  it('nimmt Dateien des eigenen Pakets, data:, blob:, Sprungmarken und freigegebene Kopien an', () => {
    const files = pkg({
      'index.html': `${VIEWPORT}<link href="css/app.css" rel="stylesheet"><script src="./app.js"></script>
        <img src="data:image/png;base64,AAAA"><a href="#unten">x</a><img src="minimap-interaction://files/f1">
        <img srcset="bild.png 1x, /bild.png 2x">`,
      'css/app.css': '@import "teil.css"; body { background: url(../bild.png) } .x { max-width: 1200px }',
      'css/teil.css': 'p { width: 320px }',
      'app.js': "import { a } from './lib/a.js'; const b = new Blob([]); minimap.select('frage', ['a'])",
      'lib/a.js': 'export const a = 1',
      'bild.png': 'png'
    })
    expect(checkResources(files, 'index.html')).toEqual([])
  })

  it('lehnt Netz, fremde Schemata und protokollrelative Adressen als fremde Ressource ab', () => {
    const files = pkg({
      'index.html': `${VIEWPORT}<script src="https://cdn.example.com/x.js"></script><img src="//example.com/a.png">`,
      'app.js': 'fetch(\'http://127.0.0.1:8080/daten\'); new WebSocket("wss://example.com")',
      'style.css': "@import url('https://fonts.example.com/f.css');"
    })
    expect(checkResources(files, 'index.html')).toEqual([
      { kind: 'foreign_resource', file: 'app.js' },
      { kind: 'foreign_resource', file: 'index.html' },
      { kind: 'foreign_resource', file: 'style.css' }
    ])
  })

  it('lehnt Ausbrüche über `..`, Laufwerk, `file:`, Rückstrich und kodierte Zeichen als Pfadausbruch ab', () => {
    const cases = [
      '<img src="../geheim.png">',
      '<img src="C:/geheim.png">',
      '<img src="file:///etc/passwd">',
      '<img src="bilder\\a.png">',
      '<img src="%2e%2e/geheim.png">'
    ]
    for (const html of cases)
      expect(checkResources(pkg({ 'index.html': VIEWPORT + html }), 'index.html'), html).toEqual([
        { kind: 'path_escape', file: 'index.html' }
      ])
  })

  it('meldet eine fehlende Datei mit Ziel und ein reines Modul als fehlend', () => {
    const files = pkg({
      'index.html': `${VIEWPORT}<script type="module" src="app.mjs"></script><img src="bilder/fehlt.png">`,
      'app.mjs': "import vue from 'vue'"
    })
    expect(checkResources(files, 'index.html')).toEqual([
      { kind: 'missing_resource', file: 'app.mjs', target: 'vue' },
      { kind: 'missing_resource', file: 'index.html', target: 'bilder/fehlt.png' }
    ])
  })

  it('gibt fehlenden Viewport und feste Breiten über der schmalsten Prüfbreite als Gestaltungshinweis', () => {
    const narrowest = Math.min(...TRIAL_WIDTHS)
    const files = pkg({
      'index.html': '<link rel="stylesheet" href="app.css">',
      'app.css': `main { width: ${narrowest + 40}px }`
    })
    expect(checkResources(files, 'index.html')).toEqual([
      { kind: 'fixed_width', file: 'app.css' },
      { kind: 'no_viewport', file: 'index.html' }
    ])
  })
})

describe('checkAnswerPath', () => {
  it('verlangt den Einstieg als HTML und eine Stelle, die eine Auswahl meldet', () => {
    expect(checkAnswerPath(pkg({ 'index.html': '<script>minimap.select("f", ["a"])</script>' }), 'index.html')).toEqual(
      []
    )
    expect(
      checkAnswerPath(pkg({ 'index.html': '<p>x</p>', 'app.js': 'window.minimap.select(q, [o])' }), 'index.html')
    ).toEqual([])
    expect(checkAnswerPath(pkg({ 'index.html': '<p>nur Text</p>' }), 'index.html')).toEqual([
      { kind: 'no_answer_path', file: 'index.html' }
    ])
    expect(checkAnswerPath(pkg({ 'app.js': 'minimap.select()' }), 'index.html')).toEqual([
      { kind: 'missing_entry', target: 'index.html' }
    ])
  })
})
