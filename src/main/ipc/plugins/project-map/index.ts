import { projectMapWithContract } from '../../../../shared/plugins/project-map/contract'
import { defineMainPlugin } from '../define'

/** Noch ohne eigene Routen: Der Bereich läuft bis zu seinem Umzug über den Kern. */
export const projectMapMain = defineMainPlugin(projectMapWithContract, { routes: () => ({}) })
