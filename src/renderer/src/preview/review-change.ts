import type { DocumentChange, DocumentDiff } from './document-diff'
import type { ReviewNote } from '../../../shared/review-notes'

/** In beiden Richtungen nur die gewählten Bereiche austauschen. Bei Verschiebungen gehören
 * die frühere und die neue Stelle untrennbar zusammen. */
function replace(diff: DocumentDiff, change: DocumentChange, backward: boolean) {
  const source = backward ? diff.right : diff.left
  const destination = backward ? diff.left : diff.right
  const edits = change.edits.map((edit) =>
    backward ? { start: edit.from, end: edit.to, from: edit.start, to: edit.end } : edit
  )
  edits.sort((a, b) => a.start - b.start || a.end - b.end)
  const parts: string[][] = []
  let pos = 0
  for (const { start, end, from, to } of edits) {
    parts.push(source.slice(pos, start), destination.slice(from, to))
    pos = end
  }
  parts.push(source.slice(pos))
  return parts.flat().join('\n')
}

export const reviewText = (diff: DocumentDiff, change: DocumentChange) => replace(diff, change, false)
export const revertChange = (diff: DocumentDiff, change: DocumentChange) => replace(diff, change, true)

/** Ein gelöschter Absatz hat sein Zitat nur noch in der Vergleichsbasis. */
export async function changeAnchor(diff: DocumentDiff, change: DocumentChange): Promise<ReviewNote['anchor']> {
  const removed = change.kind === 'removed'
  const lines = removed ? diff.left : diff.right
  const { start, end } = removed ? change.left : change.right
  const quote = lines.slice(start, end).join('\n')
  if (!quote.trim() || quote.length > 32000) return undefined
  const bytes = new TextEncoder().encode(lines.join('\n'))
  const hash = await crypto.subtle.digest('SHA-256', bytes)
  const version = Array.from(new Uint8Array(hash), (n) => n.toString(16).padStart(2, '0')).join('')
  const headings: string[] = []
  for (let i = 0; i < start; i++) {
    const heading = /^(#{1,6})\s+(.+)/.exec(lines[i]!)
    if (!heading) continue
    headings.splice(heading[1]!.length - 1)
    headings[heading[1]!.length - 1] = heading[2]!.slice(0, 1000)
  }
  return {
    quote,
    headings: headings.filter(Boolean),
    version,
    startLine: start + 1,
    endLine: end,
    before: lines
      .slice(Math.max(start - 3, 0), start)
      .join('\n')
      .slice(-2000),
    after: lines
      .slice(end, end + 3)
      .join('\n')
      .slice(0, 2000)
  }
}
