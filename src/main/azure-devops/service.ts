/**
 * Verbinden eines Ordners mit einem Projekt in Azure DevOps (azure-devops/02, ADR 0050). `connect` ist die Bestätigung
 * des Nutzers auf diesem Rechner: Erst danach geht ein Aufruf an den Dienst, und erst nach gelungener Prüfung entstehen
 * Datei und Bestätigung. Eine Verbindung, die nur in der Datei steht, löst nichts aus. Je Ordner läuft eine Änderung,
 * über alle Fenster.
 */
import type { AbsolutePath } from '../../shared/brands'
import { checkedConnection, sameConnection, type AzureConnection } from '../../shared/azure-devops/connection'
import { azureOrigin } from '../../shared/azure-devops/origin'
import type { ConnectionReason } from '../../shared/azure-devops/reasons'
import type { ConnectionState } from '../../shared/azure-devops/state'
import type { AzureDevOps, ReadOriginUrl } from '../ports/azure-devops'
import type { Disposable } from '../ports/disposable'
import type { Confirmation, Confirmations } from './confirmations'
import { connectionFile, type ConnectionFiles, type StoredConnection } from './connection-file'

type ConnectionOutcome = { value: ConnectionState } | { reason: ConnectionReason }

export interface AzureConnectionsParts {
  azure: AzureDevOps
  readOrigin: ReadOriginUrl
  files: ConnectionFiles
  confirmations: Confirmations
}

interface AzureConnections extends Disposable {
  state(root: AbsolutePath): Promise<ConnectionState>
  /** `signal`: Das Fenster, das prüfen lässt, ist zu Ende. */
  connect(root: AbsolutePath, input: AzureConnection, signal: AbortSignal): Promise<ConnectionOutcome>
  /** Bricht die Prüfung ab und wartet, bis sie zu Ende ist. */
  cancel(root: AbsolutePath): Promise<void>
  /** Nur die Verbindung, die der Nutzer sieht: Nennt die Datei inzwischen eine andere, bleibt sie. */
  disconnect(root: AbsolutePath, input: AzureConnection): Promise<ConnectionOutcome>
  /** Die Verbindung, wenn die Datei sie nennt und sie auf diesem Rechner bestätigt ist: Nur sie darf an den Dienst. */
  confirmed(root: AbsolutePath): Promise<Confirmation | undefined>
}

/** Was in einem Ordner gerade läuft; `connection` nur bei einer Prüfung. */
interface Running {
  connection?: AzureConnection
  controller: AbortController
  /** Fertig, gleich wie es ausging. */
  ended?: Promise<unknown>
}

export function createAzureConnections(parts: AzureConnectionsParts): AzureConnections {
  const { azure, readOrigin, files, confirmations } = parts
  const running = new Map<AbsolutePath, Running>()

  async function suggestion(root: AbsolutePath): Promise<ConnectionState> {
    const origin = azureOrigin(await readOrigin(root))
    if (!origin) return { kind: 'none' }
    return { kind: 'none', suggestion: { organization: origin.organization, project: origin.project } }
  }

  async function state(root: AbsolutePath): Promise<ConnectionState> {
    const checking = running.get(root)?.connection
    if (checking) return { kind: 'checking', connection: checking }
    const connection = (await connectionFile(files, root).read())?.connection
    if (!connection) return suggestion(root)
    const before = (await confirmations.of(root))?.connection
    if (sameConnection(connection, before)) return { kind: 'connected', connection }
    return { kind: 'unconfirmed', connection, ...(before && { before }) }
  }

  /** Eine Änderung je Ordner; `run` bekommt den Eintrag, den `cancel` abbricht. */
  async function alone(
    root: AbsolutePath,
    entry: Running,
    run: () => Promise<ConnectionReason | undefined>
  ): Promise<ConnectionOutcome> {
    if (running.has(root)) return { reason: 'busy' }
    running.set(root, entry)
    const work = run().finally(() => running.delete(root))
    entry.ended = work.catch(() => undefined)
    const reason = await work
    return reason ? { reason } : { value: await state(root) }
  }

  /**
   * Nach der Prüfung: Datei, dann Bestätigung. Geht die Bestätigung nicht, verschwindet auch eine neue Datei wieder.
   * `projectName`: So nennt der Dienst das Projekt; so steht es auch in einer neuen Datei.
   */
  async function save(
    root: AbsolutePath,
    input: AzureConnection,
    checked: StoredConnection,
    projectName: string
  ): Promise<ConnectionReason | undefined> {
    const file = connectionFile(files, root)
    if (checked.connection) {
      // Die geteilte Datei bleibt, wie sie ist; sie muss nur noch dieselbe Verbindung nennen.
      const now = (await file.read())?.connection
      if (!now || !sameConnection(input, now)) return 'changed'
      return (await confirmations.set(root, { connection: now, projectName })) ? undefined : 'not-saved'
    }
    const connection = checkedConnection({ ...input, project: projectName }) ?? input
    const written = await file.write(connection, checked.version)
    if (written === undefined) return 'not-saved'
    if (await confirmations.set(root, { connection, projectName })) return undefined
    await file.remove(written)
    return 'not-saved'
  }

  async function check(
    root: AbsolutePath,
    connection: AzureConnection,
    signal: AbortSignal
  ): Promise<ConnectionReason | undefined> {
    const stored = await connectionFile(files, root).read()
    if (!stored) return 'not-saved'
    if (stored.connection && !sameConnection(connection, stored.connection)) return 'changed'
    const answer = await azure.project(connection, signal)
    if (signal.aborted) return 'cancelled'
    return 'reason' in answer ? answer.reason : save(root, connection, stored, answer.value.name)
  }

  return {
    state,

    async connect(root, input, signal) {
      const connection = checkedConnection(input)
      if (!connection) return { reason: 'invalid' }
      const controller = new AbortController()
      const both = AbortSignal.any([controller.signal, signal])
      return alone(root, { connection, controller }, () => check(root, connection, both))
    },

    async cancel(root) {
      const entry = running.get(root)
      entry?.controller.abort()
      await entry?.ended
    },

    disconnect(root, input) {
      return alone(root, { controller: new AbortController() }, async () => {
        const file = connectionFile(files, root)
        const { connection, version } = (await file.read()) ?? {}
        if (!version || !sameConnection(input, connection)) return 'changed'
        // Erst die Bestätigung: Bliebe nur sie zurück, gälte dieselbe Datei nach dem nächsten Pull ungefragt.
        if (!(await confirmations.set(root, undefined))) return 'not-saved'
        return (await file.remove(version)) ? undefined : 'not-saved'
      })
    },

    async confirmed(root) {
      const now = await state(root)
      if (now.kind !== 'connected') return undefined
      // Aufrufe und Dateien folgen der Schreibweise der Datei.
      return { connection: now.connection, projectName: (await confirmations.of(root))?.projectName }
    },

    dispose() {
      for (const { controller } of running.values()) controller.abort()
    }
  }
}
