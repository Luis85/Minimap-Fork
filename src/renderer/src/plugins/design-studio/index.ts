/**
 * Renderer-Teil des Design-Studios (erweiterungen/36): bietet der Prüfspalte den Prüftab an (`visual-check`). Seite,
 * Ribbon-Bereich und Liste stehen noch im Rahmen des Kerns; sie ziehen in den folgenden Schritten des Tickets hierher.
 */
import { designStudioPlugin } from '../../../../shared/plugins/design-studio'
import { defineRendererPlugin } from '../define'
import { studioVisualCheck } from './visual-check'

export const designStudioRenderer = defineRendererPlugin(designStudioPlugin, {
  pages: {},
  capabilities: { 'visual-check': studioVisualCheck }
})
