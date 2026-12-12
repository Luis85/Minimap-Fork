import { shallowRef, watch, type Ref } from 'vue'
import { PREVIEW_IMAGE_BYTES } from '../../../shared/explorer'
import type { FilesMessages } from '../../../shared/i18n/de/files'
import { api } from '../app/api'
import { documentImage } from '../preview/document-image'
import type { MarkdownContext } from '../preview/markdown-profile'
import { useMessages } from './use-i18n'

/** Die Ansicht besitzt die Blob-Adresse. Ein Betrachter kann diese Daten bis zum Dokumentwechsel benutzen. */
export interface DocumentImage {
  element: HTMLImageElement
  url: string
  alt: string
  title: string
  path?: string
  blob: Blob
}

type Labels = FilesMessages['markdown']
const maxImages = 64
const totalLimit = PREVIEW_IMAGE_BYTES * 2

function fallback(node: HTMLElement, texts: Labels, reason: keyof Labels['imageProblem']) {
  const alt = node.dataset['alt'] || node.title
  node.className = 'image-note'
  node.textContent = texts.image(alt) + ' · ' + texts.imageProblem[reason]
}

function show(node: HTMLElement, source: DocumentImage, texts: Labels, signal: AbortSignal, onLoad: () => void) {
  const { element, url, alt, title } = source
  element.alt = alt
  if (title) element.title = title
  element.decoding = 'async'
  element.addEventListener('load', onLoad, { once: true, signal })
  element.addEventListener('error', () => fallback(node, texts, 'failed'), { once: true, signal })
  element.src = url
  node.className = 'document-image'
  node.replaceChildren(element)
}

export function useDocumentImages(
  article: Readonly<Ref<HTMLElement | null>>,
  props: { html: string; context: MarkdownContext }
) {
  const messages = useMessages()
  const images = shallowRef<DocumentImage[]>([])
  watch(
    [article, () => props.html, () => props.context.path, () => props.context.profile, messages],
    ([root, html, path, profile, t], _, cleanup) => {
      images.value = []
      if (!root || profile === 'inbox' || !html.includes('data-image-source=')) return
      const texts = t.files.markdown
      const controller = new AbortController()
      const records: DocumentImage[] = []
      let remaining = totalLimit
      cleanup(() => {
        controller.abort()
        for (const { element, url, alt } of records) {
          const note = element.parentElement
          if (note) {
            note.className = 'image-note'
            note.textContent = texts.image(alt || note.title)
          }
          URL.revokeObjectURL(url)
        }
      })

      async function load(node: HTMLElement) {
        if (node.hasAttribute('data-oversize')) return fallback(node, texts, 'too-large')
        const result = await documentImage(node.dataset['imageSource']!, path, (address) =>
          api.preview.documentImage(address)
        )
        if (controller.signal.aborted) return
        if ('reason' in result) return fallback(node, texts, result.reason)
        remaining -= result.data.byteLength
        if (remaining < 0) return fallback(node, texts, 'too-large')
        const blob = new Blob([Uint8Array.from(result.data)], { type: result.mimeType })
        const url = URL.createObjectURL(blob)
        const image: DocumentImage = {
          element: node.ownerDocument.createElement('img'),
          url,
          alt: node.dataset['alt'] ?? '',
          title: node.dataset['caption'] ?? '',
          blob,
          ...('path' in result ? { path: result.path } : {})
        }
        records.push(image)
        show(node, image, texts, controller.signal, () => {
          if (controller.signal.aborted) return
          image.element.dataset['loaded'] = 'true'
          images.value = records.filter((record) => record.element.dataset['loaded'] === 'true')
        })
      }

      async function loadAll(nodes: NodeListOf<HTMLElement>) {
        for (const [index, node] of nodes.entries()) {
          if (controller.signal.aborted) break
          if (index >= maxImages || remaining <= 0) fallback(node, texts, 'too-large')
          else await load(node)
        }
      }
      void loadAll(root.querySelectorAll<HTMLElement>('.image-note[data-image-source]'))
    },
    { flush: 'post' }
  )
  return images
}
