/**
 * Verknüpfungen von Sessions mit Tickets, die nach dem Start scheiterten, je
 * Umgebung. Sie bleiben, bis sie gelingen oder verworfen werden: über ein
 * Neuladen des Fensters hinweg und für alle Fenster der Umgebung, nicht über
 * einen Neustart der App. Die Datei des Tickets ist die Wahrheit; das hier ist
 * nur die Erinnerung, es noch einmal zu versuchen.
 */
import type { PendingLink } from '../contract/workflow'

/** So viele hält die App je Umgebung höchstens; die ältesten fallen weg. */
const MAX_PENDING_LINKS = 100

type LinkPlace = Pick<PendingLink, 'sessionId' | 'path'>
/** Eine Session kann mehrere Ziele haben (remote-control/536); jedes steht für sich. */
export const samePending = (a: LinkPlace, b: LinkPlace): boolean => a.sessionId === b.sessionId && a.path === b.path
/** Wartet für dasselbe Ziel noch die Verknüpfung eines Starts, bleiben ihre Bedeutung und ihre Zielspalte (536). */
export function withWaiting<T extends PendingLink>(link: T, waiting: readonly PendingLink[]): T {
  const start = waiting.find((one) => samePending(one, link))
  return start && !start.linked ? { ...link, linked: undefined, stage: link.stage ?? start.stage } : link
}
const keyOf = ({ sessionId, path }: LinkPlace): string => JSON.stringify([sessionId, path])

const byEnvironment = new Map<string, Map<string, PendingLink>>()

export function pendingLinks(environmentPath: string): PendingLink[] {
  return [...(byEnvironment.get(environmentPath)?.values() ?? [])]
}

export function rememberLink(environmentPath: string, link: PendingLink): PendingLink[] {
  const links = byEnvironment.get(environmentPath) ?? new Map<string, PendingLink>()
  links.delete(keyOf(link))
  links.set(keyOf(link), {
    sessionId: link.sessionId,
    path: link.path,
    ...(link.stage ? { stage: link.stage } : {}),
    ...(link.feature ? { feature: true as const } : {}),
    ...(link.linked ? { linked: true as const } : {})
  })
  while (links.size > MAX_PENDING_LINKS) links.delete(links.keys().next().value!)
  byEnvironment.set(environmentPath, links)
  return pendingLinks(environmentPath)
}

export function forgetLink(environmentPath: string, link: LinkPlace): PendingLink[] {
  const links = byEnvironment.get(environmentPath)
  links?.delete(keyOf(link))
  if (links && !links.size) byEnvironment.delete(environmentPath)
  return pendingLinks(environmentPath)
}
