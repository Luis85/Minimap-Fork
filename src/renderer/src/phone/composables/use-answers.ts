/**
 * Was dieses Handy auf Anfragen geantwortet hat (remote-control/367): Sagt der Rechner zu, ist die Anfrage hier erledigt,
 * auch wenn ein vorher begonnenes Lesen sie noch einmal bringt. Bleibt sie danach offen, steht sie wieder da.
 */
import { onScopeDispose, shallowRef } from 'vue'
import type { RemoteRequest, RemoteView } from '../../../../shared/remote'
import type { Given } from '../chat/ask-words'

/** So lange steht nach der Zusage da, was erlaubt oder abgelehnt ist. */
export const TOLD_MS = 3_000
/** So lange darf der Rechner eine angenommene Anfrage noch als offen nennen. */
const LINGER_MS = 3_000

export const requestKeyOf = ({ requestId, actionId }: RemoteRequest): string => `${requestId} ${actionId}`

export function useAnswers() {
  /** Diese Antwort ist unterwegs; so lange bleibt ihre Anfrage stehen. */
  const underway = shallowRef<Given>()
  /** Die zuletzt angenommene, solange die Zeile dazu dasteht. */
  const told = shallowRef<Given>()
  const accepted = shallowRef<ReadonlySet<string>>(new Set())
  const lingering = new Map<string, ReturnType<typeof setTimeout>>()
  let fading: ReturnType<typeof setTimeout> | undefined

  function forget(key: string): void {
    clearTimeout(lingering.get(key))
    lingering.delete(key)
    accepted.value = new Set([...accepted.value].filter((one) => one !== key))
  }
  function quiet(): void {
    clearTimeout(fading)
    told.value = undefined
  }
  function accept(given: Given): void {
    accepted.value = new Set([...accepted.value, requestKeyOf(given.request)])
    quiet()
    told.value = given
    fading = setTimeout(quiet, TOLD_MS)
  }
  /** Ein Lesen beginnt; das Ergebnis gleicht ab, was vorher schon angenommen war. */
  function reading(): (read: RemoteView) => void {
    const before = accepted.value
    return ({ requests = [] }) => {
      const open = new Set(requests.map(requestKeyOf))
      for (const key of before) {
        if (!open.has(key)) forget(key)
        else if (!lingering.has(key))
          lingering.set(
            key,
            setTimeout(() => forget(key), LINGER_MS)
          )
      }
    }
  }
  /** Der Stand ohne die Anfragen, die hier schon beantwortet sind. */
  function without(view: RemoteView | undefined): RemoteView | undefined {
    const requests = view?.requests?.filter((request) => !accepted.value.has(requestKeyOf(request)))
    if (!view || !requests || requests.length === view.requests?.length) return view
    const goesOn = !requests.length && view.status === 'needs-you'
    return { ...view, requests, ...(goesOn && { status: 'running' as const }) }
  }
  onScopeDispose(() => {
    clearTimeout(fading)
    for (const timer of lingering.values()) clearTimeout(timer)
  })
  return { underway, told, quiet, accept, reading, without }
}
