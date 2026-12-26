import { whiteboardWithContract } from '../../../../shared/plugins/whiteboard/contract'
import { defineMainPlugin } from '../define'

/** Noch ohne eigene Routen: Der Bereich läuft bis zu seinem Umzug über den Kern. */
export const whiteboardMain = defineMainPlugin(whiteboardWithContract, { routes: () => ({}) })
