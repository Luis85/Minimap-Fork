/**
 * Die Daten der Kern-Erweiterung `pull-requests` samt ihrem Vertrag und ihren Operationen der Agenten-API (git/14), für Haupt, Preload und
 * `src/shared/contract/index.ts`. Getrennt von `./index.ts`, damit die Schemas nicht im Einstieg der Oberfläche
 * landen (`npm run budget`).
 */
import { pullRequests } from '../../contract/pull-requests'
import { definePlugin, withContract } from '../define'
import { pullRequestsPlugin } from './index'
import { pullRequestOperations } from './operations'

const plugin = definePlugin({ ...pullRequestsPlugin, operations: pullRequestOperations })

export const pullRequestsWithContract = withContract(plugin, { pullRequests })

/** Dieselbe Liste mit den einzelnen Eingabe- und Antworttypen für die Geräteansichten. */
export { pullRequestOperations }
