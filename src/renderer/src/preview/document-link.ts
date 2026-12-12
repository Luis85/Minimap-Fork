import { relativePath } from '../../../shared/workflow/paths'
import type { LineTarget } from './line-target'

export type LinkMode = 'here' | 'beside' | 'background'
export function linkMode(event: Pick<MouseEvent, 'button' | 'metaKey' | 'ctrlKey'>): LinkMode {
  if (event.button === 1) return 'background'
  return event.ctrlKey || event.metaKey ? 'beside' : 'here'
}

function localPath(source: string, address: string) {
  if (!address) return relativePath(source)
  if (/^(?:[a-z][a-z0-9+.-]*:|\/)/i.test(address) || address.includes('\\')) return undefined
  const parts = source.split('/').slice(0, -1)
  for (const name of address.split('/')) {
    if (name === '' || name === '.') continue
    if (name !== '..') parts.push(name)
    else if (parts.pop() === undefined) return undefined
  }
  return relativePath(parts.join('/'), true)
}

/** Auch Leerzeichen, Klammern und ein # gehören beim Einfügen zum Dateinamen. */
export function markdownAddress(path: string) {
  return path
    .split('/')
    .map((part) => encodeURIComponent(part))
    .join('/')
    .replaceAll('(', '%28')
    .replaceAll(')', '%29')
}

/** Erst das Fragment abtrennen, damit ein kodiertes # zum Dateinamen gehört. */
export function documentLink(source: string, address: string): { path: string; target?: LineTarget } | undefined {
  try {
    const at = address.indexOf('#')
    const path = localPath(source, decodeURIComponent(at < 0 ? address : address.slice(0, at)))
    if (path === undefined) return undefined
    const fragment = at < 0 ? '' : decodeURIComponent(address.slice(at + 1))
    if (!fragment) return { path }
    const range = /^L(\d+)(?:-L?(\d+))?$/i.exec(fragment)
    if (!range) return { path, target: { line: 1, heading: fragment } }
    const line = Number(range[1])
    const endLine = Number(range[2] ?? line)
    if (line < 1 || endLine < line || !Number.isSafeInteger(endLine)) return undefined
    return { path, target: { line, endLine } }
  } catch {
    return undefined
  }
}

function slug(title: string): string {
  return title
    .trim()
    .toLowerCase()
    .normalize('NFC')
    .replace(/[^\p{L}\p{N}\p{M}\s_-]/gu, '')
    .replace(/\s+/g, '-')
}

/** Identische Reihenfolge für Sprungziele und Vorschläge, auch wenn ein Titel selbst auf -1 endet. */
export function headingIds() {
  const used = new Set<string>()
  const counters = new Map<string, number>()
  return (title: string) => {
    const name = slug(title)
    let id = name
    let counter = counters.get(name) ?? 0
    while (used.has(id)) id = name + '-' + ++counter
    counters.set(name, counter)
    used.add(id)
    return id
  }
}

export function headingAnchors(container: Element): Map<Element, string> {
  const result = new Map<Element, string>()
  const nextId = headingIds()
  for (const heading of container.querySelectorAll('h1,h2,h3,h4,h5,h6')) {
    result.set(heading, nextId(heading.textContent ?? ''))
  }
  return result
}

export function headingFor(container: Element, fragment: string): Element | undefined {
  const wanted = slug(fragment)
  if (wanted) for (const [heading, id] of headingAnchors(container)) if (wanted === id) return heading
  return undefined
}
