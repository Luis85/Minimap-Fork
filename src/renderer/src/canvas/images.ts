import type { CanvasFilePreview } from '../../../shared/contract/canvas'

/** Bildadresse für einen Dateiknoten oder einen Gruppenhintergrund. */
export function imageOf(files: Record<string, CanvasFilePreview>, path: string): string | undefined {
  const preview = files[path]?.preview
  return preview?.kind === 'image' ? preview.url : undefined
}
