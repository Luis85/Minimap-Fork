import { projectMapPlugin } from '../../../../shared/plugins/project-map'
import { defineRendererPlugin } from '../define'

/** Noch ohne Beiträge: Den Bereich zeigt bis zu seinem Umzug der Rahmen. */
export const projectMapRenderer = defineRendererPlugin(projectMapPlugin, { pages: {} })
