import { ref, shallowRef, watch, type Ref } from 'vue'
import { useSettingsStore } from '../stores/settings'
import { selectedText, type DocumentSelection } from '../preview/document-selection'
import type { SectionDocument } from './use-document-sections'
import { useDomEvent } from './use-dom-event'
import { useKeys } from './use-keys'
import { useWindowKey } from './use-window-key'

export type SelectionDocument = SectionDocument & { body: HTMLElement | null; active: boolean }
export function useDocumentSelection(doc: SelectionDocument, toolbar: Readonly<Ref<HTMLElement | null>>) {
  const settings = useSettingsStore()
  const selected = shallowRef<DocumentSelection>()
  const position = ref({ left: '0px', top: '0px' })
  let dragging = false
  function close() {
    selected.value = undefined
  }
  function finish() {
    if (dragging || !doc.active || !settings.values.markdownSelection) return
    if (toolbar.value?.contains(document.activeElement)) return
    const selection = window.getSelection()
    const article = doc.body?.querySelector<HTMLElement>('article[data-profile="file"]')
    if (!selection?.rangeCount || !article || !doc.blocks || doc.source === undefined) return close()
    const range = selection.getRangeAt(0)
    const result = selectedText(article, range, doc.source, doc.blocks)
    if (!result) return close()
    const box = range.getBoundingClientRect()
    const left = Math.max(8, Math.min(window.innerWidth - 340, box.left))
    const top = box.top > 68 ? box.top - 58 : Math.min(window.innerHeight - 62, box.bottom + 8)
    position.value = { left: left + 'px', top: Math.max(4, top) + 'px' }
    selected.value = result
  }
  useDomEvent(
    'document',
    'pointerdown',
    (event) => {
      if (event.target instanceof Node && toolbar.value?.contains(event.target)) return
      dragging = true
      close()
    },
    { capture: true }
  )
  useDomEvent('document', 'pointerup', () => {
    if (dragging) {
      dragging = false
      finish()
    }
  })
  useDomEvent('document', 'pointercancel', () => {
    dragging = false
  })
  useDomEvent('document', 'selectionchange', finish)
  useDomEvent('window', 'resize', close)
  useDomEvent(
    'window',
    'scroll',
    (event) => {
      if (event.target === doc.body) close()
    },
    { capture: true }
  )
  watch([() => doc.active, () => doc.source, () => settings.values.markdownSelection], close)
  useKeys(
    {
      'document-selection': () => {
        const first = toolbar.value?.querySelector('button')
        if (!first || !selected.value) return false
        first.focus({ preventScroll: true })
        return true
      }
    },
    { capture: true }
  )
  useWindowKey(
    (event) => {
      if (event.key !== 'Escape' || !selected.value || event.defaultPrevented) return
      event.preventDefault()
      event.stopPropagation()
      if (toolbar.value?.contains(document.activeElement)) doc.body?.focus({ preventScroll: true })
      close()
    },
    { capture: true }
  )
  return { selected, position, close }
}
