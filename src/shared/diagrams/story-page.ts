/**
 * Die Story als eine HTML-Datei: ein Schritt nach dem anderen, mit Text, Bild und Belegen. Sie öffnet ohne App und ohne
 * Netz. Die Bilder stecken als Daten in `<img>`; darin läuft kein Skript, und gleiche IDs zweier Bilder stören sich nicht.
 */
import { DIAGRAM_FONT, escapeXml, THEME_COLORS, type DiagramTheme } from './theme'
import type { StoryWords } from './words'

interface StoryPageStep {
  title: string
  text: string
  /** Das Bild als eigenständiges SVG. */
  svg: string
  /** Die Belege der hervorgehobenen Teile, `pfad:zeile`. */
  sources: readonly string[]
}

/** Zeigt den Schritt aus der Adresse (`#2`), blättert mit Knöpfen und Pfeiltasten. */
const SCRIPT = `const steps=[...document.querySelectorAll('section')],nav=[...document.querySelectorAll('button')];
const at=()=>Math.min(Math.max(Number(location.hash.slice(1))||1,1),steps.length);
const show=()=>{steps.forEach((s,i)=>{s.hidden=i+1!==at()});nav[0].disabled=at()===1;nav[1].disabled=at()===steps.length;scrollTo(0,0)};
const go=(by)=>{location.hash=String(Math.min(Math.max(at()+by,1),steps.length))};
nav[0].onclick=()=>go(-1);nav[1].onclick=()=>go(1);
addEventListener('keydown',(e)=>{if(e.key==='ArrowLeft')go(-1);if(e.key==='ArrowRight')go(1)});
addEventListener('hashchange',show);show();`

export function storyPage(
  story: { title: string; language: string; steps: readonly StoryPageStep[] },
  words: StoryWords,
  theme: DiagramTheme
): string {
  const color = THEME_COLORS[theme]
  const sections = story.steps.map(({ title, text, svg, sources }, index) => {
    const proof = sources.length
      ? `<p class="muted">${escapeXml(words.sources)}: ${sources.map((source) => `<code>${escapeXml(source)}</code>`).join(', ')}</p>`
      : ''
    return (
      `<section><p class="muted">${escapeXml(words.step(index + 1, story.steps.length))}</p>` +
      `<h2>${escapeXml(title)}</h2><p>${escapeXml(text)}</p>` +
      `<img alt="${escapeXml(title)}" src="data:image/svg+xml,${encodeURIComponent(svg)}">${proof}</section>`
    )
  })
  return `<!doctype html>
<html lang="${escapeXml(story.language)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'">
<title>${escapeXml(story.title)}</title>
<style>
body{margin:0 auto;padding:24px;max-width:1200px;background:${color.page};color:${color.text};font:16px/1.5 ${DIAGRAM_FONT}}
header{display:flex;flex-wrap:wrap;gap:12px;align-items:center}
h1{flex:1;margin:0;font-size:18px}
h2{margin:0;font-size:24px}
p{max-width:75ch}
img{display:block;max-width:100%;height:auto}
.muted{color:${color.muted};font-size:14px}
button{padding:8px 16px;border:1px solid ${color.line};border-radius:8px;background:${color.box};color:inherit;font:inherit}
button:disabled{opacity:.5}
</style>
</head>
<body>
<header><h1>${escapeXml(story.title)}</h1><button>${escapeXml(words.previous)}</button><button>${escapeXml(words.next)}</button></header>
<main>${sections.join('\n')}</main>
<script>${SCRIPT}</script>
</body>
</html>
`
}
