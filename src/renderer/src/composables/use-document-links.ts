import { ref, shallowRef, onScopeDispose } from 'vue'
import { commandTitle } from '../../../shared/commands'
import type { MenuItem } from '../menus/menu-items'
import { documentLink, linkMode, type LinkMode } from '../preview/document-link'
import type { MarkdownContext } from '../preview/markdown-profile'
import { api } from '../app/api'
import { useExplorerStore } from '../stores/explorer'
import { useEnvironmentStore } from '../stores/environment'
import { useSidebarStore } from '../stores/sidebar'
import { useDrawerStore } from '../stores/drawer'
import { m } from './use-i18n'
import { useOpenFile } from './use-open-file'

function revealFolder(path: string) {
  const environment = useEnvironmentStore().environment
  if (!environment) return
  const sidebar = useSidebarStore()
  const drawer = useDrawerStore()
  sidebar.setTab(environment.path, 'explorer')
  if (drawer.narrow) drawer.open = true
  else sidebar.setCollapsed(false)
  useExplorerStore().reveal(path, true)
}

export function useDocumentLinks(context: () => MarkdownContext) {
  const menu = shallowRef<{ x: number; y: number; label: string; items: MenuItem[]; link: HTMLElement }>()
  const failed = ref(false)
  let generation = 0
  onScopeDispose(() => generation++)

  async function open(address: string, mode: LinkMode) {
    const { path, pane } = context()
    if (!path) return
    const current = ++generation
    failed.value = false
    const link = documentLink(path, address)
    const result = link && (await api.explorer.linkTarget(link.path).catch(() => null))
    if (current !== generation || path !== context().path) return
    if (!result || !link) {
      failed.value = true
      return
    }
    if (result.kind === 'folder') revealFolder(result.path)
    else await useOpenFile()(result.path, link.target, pane, mode)
  }

  function close(restore: boolean) {
    if (restore) menu.value?.link.focus({ preventScroll: true })
    menu.value = undefined
  }

  async function openWiki(path: string, heading: string, mode: LinkMode) {
    const source = context().path
    if (!source) return
    const base = source
      .split('/')
      .slice(0, -1)
      .map(() => '../')
      .join('')
    await open(base + encodeURIComponent(path) + (heading ? '#' + encodeURIComponent(heading) : ''), mode)
  }

  function follow(event: MouseEvent, link: HTMLElement, wiki: (address: string, mode: LinkMode) => Promise<void>) {
    const address = link.getAttribute('title')
    if (!address || link.hasAttribute('href') || !context().path || context().profile === 'inbox') return
    const visit = link.dataset['wiki'] ? wiki : open
    event.preventDefault()
    if (event.type === 'contextmenu') {
      event.stopPropagation()
      const item = (id: 'link-open' | 'link-beside' | 'link-background', mode: LinkMode): MenuItem => ({
        id,
        label: commandTitle(m(), id),
        run: () => void visit(address, mode)
      })
      menu.value = {
        x: event.clientX,
        y: event.clientY,
        label: address,
        link,
        items: [item('link-open', 'here'), item('link-beside', 'beside'), item('link-background', 'background')]
      }
    } else if (event.button === 0 || event.button === 1) void visit(address, linkMode(event))
  }

  return { follow, menu, failed, close, openWiki }
}
