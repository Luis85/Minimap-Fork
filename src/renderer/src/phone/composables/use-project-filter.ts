import { computed } from 'vue'
import { usePhone } from './use-phone'

/**
 * Welches Projekt eine Liste zeigt. `chosen`: das der Startseite, solange die Liste es nennt oder es am Rechner offen
 * ist; sonst gelten alle statt einer leeren Liste. Nur dann steht über der Liste ein Filter mit `names`.
 */
export function useProjectFilter(listed: () => string[]) {
  const { projects } = usePhone()
  const { name, filter, open } = projects
  const chosen = computed(() => {
    const { value } = name
    return listed().includes(value) || open.value.some((project) => project.name === value) ? value : ''
  })
  const names = computed(() => (chosen.value ? [] : listed()))
  const project = computed({
    get: () => chosen.value || (names.value.includes(filter.value) ? filter.value : ''),
    set: (value) => (filter.value = value)
  })
  return { chosen, project, names }
}
