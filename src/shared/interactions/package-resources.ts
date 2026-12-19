/**
 * Die Verweise eines Pakets vor der Veröffentlichung (agent-driven-interactions/12; sicherheit.md
 * „Pfade kanonisch auf Zugehörigkeit prüfen … Ausbruch aus dem Paket ausschließen“, „Netz blockiert
 * einschließlich eingebetteter Ressourcen“). Rein: Eingabe sind die Dateien des Stands, wie der Gast
 * sie bekäme (Pfad mit `/` → Bytes).
 *
 * Gelesen werden Attribute mit Adressen in HTML und SVG, `url()` und `@import` in CSS, Importe in
 * JavaScript und jede Zeichenkette mit `//` nach einem Schema. Das ist eine Prüfung der Absicht, kein
 * Parser: Was sie übersieht, sperren beim Laden weiter CSP, Anfragefilter und Proxy des Gastes.
 *
 * - `foreign_resource`: ein Schema außer `data:`, `blob:`, `about:blank` und dem eigenen, oder `//…`.
 * - `path_escape`: `..` über die Wurzel des Pakets, ein Laufwerk, `file:`, `\` oder `%` im Pfad.
 * - `missing_resource`: eine Datei, die der Stand nicht hat, oder ein reiner Modulname.
 * - Hinweise: kein Viewport im Einstieg, eine feste Breite über der schmalsten Prüfbreite.
 */
import type { FindingInput } from './publication-report'
import { INTERACTION_SCHEME, packageEntryOf } from './guest-package'

/** Die Breiten des Prüflaufs in CSS-Pixeln: schmal, mittel, breit. */
export const TRIAL_WIDTHS = [360, 768, 1280] as const

type Files = ReadonlyMap<string, Uint8Array>

const HTML_ATTRIBUTE =
  /\b(?:src|href|poster|data|action|formaction|background|manifest|ping|xlink:href)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/gi
