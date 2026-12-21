import { api } from '../app/api'
import { externalPaths } from '../outside-import/selection'
import { useImportStore } from '../stores/outside-import'
import { useViewStore } from '../stores/view'

export function useImportDrop() {
  const store = useImportStore()
  const view = useViewStore()
  function over(event: DragEvent) {
    if (event.dataTransfer?.types.includes('Files')) {
      event.preventDefault()
      event.dataTransfer.dropEffect = 'copy'
    }
  }
  async function receive(event: DragEvent | ClipboardEvent, target?: string) {
    const data = 'dataTransfer' in event ? event.dataTransfer : event.clipboardData
    const paths = externalPaths(data, (file) => api.pathOfFile(file))
    if (!paths.length) return
    event.preventDefault()
    event.stopPropagation()
    const selection = await store.select('paths', paths, target)
    if (selection && view.page !== 'imports') await view.navigate({ type: 'page', kind: 'imports' })
  }
  return { over, receive }
}
