import { computed, type ComputedRef } from 'vue'
import { usePhone } from './use-phone'

/**
 * Das gewählte Projekt, wie es über einer Liste steht: erst, wenn die Liste es nennt oder es am Rechner offen ist. Bis dahin
 * leer, denn ob dieses Gerät es noch sehen darf, ist offen (remote-control/150).
 */
export function useChosenProject(listed: () => readonly string[]): ComputedRef<string> {
  const { name, open } = usePhone().projects
  return computed(() => {
    const { value } = name
    return listed().includes(value) || open.value.some((project) => project.name === value) ? value : ''
  })
}
