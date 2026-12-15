import { defineStore } from 'pinia'
import { computed, ref, shallowRef, watch } from 'vue'
import type { Ticket } from '../../../shared/workflow/model'
import type { ReviewNote } from '../../../shared/workflow/review-notes'
import { isFullHash } from '../../../shared/git/history'
import { studioTarget } from '../../../shared/workflow/repeat-check'
import { api } from '../app/api'
import { compareFrames, decodeFrame, visualAnchor, visualTarget, type VisualFrame } from '../workflow/visual-review'
import { useBrowserMarkingStore } from './browser-marking'
import { useBrowserTabsStore } from './browser-tabs'
import { useWorkflowNavigationStore } from './workflow-navigation'
import { useStudioCheckStore } from './studio-check'
import { useEnvironmentStore } from './environment'
import { addressOf } from '../../../shared/browser'

interface Target {
  ticket: Ticket
  index: number
  path: string
  hash: string
  head: string
  view: string
  designTab: string
  checkTab: string
  address: string
}
type Problem = 'denied' | 'source' | 'size' | 'position' | 'stale' | 'capture'
interface Pair {
  before: VisualFrame
  after: VisualFrame
  mask: Uint8ClampedArray
  changed: number
  anchor?: ReviewNote['anchor'] | undefined
}

export const useVisualReviewStore = defineStore('visual-review', () => {
  const tabs = useBrowserTabsStore()
  const marking = useBrowserMarkingStore()
  const approvals = useStudioCheckStore()
  const nav = useWorkflowNavigationStore()
  const environment = useEnvironmentStore()
  const target = shallowRef<Target>()
  const before = shallowRef<VisualFrame>()
  const pair = shallowRef<Pair>()
  const index = ref(-1)
  const busy = ref(false)
  const issue = ref<Problem>()
  const focus = ref('')
  const tabId = computed(() => (before.value ? target.value?.checkTab : target.value?.designTab))
  const here = computed(() => !!tabId.value && tabs.activeId === tabId.value)
  function reset() {
    target.value = undefined
    before.value = undefined
    pair.value = undefined
    issue.value = undefined
  }
  watch(() => environment.environment?.path, reset)
  watch(
    () => approvals.state,
    (state) => {
      const active = target.value
      if (active && !visualTarget(state, active.ticket.sessions, Date.now(), active.checkTab)) {
        pair.value = undefined
        issue.value = 'denied'
      }
    }
  )

  async function resolve(ticket: Ticket) {
    const approval = await api.studioCheck.show()
    const checkTab = studioTarget(approval, ticket.sessions, Date.now())
    const check = tabs.tabs.find((tab) => tab.id === checkTab && tab.check && !tab.chat)
    if (!checkTab || !check?.source) return { reason: 'denied' } as const
    const [design, assignment] = await Promise.all([
      api.workflow.reviewDesign(ticket.path),
      api.workflow.assignment(ticket.path)
    ])
    const head = assignment.current?.commit
    if (!design || !head || !isFullHash(head) || assignment.current?.hash !== ticket.hash)
      return { reason: 'source' } as const
    return { ...design, head, checkTab, address: addressOf(check.source) }
  }
  async function begin(ticket: Ticket, point: number) {
    if (busy.value) return
    const plan = ticket.criteria[point]?.plan
    if (plan?.reference.kind !== 'studio') return
    busy.value = true
    reset()
    index.value = point
    try {
      const source = await resolve(ticket)
      if ('reason' in source) {
        issue.value = source.reason
        return
      }
      const opened = await tabs.openTab({ kind: 'file', path: source.path })
      const tab = tabs.active
      if (
        (opened && 'reason' in opened) ||
        !tab ||
        tab.check ||
        tab.prototypeId ||
        tab.source?.kind !== 'file' ||
        tab.source.path !== source.path
      ) {
        issue.value = 'source'
        return
      }
      target.value = { ...source, index: point, ticket, view: plan.expectation, designTab: tab.id }
      tabs.setViewport({ preset: 'desktop' })
      if (!opened) await tabs.reload()
    } catch {
      issue.value = 'source'
    } finally {
      busy.value = false
    }
  }

  async function validate(active: Target) {
    const current = await resolve(active.ticket)
    if ('reason' in current) return current.reason
    if (
      current.checkTab !== active.checkTab ||
      current.hash !== active.hash ||
      current.head !== active.head ||
      current.address !== active.address
    )
      return 'stale'
    if (!before.value && (tabs.active?.source?.kind !== 'file' || tabs.active.source.path !== active.path))
      return 'stale'
    if (!visualTarget(await api.studioCheck.show(), active.ticket.sessions, Date.now(), active.checkTab))
      return 'denied'
    return
  }
  function selected(active: Target, first: VisualFrame, last: VisualFrame) {
    if (marking.area) return visualAnchor(active, first, last, marking.area)
    const node = marking.targets[0]
    if (node) return visualAnchor(active, first, last, node.box, node.anchor.role + ' ' + node.anchor.name)
    return
  }
  async function take() {
    const active = target.value
    if (!active || !here.value || busy.value) return
    if (tabs.mode === 'browse') {
      tabs.setMode('elements')
      return
    }
    const seen = marking.page
    if (!seen?.image || !seen.scroll || marking.targets.length > 1) {
      issue.value = 'capture'
      return
    }
    busy.value = true
    try {
      const frame = await decodeFrame(seen.image, seen.viewport, seen.scroll)
      issue.value = await validate(active)
      if (issue.value) return
      if (
        !frame ||
        seen !== marking.page ||
        tabs.active?.guest?.documentEpoch !== seen.documentEpoch ||
        target.value !== active
      ) {
        issue.value = 'stale'
        return
      }
      if (!before.value) {
        before.value = frame
        tabs.setMode('browse')
        await tabs.activate(active.checkTab)
        if (here.value) tabs.setViewport({ preset: 'custom', width: frame.width, height: frame.height })
        return
      }
      const diff = compareFrames(before.value, frame)
      if ('reason' in diff) {
        issue.value = diff.reason
        return
      }
      pair.value = { ...diff, before: before.value, after: frame, anchor: selected(active, before.value, frame) }
      tabs.setMode('browse')
    } catch {
      issue.value = 'capture'
    } finally {
      busy.value = false
    }
  }
  function back() {
    const active = target.value
    if (!active) return
    focus.value = active.ticket.path
    reset()
    tabs.setMode('browse')
    nav.openReview(active.ticket.path)
  }
  return {
    target,
    here,
    pair,
    before,
    index,
    busy,
    issue,
    focus,
    take,
    begin,
    back,
    interact: () => {
      pair.value = undefined
    }
  }
})
