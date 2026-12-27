/**
 * Eine laufende App über dem Journal der Erteilungen (agenten-zugriff/45), bedient wie in echt: über die Kanäle des Fensters
 * und `minimap token` an der Tür. Die Datei des Tests ruft selbst `useComposeFolder`.
 */
import { platform } from '@src/main/adapters/platform'
import { expect, onTestFinished, vi } from 'vitest'
import { compose } from '@src/main/app/compose'
import type { QuitStep } from '@src/main/app/quit-flow'
import { runMinimapCli } from '@src/main/app/minimap-cli'
import type { PreGrantedAccess } from '@src/main/agent-api'
import type { GrantJournalFile } from '@src/main/ports/grant-journal'
import type { ClientId } from '@src/shared/agent-api/caller'
import { clientTokens } from '@src/shared/contract/client-tokens'
import { settings } from '@src/shared/contract/settings'
import { memoryAgentDoor } from '@tests/fakes/agent-door'
import { memoryClientTokenFile } from '@tests/fakes/client-tokens'
import { memoryFiles } from '@tests/fakes/memory-files'
import { memoryGrantJournalFile } from '@tests/fakes/grant-journal'
import { fakeShell, parts, run, settle } from './compose-fakes'

const PAGE = { id: 1, pageId: 1 }

/** Eine laufende App mit Fenster und Tür über `file`; `stop` beendet sie wie beim Beenden der App. */
export async function startedOver(
  file: GrantJournalFile,
  tokenFile = memoryClientTokenFile(),
  more: Partial<ReturnType<typeof parts>> = {}
) {
  const { shell, invoke, send } = fakeShell()
  const door = memoryAgentDoor()
  const app = compose(
    {
      ...parts(platform.id),
      grantJournalFile: () => file,
      clientTokenFile: () => tokenFile,
      agentDoorHost: () => door.host,
      files: { ...memoryFiles({}), folderAt: async () => true },
      ...more
    },
    shell
  )
  let stopped = false
  const stop = () => {
    if (!stopped) app.dispose()
    stopped = true
  }
  onTestFinished(stop)
  /** Beendet sie wie „Beenden“: mit jedem Schritt, der vorher noch etwas speichert. */
  const quit = async () => {
    stopped = true
    for (const { run: step } of (app as typeof app & { quitSteps(): QuitStep[] }).quitSteps()) await step()
  }
  await settle()

  const cli = async (argv: string[], token?: string) => {
    const said = await runMinimapCli({
      argv: [...argv, '--json'],
      env: { MINIMAP_LANGUAGE: 'de', ...(token && { MINIMAP_CLIENT_TOKEN: token }) },
      cwd: run.folder,
      locale: 'de',
      interactive: true,
      door: door.client,
      serve: {
        linuxRoot: false,
        launcher: { launch: vi.fn() },
        door: door.client,
        signals: process,
        say: { out: () => {}, error: () => {} }
      }
    })
    return JSON.parse(String(said.stdout)) as { ok: boolean; reason?: string; result?: Record<string, unknown> }
  }
  const setAccess = (value: PreGrantedAccess) => send(settings.set.channel, PAGE, { key: 'agentApiAccess', value })
  /** Ein Token aus dem Fenster; die Zeile dazu ist schon geschrieben. */
  async function tokenOfWindow() {
    const made = (await invoke(clientTokens.create.channel, PAGE, { name: 'Codex' })) as {
      token: string
      entry: { clientId: ClientId }
    }
    const holder = { kind: 'client', clientId: made.entry.clientId } as const
    return { token: made.token, holder, key: `client:${made.entry.clientId}` }
  }
  /** Ein Client, der um „Sehen“ gebeten hat, wie nach seinem ersten Aufruf. */
  async function asking() {
    const client = await tokenOfWindow()
    expect(await cli(['ecs', 'inspect'], client.token)).toMatchObject({ reason: 'access-pending' })
    return client
  }
  const call = (contract: { channel: string }, input?: unknown) => invoke(contract.channel, PAGE, input)
  /** Eine Nachricht des Fensters, etwa `settings.set`. */
  const tell = async (contract: { channel: string }, input: unknown) => {
    send(contract.channel, PAGE, input)
    await settle()
  }
  return { stop, quit, tokenFile, cli, call, send: tell, setAccess, tokenOfWindow, asking }
}

/** Dieselbe App über einem Journal im Speicher, das der Test liest und stört. */
export async function started(
  file = memoryGrantJournalFile(),
  tokenFile = memoryClientTokenFile(),
  more: Partial<ReturnType<typeof parts>> = {}
) {
  return { ...(await startedOver(file, tokenFile, more)), file }
}
export type App = Awaited<ReturnType<typeof started>>

/** Was `act` ins Journal schreibt, ohne Nummer und Zeit. */
export async function linesOf({ file }: App, act: () => unknown) {
  const from = file.entries.length
  await act()
  await settle()
  return file.entries.slice(from).map(({ seq: _seq, at: _at, ...fact }) => fact)
}
/** „Erteilen“ auf der Karte. */
export const card = (holder: object, level = 'see', duration = '15m') => ({ holder, level, duration })
