/** Bausteine der Seite. Alle Werte kommen aus fremden Dateien; jeder geht darum durch `esc`. */

const MARKS: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
export type Value = string | number | null | undefined
export const esc = (value: Value): string => String(value ?? '').replace(/[&<>"']/gu, (mark) => MARKS[mark] ?? '')
export const each = <T>(items: readonly T[], write: (item: T, index: number) => string): string =>
  items.map(write).join('')
export const bullets = (items: readonly string[]): string => `<ul>${each(items, (one) => `<li>${esc(one)}</li>`)}</ul>`
export const paragraph = (text: Value, className = ''): string =>
  text ? `<p${className && ` class="${className}"`}>${esc(text)}</p>` : ''
