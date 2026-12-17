/**
 * Die Adresse eines Clickdummys (technik/250): Teile, getrennt durch `&`, in beliebiger Reihenfolge. Ein angemeldeter
 * Zustand (`#dialog`), angemeldete Randfälle (`#leer`), `last` für die Lastdaten und `panel` für das Panel „Prototyp“,
 * etwa `#dialog&leer&panel`. Unbekannte Teile zählen nicht.
 */

/** Was der Hash festhält. `state` fehlt, wenn er keinen angemeldeten Zustand nennt. */
export interface HashView {
  state: string | undefined
  edgeCases: string[]
  load: boolean
  panel: boolean
}

/** Die Namen, die ein Clickdummy angemeldet hat. */
interface KnownNames {
  states: readonly string[]
  edgeCases: readonly string[]
}

const decoded = (part: string): string => {
  try {
    return decodeURIComponent(part)
  } catch {
    return part
  }
}

export function readHash(hash: string, names: KnownNames): HashView {
  const parts = new Set(hash.replace(/^#/, '').split('&').filter(Boolean).map(decoded))
  return {
    state: [...parts].find((part) => names.states.includes(part)),
    // In der Reihenfolge der Anmeldung, damit gleiche Randfälle gleich verglichen und geschrieben werden.
    edgeCases: names.edgeCases.filter((name) => parts.has(name)),
    load: parts.has('last'),
    panel: parts.has('panel')
  }
}

export function writeHash(view: HashView): string {
  const parts = [
    ...(view.state ? [view.state] : []),
    ...view.edgeCases,
    ...(view.load ? ['last'] : []),
    ...(view.panel ? ['panel'] : [])
  ]
  return parts.length ? `#${parts.map(encodeURIComponent).join('&')}` : ''
}