const SRCSET = /\b(?:srcset|imagesrcset)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi
const REFRESH = /<meta[^>]+http-equiv\s*=\s*["']?refresh[^>]*content\s*=\s*["'][^"']*url\s*=\s*([^"'\s>]+)/gi
const CSS_URL = /url\(\s*(?:"([^"]*)"|'([^']*)'|([^)\s'"]*))\s*\)/gi
const CSS_IMPORT = /@import\s+(?:"([^"]*)"|'([^']*)')/gi
const JS_IMPORT = /\b(?:import|export)\s[^'"`;]*?\bfrom\s*(?:"([^"]+)"|'([^']+)')/g
const JS_DYNAMIC = /\b(?:import|importScripts)\s*\(\s*(?:"([^"]+)"|'([^']+)')/g
const JS_BARE_IMPORT = /\bimport\s*(?:"([^"]+)"|'([^']+)')/g
const URL_LITERAL = /["'`]((?:[a-z][a-z0-9+.-]*:)?\/\/[^"'`\s]*)["'`]/gi
const ANSWER_PATH = /\bminimap\s*\.\s*select\s*\(/
const VIEWPORT = /<meta[^>]+name\s*=\s*["']?viewport/i
const FIXED_WIDTH = /(?<![-\w])(?:min-)?width\s*:\s*(\d+(?:\.\d+)?)px/gi

const extensionOf = (path: string): string => (path.split('.').at(-1) ?? '').toLowerCase()
const isHtml = (path: string): boolean => ['html', 'htm'].includes(extensionOf(path))
const isScript = (path: string): boolean => ['js', 'mjs'].includes(extensionOf(path))
const decode = (bytes: Uint8Array): string => new TextDecoder().decode(bytes)

/** Die erste gefüllte Gruppe jedes Treffers. */
const matches = (text: string, pattern: RegExp): string[] =>
  [...text.matchAll(pattern)].map((match) => match.slice(1).find((group) => group !== undefined) ?? '')

/** Die Adressen einer `srcset`-Liste: je Kandidat das erste Wort. */
const candidatesOf = (list: string): string[] => list.split(',').map((part) => part.trim().split(/\s+/)[0] ?? '')

interface Reference {
  ref: string
  /** Ein Import in JavaScript: Ein Name ohne `./`, `../` oder `/` ist ein reines Modul. */
  module: boolean
}

function referencesOf(path: string, text: string): Reference[] {
  const extension = extensionOf(path)
  const markup = isHtml(path) || extension === 'svg'
  const styles = markup || extension === 'css'
  const scripts = isHtml(path) || isScript(path)
  const plain = [
    ...(markup ? matches(text, HTML_ATTRIBUTE) : []),
    ...(markup ? matches(text, SRCSET).flatMap(candidatesOf) : []),
    ...(markup ? matches(text, REFRESH) : []),
    ...(styles ? [...matches(text, CSS_URL), ...matches(text, CSS_IMPORT)] : []),
    ...matches(text, URL_LITERAL)
  ]
  const modules = scripts ? [JS_IMPORT, JS_DYNAMIC, JS_BARE_IMPORT].flatMap((pattern) => matches(text, pattern)) : []
  return [...plain.map((ref) => ({ ref, module: false })), ...modules.map((ref) => ({ ref, module: true }))]
}

/** Der Pfad im Paket, auf den ein relativer oder wurzelbezogener Verweis aus `from` zeigt; oberhalb der Wurzel `undefined`. */
function resolve(from: string, path: string): string | undefined {
  const target = path.startsWith('/') ? [] : from.split('/').slice(0, -1)
  for (const segment of path.split('/')) {
    if (segment === '' || segment === '.') continue
    if (segment !== '..') target.push(segment)
    else if (target.pop() === undefined) return undefined
  }
  return target.join('/')
}

const SAFE_SCHEMES = new Set(['data', 'blob'])

/** Ein Befund zu einem Verweis aus `from`, oder `undefined`, wenn der Verweis in Ordnung ist. */
function classify(files: Files, from: string, { ref, module }: Reference): FindingInput | undefined {
  const value = ref.trim().replaceAll('&amp;', '&')
  if (value === '' || value.startsWith('#')) return undefined
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(value)?.[1]?.toLowerCase()
  if (scheme?.length === 1 || scheme === 'file') return { kind: 'path_escape', file: from }
  if (scheme && SAFE_SCHEMES.has(scheme)) return undefined
  if (scheme === 'about')
    return value.toLowerCase() === 'about:blank' ? undefined : { kind: 'foreign_resource', file: from }
  if (scheme === INTERACTION_SCHEME) return ownSchemeFinding(files, from, value)
  if (scheme || value.startsWith('//')) return { kind: 'foreign_resource', file: from }
  if (/[\\%]/.test(value)) return { kind: 'path_escape', file: from }
  if (module && !/^\.{0,2}\//.test(value)) return { kind: 'missing_resource', file: from, target: value.slice(0, 200) }
  return fileFinding(files, from, resolve(from, value.split(/[?#]/, 1)[0] ?? ''))
}

function ownSchemeFinding(files: Files, from: string, value: string): FindingInput | undefined {
  const rest = value.slice(INTERACTION_SCHEME.length + 3)
  if (rest.startsWith('files/')) return undefined
  if (!rest.startsWith('package/')) return { kind: 'foreign_resource', file: from }
  return fileFinding(files, from, resolve('', rest.slice('package'.length).split(/[?#]/, 1)[0] ?? ''))
}

function fileFinding(files: Files, from: string, target: string | undefined): FindingInput | undefined {
  if (target === undefined) return { kind: 'path_escape', file: from }
  // Der Ordner selbst (`./`) ist keine Datei, die geladen wird.
  if (target === '' || (files.has(target) && packageEntryOf(target))) return undefined
  return { kind: 'missing_resource', file: from, target: target.slice(0, 200) }
}

function widthHint(path: string, text: string): FindingInput[] {
  if (!(isHtml(path) || extensionOf(path) === 'css')) return []
  const narrowest = Math.min(...TRIAL_WIDTHS)
  return matches(text, FIXED_WIDTH).some((width) => Number(width) > narrowest)
    ? [{ kind: 'fixed_width', file: path }]
    : []
}

const keyOf = (finding: FindingInput): string => `${finding.kind}\n${finding.target ?? ''}`

/** Verweise und Gestaltungshinweise aller Textdateien des Stands, nach Datei geordnet, je Datei ohne Doppel. */
export function checkResources(files: Files, entry: string): FindingInput[] {
  const found: FindingInput[] = []
  for (const path of [...files.keys()].sort()) {
    const extension = extensionOf(path)
    if (!(isHtml(path) || isScript(path) || extension === 'css' || extension === 'svg')) continue
    const text = decode(files.get(path)!)
    const seen = new Set<string>()
    const own = [
      ...referencesOf(path, text).map((reference) => classify(files, path, reference)),
      ...widthHint(path, text),
      ...(path === entry && !VIEWPORT.test(text) ? [{ kind: 'no_viewport' as const, file: path }] : [])
    ]
    for (const finding of own) {
      if (!finding || seen.has(keyOf(finding))) continue
      seen.add(keyOf(finding))
      found.push(finding)
    }
  }
  return found
}

/** Der Antwortweg: ein HTML-Einstieg und eine Stelle im Einstieg oder einem Skript, die `minimap.select` ruft. */
export function checkAnswerPath(files: Files, entry: string): FindingInput[] {
  const page = files.get(entry)
  if (!page || !isHtml(entry)) return [{ kind: 'missing_entry', target: entry }]
  const sources = [entry, ...[...files.keys()].filter(isScript)]
  const answers = sources.some((path) => ANSWER_PATH.test(decode(files.get(path)!)))
  return answers ? [] : [{ kind: 'no_answer_path', file: entry }]
}
