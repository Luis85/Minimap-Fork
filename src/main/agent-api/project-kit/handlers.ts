/**
 * Die Handler von „Das Projekt-Kit einrichten“ (geteilte-domaene/11). Den Zustand liest jeder mit der Stufe Sehen; Diff,
 * Schreiben und Entfernen erreicht nur das Fenster, jeden anderen weist das Tor mit `human-only` ab. Gelesen und
 * geschrieben wird über den Dienst der Umgebung; hier steht nur die Form der Antwort.
 */
import type {
  projectKitPreview,
  projectKitRemove,
  projectKitStatus,
  projectKitWrite
} from '../../../shared/agent-api/operations/set-up-the-project-kit'
import type { EnvironmentServices, KernelServices } from '../../ports/environment-services'
import { callerScope, type OperationHandler } from '../gate'

export interface ProjectKitHandlerParts {
  services: EnvironmentServices<Pick<KernelServices, 'projectKit'>>
}

export function projectKitHandlers({ services }: ProjectKitHandlerParts) {
  const status: OperationHandler<typeof projectKitStatus> = {
    scope: callerScope,
    run: ({ caller, scope: { environment } }) =>
      services.use('projectKit', { caller, environment }, async (kit) => {
        const found = await kit.status()
        return 'reason' in found ? found : { ok: true, value: found }
      })
  }
  const preview: OperationHandler<typeof projectKitPreview> = {
    scope: callerScope,
    run: ({ caller, scope: { environment }, input: { action } }) =>
      services.use('projectKit', { caller, environment }, async (kit) => {
        const shown = await kit.preview(action)
        return 'reason' in shown ? shown : { ok: true, value: shown }
      })
  }
  const write: OperationHandler<typeof projectKitWrite> = {
    scope: callerScope,
    run: ({ caller, scope: { environment }, input }) =>
      services.use('projectKit', { caller, environment }, async (kit) => {
        const written = await kit.write(input)
        return 'reason' in written ? written : { ok: true, value: written }
      })
  }
  const remove: OperationHandler<typeof projectKitRemove> = {
    scope: callerScope,
    run: ({ caller, scope: { environment }, input }) =>
      services.use('projectKit', { caller, environment }, async (kit) => {
        const removed = await kit.remove(input)
        return 'reason' in removed ? removed : { ok: true, value: removed }
      })
  }
  return {
    'project-kit.status': status,
    'project-kit.preview': preview,
    'project-kit.write': write,
    'project-kit.remove': remove
  } as const
}
