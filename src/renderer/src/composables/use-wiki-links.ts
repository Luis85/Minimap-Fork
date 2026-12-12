import { computed, ref, shallowRef, watchPostEffect, type Ref } from 'vue'
import { api } from '../app/api'
import { wikiTarget } from '../preview/wiki-links'
import type { MarkdownContext } from '../preview/markdown-profile'
import type { LinkMode } from '../preview/document-link'
import { useDialogsStore } from '../stores/dialogs'
import { useEditingStore } from '../stores/editing'
import { m } from './use-i18n'

type Lookup = Awaited<ReturnType<typeof api.search.markdownPaths>>
type Resolution = ReturnType<typeof wikiTarget>
type Open = (path: string, heading: string, mode: LinkMode) => Promise<void>

export function useWikiLinks(
  article: Readonly<Ref<HTMLElement | null>>,
  props: { html: string; context: MarkdownContext },
  open: Open
) {
  const targets = shallowRef(new Map<string, Resolution>())
  const selected = ref('')
  const failed = ref(false)
  const incomplete = ref(false)
  let mode: LinkMode = 'here'
  let revision = 0
  let pending: Promise<Lookup> | undefined

  function apply(entries: HTMLElement[], source: string, index: Lookup) {
    const resolved = new Map<string, Resolution>()
    for (const link of entries) {
      const key = link.dataset['wiki']!
      const result = resolved.get(key) ?? wikiTarget(key, source, index.paths)
      resolved.set(key, result)
      link.dataset['state'] = result.matches.length === 1 ? 'found' : 'unresolved'
      link.tabIndex = 0
      link.setAttribute('role', 'link')
    }
    incomplete.value = index.truncated
    targets.value = resolved
  }

  watchPostEffect((cleanup) => {
    const source = props.context.path
    const root = article.value
    const current = ++revision
    cleanup(() => revision++)
    targets.value = new Map()
    selected.value = ''
    pending = undefined
    if (!source || !root || props.context.profile === 'inbox' || !props.html.includes('data-wiki=')) return
    const entries = [...root.querySelectorAll<HTMLElement>('a[data-wiki]')]
    if (!entries.length) return
    pending = api.search.markdownPaths().catch(() => ({ paths: [], truncated: true }))
    void pending.then((index) => {
      if (current === revision) apply(entries, source, index)
    })
  })

  const problems = computed(() => [...targets.value].filter(([, target]) => target.matches.length !== 1))
  async function choose(address: string, path: string) {
    selected.value = ''
    await open(path, targets.value.get(address)?.heading ?? '', mode)
  }

  async function followWiki(address: string, how: LinkMode) {
    const current = revision
    await pending
    if (current !== revision) return
    const found = targets.value.get(address)
    if (!found) return
    mode = how
    failed.value = false
    if (found.matches.length === 1) return choose(address, found.matches[0]!)
    selected.value = address
  }

  async function create(address: string) {
    const path = targets.value.get(address)?.create
    const current = revision
    if (!path || incomplete.value) return
    const text = m().files.markdown
    const confirmed = await useDialogsStore().confirm({ title: text.createTitle, body: path, action: text.create })
    if (!confirmed || current !== revision) return
    const result = await useEditingStore()
      .savePreview({ path, text: '', expectedHash: null, overwrite: false })
      .catch(() => undefined)
    if (current !== revision) return
    if (!result?.ok) {
      failed.value = true
      return
    }
    await choose(address, path)
  }
  async function resolveWiki(address: string) {
    await pending
    const resolution = targets.value.get(address)
    if (resolution?.matches.length !== 1) return undefined
    const path = resolution.matches[0]!
    return resolution.heading ? { path, target: { line: 1, heading: resolution.heading } } : { path }
  }
  return { problems, selected, failed, incomplete, followWiki, choose, create, resolveWiki }
}
