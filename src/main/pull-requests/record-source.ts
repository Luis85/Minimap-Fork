/** Eine Akte im Arbeitsordner und am vorgesehenen Commit wird nach denselben Regeln gelesen (E298). */
import { childEntry, ROOT_ENTRY } from '../../shared/brands'
import { parseRecord } from '../../shared/pull-request-record'
import { unreadRecord } from './unread'

export const directory = childEntry(ROOT_ENTRY, '.minimap', 'pull-requests')

export function recordPlace(name: string) {
  const path = childEntry(directory, name)
  const place = { id: name.slice(0, -'.md'.length), file: path ?? `${directory}/${name}` }
  return { path, place }
}

export function recordSource({ path, place }: ReturnType<typeof recordPlace>, text: string) {
  const content = parseRecord(text)
  if (!path || content?.item.id !== place.id) {
    const unread = unreadRecord(text, place)
    return unread && { unread }
  }
  if (content.damage) content.item.damage = { ...content.damage, file: path }
  return { ...content, path }
}
