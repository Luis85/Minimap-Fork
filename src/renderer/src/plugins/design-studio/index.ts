/**
 * Renderer-Teil des Design-Studios (erweiterungen/36). Seite, Ribbon-Bereich, Liste und Prüfspalte stehen noch im
 * Rahmen des Kerns; sie ziehen in den folgenden Schritten des Tickets hierher.
 */
import { designStudioPlugin } from '../../../../shared/plugins/design-studio'
import { defineRendererPlugin } from '../define'

export const designStudioRenderer = defineRendererPlugin(designStudioPlugin, { pages: {} })
