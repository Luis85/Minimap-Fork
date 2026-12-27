/**
 * Was der Rechner gerade tut, während am Handy eine Session beginnt (remote-control/296). Das Handy erfährt nur diese
 * Wörter, nie einen Pfad oder eine Ausgabe von Git.
 */
import * as v from 'valibot'

/** In der Reihenfolge, in der sie geschehen. */
export const START_STEPS = ['checking', 'fetching', 'folder', 'preparing', 'agent'] as const
export const startStep = v.picklist(START_STEPS)
export type StartStep = v.InferOutput<typeof startStep>

/** `steps`: was zu diesem Start gehört, soweit es feststeht; was vor `running` steht, ist erledigt. */
export const startProgress = v.object({ steps: v.array(startStep), running: startStep })
export type StartProgress = v.InferOutput<typeof startProgress>

/** Was von Anfang an feststeht; ob ein Branch fehlt oder Befehle laufen, zeigt sich erst unterwegs. */
export const firstSteps = (newFolder: boolean): StartStep[] =>
  newFolder ? ['checking', 'folder', 'agent'] : ['checking', 'agent']
