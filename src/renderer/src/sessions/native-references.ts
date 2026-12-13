import type { NativeDraft } from '../../../shared/contract/native'
import type { Messages } from '../../../shared/i18n'
import { referenceLabel } from './native-options'
import type { NativeReason } from '../../../shared/sessions/native-values'
import { maxContextBytes, maxImageBytes, imageFile, officeFile } from '../../../shared/sessions/native-context'

type Reference = NativeDraft['references'][number]
// Eine Stelle der Nachricht bleibt für das Antwortzitat frei.
export const maxDraftReferences = 49
export type Tab = 'files' | 'skills'
export interface Query {
  tab: Tab
  filter: string
  from: number
  to: number
}
export function queryAt(text: string, caret: number): Query | undefined {
  const before = text.slice(0, caret)
  const match = /(?:^|\s)@([^\s@]*)$/.exec(before)
  if (match) return { tab: 'files', filter: match[1] ?? '', from: before.lastIndexOf('@'), to: caret }
  if (/^\/\S*$/.test(before)) return { tab: 'skills', filter: before.slice(1), from: 0, to: caret }
}
// Aus dem gespeicherten Verlauf können dieselben Felder in anderer Reihenfolge kommen.
export function referenceKey(entry: Reference) {
  return JSON.stringify(entry, Object.keys(entry).sort())
}
export function referenceIndex(items: Reference[], entry: Reference) {
  const key = referenceKey(entry)
  return items.findIndex((item) => referenceKey(item) === key)
}
export function addReference(items: Reference[], entry: Reference) {
  if (referenceIndex(items, entry) >= 0) return true
  if (items.length >= maxDraftReferences) return false
  items.push(entry)
  return true
}
export function canPin(entry: Reference) {
  return entry.kind !== 'attachment' && entry.kind !== 'quote'
}
export function referenceName(ref: Reference, messages: Messages) {
  const name = referenceLabel(ref)
  if (ref.kind === 'skill' || ref.kind === 'attachment') return messages.nativeReferences[ref.kind] + ' · ' + name
  if (ref.kind === 'review-line') return messages.nativeChat.review[ref.side] + ' · ' + name
  if (ref.kind === 'quote') return messages.nativeChat.quoted + ' · ' + name
  return name
}
export function contextFailure(reason: NativeReason) {
  if (reason === 'invalid-input') return 'stale'
  if (reason === 'permission-required') return 'outside'
  if (reason === 'missing') return 'missing'
  if (reason === 'unsupported') return 'unsupported'
  if (reason === 'invalid') return 'invalid'
}

export function attachmentLimit(name: string) {
  return imageFile.test(name) || officeFile.test(name) ? maxImageBytes : maxContextBytes
}

async function fileContent(file: File) {
  const bytes = new Uint8Array(await file.arrayBuffer())
  if (officeFile.test(file.name)) {
    const { officeText } = await import('./native-office')
    return officeText(bytes, file.name)?.trim() || undefined
  }
  if (!imageFile.test(file.name)) return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  const ext = file.name.split('.').at(-1)?.toLowerCase()
  let encoded = ''
  for (let i = 0; i < bytes.length; i += 24576) encoded += btoa(String.fromCharCode(...bytes.subarray(i, i + 24576)))
  return 'data:image/' + (ext === 'jpg' ? 'jpeg' : ext) + ';base64,' + encoded
}

export async function readAttachments(files: File[]) {
  const value: { name: string; text: string }[] = []
  let size = 0
  let images = 0
  try {
    for (const file of files) {
      if (file.size > attachmentLimit(file.name)) return { reason: 'invalid' } as const
      const text = await fileContent(file)
      if (text === undefined || text.includes('\0')) return { reason: 'invalid' } as const
      if (imageFile.test(file.name)) images += file.size
      else size += new TextEncoder().encode(text).length
      if (size > maxContextBytes || images > maxImageBytes) return { reason: 'invalid' } as const
      value.push({ name: file.name, text })
    }
    return { value }
  } catch {
    return { reason: 'invalid' } as const
  }
}
