/**
 * Die Daten der Kern-Erweiterung `checks` samt ihren Operationen, für Haupt und Preload. Getrennt von `./index.ts`, damit
 * die Schemas nicht im Einstieg der Oberfläche landen (`npm run budget`). Einen eigenen Vertrag hat sie nicht.
 */
import { definePlugin, withContract } from '../define'
import { checksPlugin } from './index'
import { checkOperations } from './operations'

export const checksWithContract = withContract(definePlugin({ ...checksPlugin, operations: checkOperations }), {})
