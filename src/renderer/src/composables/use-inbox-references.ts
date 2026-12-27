import { ref } from 'vue'
import { documentLink } from '../preview/document-link'
import { relativePath } from '../../../shared/workflow/paths'
import { referenceLabel, type InboxReference } from '../agent-inbox/threads'
import { useWorkflowNavigationStore } from '../stores/workflow-navigation'
import { useWorkflowStateStore } from '../stores/workflow-state'
import { useOpenFile } from './use-open-file'

export function useInboxReferences() {
  const workflow = useWorkflowStateStore()
  const navigation = useWorkflowNavigationStore()
  const openFile = useOpenFile()
  const featureAt = (path: string) => workflow.features.find((feature) => feature.path === path)

  function label(reference: InboxReference): string {
    if (reference.kind === 'feature') return featureAt(reference.path)?.title ?? referenceLabel(reference)
    return referenceLabel(reference)
  }

  function openFeature(path: string): void {
    const feature = featureAt(path)
    if (feature) navigation.showBoard(feature.id)
  }

  const openPath = {
    ticket: navigation.openTicket,
    feature: openFeature,
    artifact: (path: string) => void openFile(path)
  }

  function open(reference: InboxReference): void {
    if (reference.kind === 'epic') return navigation.showEpic(reference.id)
    openPath[reference.kind](reference.path)
  }

  return { label, open }
}

/** Lokale Verweise der Inbox. Weblinks mit href behandelt die Markdown-Ansicht. */
export function useInboxLink(
  entries: () => readonly InboxReference[],
  jump?: { threadId: () => string; to: (id: string) => void }
) {
  const references = useInboxReferences()
  const openFile = useOpenFile()
  const linkFailed = ref(false)
  function follow(event: MouseEvent) {
    if (!(event.target instanceof Element)) return
    const link = event.target.closest('a:not([href])')
    if (!link) return
    event.preventDefault()
    event.stopPropagation()
    linkFailed.value = false
    const target = link.getAttribute('title') ?? ''
    const linkTarget = documentLink('', target)
    const path = linkTarget && relativePath(linkTarget.path)
    const ref = entries().find((r) =>
      r.kind === 'epic' ? target === 'epic:' + r.id : path && r.path === path && r.kind !== 'artifact'
    )
    if (ref) {
      references.open(ref)
      return
    }
    if (!path) {
      linkFailed.value = true
      return
    }
    const prefix = '.minimap/chats/' + jump?.threadId() + '/'
    if (jump && path.startsWith(prefix) && path.endsWith('.md')) {
      jump.to(path.slice(prefix.length, -3))
      return
    }
    void openFile(path, linkTarget?.target)
  }

  return { follow, linkFailed }
}
