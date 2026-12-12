import { lookup } from 'node:dns/promises'
import { request } from 'node:https'
import { BlockList, isIPv4 } from 'node:net'
import { pullsEndpoint, workflowEndpoint, type ExternalRequest } from '../../../shared/workflows/external'
import type { WorkflowHttp } from '../../ports/workflow-http'

const denied = { reason: 'denied' } as const
const unknown = { reason: 'unknown' } as const
const local = new BlockList()
for (const [address, bits] of [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.0.2.0', 24],
  ['192.88.99.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['198.51.100.0', 24],
  ['203.0.113.0', 24],
  ['224.0.0.0', 3]
] as const)
  local.addSubnet(address, bits)

/** Eine einzige geprüfte IPv4-Adresse. TLS prüft den ursprünglichen Namen, ohne zweite Namensauflösung. */
export function publicAddress(address: string) {
  return isIPv4(address) && !local.check(address)
}
function headers(input: ExternalRequest, host: string, token: string | undefined) {
  const fields: Record<string, string> = { Host: host, 'User-Agent': 'Minimap-Workflows', Accept: 'application/json' }
  if (input.method !== 'GET') fields['Content-Type'] = 'application/json'
  if (token) fields['Authorization'] = 'Bearer ' + token
  return fields
}

export const workflowHttp: WorkflowHttp = {
  async send(input, token, signal, stillAllowed) {
    const url = workflowEndpoint(input.target)
    if (!url || signal.aborted) return denied
    if (token && (!pullsEndpoint.test(input.target) || input.mode !== 'pull' || input.method !== 'POST')) return denied
    if (input.mode === 'pull' && !token) return denied
    const result = await lookup(url.hostname, { family: 4 }).catch(() => undefined)
    if (!result || !publicAddress(result.address)) return denied
    if (!(await stillAllowed()) || signal.aborted) return denied
    return new Promise((resolve) => {
      try {
        const req = request(
          {
            hostname: result.address,
            servername: url.hostname,
            port: 443,
            path: url.pathname,
            agent: false,
            method: input.method,
            signal,
            rejectUnauthorized: true,
            headers: headers(input, url.hostname, token)
          },
          (response) => {
            // Kein Weiterleiten und keine fremden Antwortdaten bis zur Oberfläche.
            response.destroy()
            resolve(response.statusCode ? { status: response.statusCode } : unknown)
          }
        )
        req.on('error', () => resolve(unknown))
        req.end(input.body || undefined)
      } catch {
        resolve(unknown)
      }
    })
  }
}
