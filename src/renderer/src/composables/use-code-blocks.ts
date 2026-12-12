import { shallowRef, watch, type Ref } from 'vue'
import type { MarkdownContext } from '../preview/markdown-profile'

export function useCodeBlocks(
  article: Readonly<Ref<HTMLElement | null>>,
  props: { html: string; context: MarkdownContext }
) {
  const blocks = shallowRef<{ id: number; element: HTMLElement }[]>([])
  const ids = new WeakMap<HTMLElement, number>()
  let serial = 0
  watch(
    [article, () => props.html, () => props.context.profile],
    ([root, html, profile]) => {
      const elements =
        profile === 'file' && html.includes('markdown-code')
          ? root?.querySelectorAll<HTMLElement>('.markdown-code')
          : undefined
      blocks.value = Array.from(elements ?? [], (element) => {
        const id = ids.get(element) ?? ++serial
        ids.set(element, id)
        return { id, element }
      })
    },
    { flush: 'post' }
  )
  return blocks
}
