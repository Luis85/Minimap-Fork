import { relativePath } from '../../../shared/workflow/paths'
import { documentLink } from './document-link'

const fold = (value: string) => value.normalize('NFC').toLowerCase()
const stem = (value: string) => fold(value).replace(/\.(?:md|markdown)$/, '')
const basename = (path: string) => path.slice(path.lastIndexOf('/') + 1)

function candidate(name: string, source: string) {
  const filename = /\.(md|markdown)$/i.test(name) ? name : name + '.md'
  if (name.includes('\\') || name.startsWith('/')) return undefined
  if (name.includes('/') && !name.startsWith('.')) return relativePath(filename)
  return documentLink(source, encodeURIComponent(filename))?.path
}

/** Ein Pfad ist eindeutig, ein bloßer Dokumentname kann in mehreren Ordnern vorkommen. */
export function wikiTarget(address: string, source: string, paths: readonly string[]) {
  const at = address.indexOf('#')
  const name = (at < 0 ? address : address.slice(0, at)).trim()
  const heading = at < 0 ? '' : address.slice(at + 1).trim()
  if (!name) return { matches: [source], heading, suggestions: [] }
  const create = candidate(name, source)
  if (!create || /(^|\/)(\.git|\.minimap|node_modules)\//i.test(create))
    return { matches: [], heading, suggestions: [] }
  const explicit = name.includes('/')
  const key = stem(explicit ? create : name)
  const matches = paths.filter((path) => stem(explicit ? path : basename(path)) === key)
  const wanted = stem(basename(name))
  const suggestions = matches.length
    ? []
    : paths
        .filter((path) => {
          const title = stem(basename(path))
          return title.includes(wanted) || wanted.includes(title) || title.slice(0, 3) === wanted.slice(0, 3)
        })
        .slice(0, 5)
  return { matches, heading, suggestions, create }
}
