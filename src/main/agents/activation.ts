/** E89, E102, E154: Inhalt und Stufe der Aktivierung eines Agenten auf diesem Rechner. */
import * as v from 'valibot'
import { covers, GRANT_LEVELS, type GrantLevel } from '../../shared/agent-api/access'
import { readProfileDocument } from '../../shared/agent-profiles/read'
import type { AgentDefinition } from '../../shared/agents/model'
import { compareText } from '../../shared/util/compare'
import type { EnvironmentFiles } from '../ports/environment-files'

/** Eine eigene tree.json zählt im Wortlaut, sonst der mitgelieferte Baum. Werkzeuge haben eine eigene Aktivierung. */
export function revisionOf(files: Pick<EnvironmentFiles, 'hash'>, agent: AgentDefinition): string {
  const covered = [agent.id, agent.profile ?? '', agent.treeSource ?? agent.tree]
  if (agent.origin === 'project') covered.push([...(agent.tools ?? [])].sort(compareText))
  return files.hash.sha256OfText(JSON.stringify(covered))
}

/** Ohne gültige Freigabe bleibt dem Agenten nur die Ansicht. */
export function effectiveLevel(requested: GrantLevel, granted: GrantLevel = 'view'): GrantLevel {
  return covers(granted, requested) ? requested : granted
}

/** Der Wunsch an das Tor ist unabhängig vom Berechtigungsprofil der CLI. */
export function requestedLevel(profile: string): GrantLevel {
  const head = readProfileDocument(profile)
  if ('reason' in head) return 'view'
  const requested = head.data['agent_api_access']
  return v.is(v.picklist(GRANT_LEVELS), requested) ? requested : 'view'
}
