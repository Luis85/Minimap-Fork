/**
 * Die Daten der Kern-Erweiterung `checks` samt ihren Operationen, für Haupt und Preload. Getrennt von `./index.ts`, damit
 * die Schemas nicht im Einstieg der Oberfläche landen (`npm run budget`).
 */
import { operationRequest } from '../../contract/operation-request'
import { definePlugin, withContract } from '../define'
import { checksPlugin } from './index'
import { checkOperations, checksMetrics } from './operations'

/** Die Laufzeiten liest das Fenster über dieselbe Operation wie ein Agent (checks/08). */
export const checks = { metrics: operationRequest(checksMetrics) }

export const checksWithContract = withContract(definePlugin({ ...checksPlugin, operations: checkOperations }), {
  checks
})
