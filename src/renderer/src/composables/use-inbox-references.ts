import { ref } from 'vue'
import * as v from 'valibot'
import { inboxIdSchema } from '../../../shared/agent-inbox/model'
import { documentLink } from '../preview/document-link'
import { relativePath } from '../../../shared/workflow/paths'
import { referenceLabel, type InboxReference } from '../agent-inbox/threads'
import { useWorkflowNavigationStore } from '../stores/workflow-navigation'
import { useWorkflowStateStore } from '../stores/workflow-state'
import { useOpenFile } from './use-open-file'
import { useInboxStore } from '../stores/inbox'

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

/** `src/x.ts:12` oder `src/x.ts:4-8`, wie Agenten eine Zeile nennen, in der Form, die `documentLink` liest. */
const withLine = (target: string) => target.replace(/^([^#]+?):(\d+(?:-\d+)?)(?::\d+)?$/, '$1#L$2')

/** Die Nachricht, auf die ein Pfad im Chatordner zeigt. Daneben liegen `thread.md` und Artefakte, die keine sind. */
function messageIn(path: string, threadId: string): string | undefined {
  const prefix = '.minimap/chats/' + threadId + '/'
  if (!path.startsWith(prefix) || !path.endsWith('.md')) return undefined
  const id = path.slice(prefix.length, -3)
  return v.is(inboxIdSchema, id) ? id : undefined
}

/** Lokale Verweise der Inbox. Weblinks mit href behandelt die Markdown-Ansicht. */
export function useInboxLink(
  entries: () => readonly InboxReference[],
  jump?: { threadId: () => string; to: (id: string) => void }
) {
  const references = useInboxReferences()
  const openFile = useOpenFile()
  const inbox = useInboxStore()
  const linkFailed = ref(false)
  /** Ob der Chat die Nachricht kennt; ist er selbst nicht geladen, lässt es sich nicht sagen. */
  function known(threadId: string, id: string): boolean {
    const thread = inbox.snapshot.threads.find((one) => one.id === threadId)
    return !thread || thread.messages.some((one) => one.id === id)
  }
  function jumpTo(id: string): void {
    if (jump && known(jump.threadId(), id)) jump.to(id)
    else linkFailed.value = true
  }
  function follow(event: MouseEvent) {
    if (!(event.target instanceof Element)) return
    const link = event.target.closest('a:not([href])')
    if (!link) return
    event.preventDefault()
    event.stopPropagation()
    linkFailed.value = false
    const target = link.getAttribute('title') ?? ''
    const linkTarget = documentLink('', withLine(target))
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
    const id = jump && messageIn(path, jump.threadId())
    if (id) jumpTo(id)
    else void openFile(path, linkTarget?.target)
  }

  return { follow, linkFailed }
}
