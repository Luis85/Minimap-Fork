/**
 * `minimap serve` in der CLI (agenten-zugriff/31, 32): startet das Programm der App ohne Fenster und bleibt mit
 * ihm im Vordergrund. Der einzige Befehl der CLI, der etwas startet.
 *
 * Ablauf: Antwortet die Tür dieses Profils schon, läuft der Kern, und der Befehl endet mit 0. Sonst startet er den Kern
 * als Kind, meldet als Wort, sobald er bereit ist, und endet mit ihm. Strg+C geht als Zeile an den Kern, nie als
 * Signal. Beim Dienstende sendet die CLI unter Linux stattdessen `service-stop` (E308). Sonst baut der Kern geordnet ab, oder er nennt, was ihn hält, und läuft weiter; ein zweites kurz darauf beendet ihn trotzdem.
 * Das zählt der Kern (`serve-core.ts`), die CLI beendet ihn nie selbst. Stirbt sie, endet die Eingabe des Kerns, und er
 * endet, sobald ihn nichts mehr hält.
 *
 * `--folder` öffnet Umgebungen ohne Fenster (agenten-zugriff/47). Geprüft werden die Ordner hier, bevor etwas startet:
 * Lässt sich einer nicht öffnen, ist es `folder-not-found`, mit dem Pfad. Einem Kern, der schon läuft, gibt der Befehl
 * keinen Ordner, denn dort öffnet nur ein Client-Token einen; auf stderr steht dann je Ordner, ob er schon offen ist.
 *
 * Bittet ein Aufrufer um eine Stufe, fragt der Befehl den Menschen im Terminal (`serve-questions.ts`, agenten-zugriff/46),
 * aber nur an einem interaktiven; sonst bleibt die Anfrage offen.
 *
 * Zwischen den Rückfragen steht dort das Menü mit dem mitlaufenden Protokoll, den Ereignissen und der Leistung
 * (`serve-menu.ts`, remote-control/482, 516).
 *
 * `--remote` gibt genau diese Ordner frei (remote-control/85). Läuft der Kern schon, bekommt er die Auswahl nicht, und der
 * Befehl endet mit `core-running`: Eine Freigabe entsteht nur mit dem Start.
 *
 * Scheitert der Start, nennt sie einen Grund aus einer geschlossenen Menge (`ServeReason` in
 * `shared/agent-api/own-commands.ts`): `app-not-found` mit Exitcode 4, alles andere mit 1.
 */
import {
  SERVICE_ARGUMENT,
  SERVICE_STOP_LINE,
  CORE_STOP_LINE,
  readCoreEvent,
  type CoreEvent
} from '../../shared/agent-api/core-events'
import { cliOutput, type CliOutput } from '../../shared/agent-api/cli-face'
import { refusedReply } from '../../shared/agent-api/door-frames'
import { doorListRequest } from '../../shared/agent-api/door-list'
import type { AgentDoorClosedReason } from '../../shared/agent-api/door-state'
import type { RemoteServeReason } from '../../shared/agent-api/own-commands'
import type { AgentDoorClient } from '../ports/agent-api-door'
import type { CoreEnd, CoreLauncher, CoreProcess } from '../ports/core-launcher'
import type { Disposable } from '../ports/disposable'
import type { LogTail } from '../ports/log-tail'
import type { TerminalInput } from '../ports/terminal-input'
import type { TerminalScreen } from '../ports/terminal-screen'
import { ownRefusal, shown, type Words } from './own-command'
import { openableFolders, openFolders, serveArguments, type ServeChoice } from './serve-folders'
import { createServeDevices } from './serve-devices'
import { createServeMenu } from './serve-menu'
import { createServeQuestions } from './serve-questions'

export interface ServeParts {
  service?: boolean
  linuxRoot: boolean
  launcher: CoreLauncher
  /** Die Tür des Profils, in dem der Kern startet; nie die aus `MINIMAP_AGENT_DOOR`, die kann einem anderen gehören. */
  door: AgentDoorClient
  /** Die Signale der CLI: Strg+C und SIGTERM. */
  signals: Pick<NodeJS.EventEmitter, 'on' | 'off'>
  /** Schreibt sofort, nicht erst am Ende des Befehls. */
  say: { out(text: string): void; error(text: string): void }
  /** Das Terminal, an dem ein Mensch antworten kann; ohne gibt es keine Rückfrage, und Anfragen bleiben offen. */
  input?: TerminalInput | undefined
  /** Kann das Terminal mehr als Zeilen, steht zwischen den Rückfragen das Menü (remote-control/482). */
  screen?: TerminalScreen | undefined
  /** Liest für das Menü das Protokoll des Kerns mit. */
  logTail?: LogTail | undefined
  /** Ebenso die Ereignisse; er bekommt den Ordner ihres Journals. */
  eventTail?: LogTail | undefined
  /** So lange darf der Kern bis „bereit“ brauchen (`READY_WITHIN_MS`). Tests kürzen. */
  readyWithinMs?: number
  /** So lange darf ein Kern, der nicht bereit wurde, danach noch geordnet enden. */
  endWithinMs?: number
}

/** So lange wartet die Frage, ob schon ein Kern läuft. */
const ASK_WITHIN_MS = 5_000
/** Das Ziel sind 5 s (A26). */
const READY_WITHIN_MS = 30_000
/** So oft und in diesem Abstand sieht der Befehl nach der Tür eines anderen Kerns, bevor er selbst wieder startet. */
const LOOKS = 20
const LOOK_AGAIN_MS = 100

/** Läuft in diesem Profil schon ein Kern? Auch einer, der die Frage annimmt und nicht antwortet, hält die Instanz. */
async function coreRuns(door: AgentDoorClient): Promise<boolean> {
  const asked = await door.ask(doorListRequest({}), { signal: AbortSignal.timeout(ASK_WITHIN_MS) })
  return 'reply' in asked || asked.reason !== 'app-not-running'
}

/** Was die CLI über den Kern weiß, während er läuft. */
interface Watched {
  ready: boolean
  /** Der Nutzer hat ihn um sein Ende gebeten. */
  stopping: boolean
  failed?: 'start-timeout' | AgentDoorClosedReason | RemoteServeReason
  questions?: ReturnType<typeof createServeQuestions>
  devices?: Pick<ReturnType<typeof createServeDevices>, 'heard' | 'leaving'>
  menu?: ReturnType<typeof createServeMenu>
}

/** Sagt ein Ereignis des Kerns als Wort und merkt sich, was am Ende zählt. */
function heard(event: CoreEvent, watched: Watched, say: ServeParts['say'], words: Words): void {
  switch (event.event) {
    case 'ready':
      watched.ready = true
      sayReady(event, say, words)
      // Das Menü steht auch ohne Freigabe da, die getippten Befehle erst mit ihr.
      if (watched.menu) watched.questions?.rest()
      return
    case 'service-ending':
      watched.stopping = true
      return say.error(words.serve.serviceEnding(event.reason && words.reasons[event.reason]) + '\n')
    case 'performance-log':
      return watched.menu?.measures(event.on)
    case 'busy':
      watched.stopping = false
      say.error(`${words.serve.busy(heldBy(event, words))}\n`)
      return watched.devices?.leaving(say.error)
    case 'closed':
    case 'remote-closed':
      watched.failed = event.reason
      return
    case 'remote-state':
      watched.devices?.heard(event)
      return watched.questions?.rest()
    case 'access-asked':
    case 'access-answered':
    case 'access-closed':
      return watched.questions?.heard(event)
  }
}

function sayReady(event: Extract<CoreEvent, { event: 'ready' }>, say: ServeParts['say'], words: Words): void {
  say.out(`${words.serve.ready}\n`)
  if (event.waiting) say.error(words.serve.waiting + '\n')
  if (event.shares) say.out(`${words.serve.remoteWithApp}\n`)
  if (event.server === 'off') say.error(`${words.reasons['server-disabled'] ?? 'server-disabled'}\n`)
}

/** Was den Kern hält, mit der Ursache, wenn sie feststeht. */
function heldBy({ reason, cause }: Extract<CoreEvent, { event: 'busy' }>, words: Words): string {
  const held = words.reasons[reason] ?? reason
  return cause ? `${held} (${words.causes[cause]})` : held
}

/** Bittet den Kern um sein Ende, je Strg+C einmal. */
const stopper = (core: Pick<CoreProcess, 'send'>, watched: Watched) => () => {
  watched.stopping = true
  core.send(CORE_STOP_LINE)
}

/** Die Rückfragen an diesem Terminal; der Kern entsteht erst danach. */
function questionsFor(watched: Watched, parts: ServeParts, words: Words, send: CoreProcess['send']): void {
  const { input, screen, say } = parts
  if (!input) return
  const interrupt = stopper({ send }, watched)
  if (screen) {
    const menu = createServeMenu({ screen, words, send, say: say.out, stop: interrupt })
    watched.menu = menu
    watched.devices = menu
    watched.questions = createServeQuestions({ input, words, send, interrupt, say: menu.say, idle: menu.open })
    return
  }
  const devices = createServeDevices({ words, send, say: say.out })
  watched.devices = devices
  const idle = (end: () => void): Disposable => input.lines({ line: devices.line, end })
  watched.questions = createServeQuestions({ input, words, send, interrupt, say: say.out, idle })
}

/** Liest für das Menü mit, was der Kern schreibt. */
function followed(
  files: NonNullable<Extract<CoreEvent, { event: 'ready' }>['files']>,
  { logTail, eventTail }: ServeParts,
  menu: ReturnType<typeof createServeMenu>
) {
  menu.writesTo(files.performance)
  return [
    logTail?.(files.log, menu.logged),
    logTail?.(files.performance, menu.measured),
    eventTail?.(files.events, menu.happened)
  ]
}

/** Wartet auf das Ende des Kerns; wird er nicht rechtzeitig bereit, bittet sie ihn darum und setzt es dann durch. */
async function endOf(core: CoreProcess, watched: Watched, parts: ServeParts): Promise<CoreEnd> {
  const { signals, readyWithinMs = READY_WITHIN_MS, endWithinMs = 5_000 } = parts
  let forced: ReturnType<typeof setTimeout> | undefined
  const stop = stopper(core, watched)
  const terminate = parts.service
    ? () => {
        watched.stopping = true
        core.send(SERVICE_STOP_LINE)
      }
    : stop
  const late = setTimeout(() => {
    if (watched.ready) return
    watched.failed ??= 'start-timeout'
    core.send(CORE_STOP_LINE)
    forced = setTimeout(() => core.kill(), endWithinMs)
  }, readyWithinMs)
  signals.on('SIGINT', stop)
  signals.on('SIGTERM', terminate)
  try {
    return await core.ended
  } finally {
    clearTimeout(late)
    clearTimeout(forced)
    signals.off('SIGINT', stop)
    signals.off('SIGTERM', terminate)
  }
}

/** Antwortet der Kern, der die Instanz hält, bald an seiner Tür? Er startet vielleicht gerade erst. */
async function coreComes(door: AgentDoorClient): Promise<boolean> {
  for (let look = 0; look < LOOKS; look++) {
    if (await coreRuns(door)) return true
    await new Promise((resolve) => setTimeout(resolve, LOOK_AGAIN_MS))
  }
  return false
}

/** Ein Start des Kerns bis zu dessen Ende; `held`: Ein anderer Kern hält die Instanz, dieser startete darum nicht. */
async function serveOnce(parts: ServeParts, words: Words, choice: ServeChoice): Promise<CliOutput | 'held'> {
  const watched: Watched = { ready: false, stopping: false }
  let following: (Disposable | undefined)[] = []
  const onLine = (line: string): void => {
    const event = readCoreEvent(line)
    if (!event) return
    const { menu } = watched
    if (menu && event.event === 'ready' && event.files) following = followed(event.files, parts, menu)
    heard(event, watched, menu ? { out: menu.say, error: menu.say } : parts.say, words)
  }
  const args = serveArguments(choice)
  if (parts.service) args.push(SERVICE_ARGUMENT)
  const core = await parts.launcher.launch(onLine, args)
  if ('reason' in core) return ownRefusal(core.reason, words)
  // Vorher fragt der Kern nie: Er nennt Anfragen erst nach „bereit“.
  questionsFor(watched, parts, words, (line) => core.send(line))
  const { code, errors } = await endOf(core, watched, parts)
  watched.questions?.dispose()
  for (const tail of following) tail?.dispose()
  if (watched.failed) return ownRefusal(watched.failed, words)
  if (code === 0 && (watched.ready || watched.stopping)) return { stdout: '', stderr: '', exitCode: 0 }
  if (watched.ready) return ownRefusal('core-ended', words)
  // Ohne „bereit“ zu Ende: still, weil ein anderer die Instanz hält, oder der Kern startet hier nicht.
  if (code === 0 || (await coreRuns(parts.door))) return 'held'
  return ownRefusal('start-failed', words, errors)
}

/** `folder-not-found` je Ordner, der sich nicht öffnen lässt. */
function missingFolders(missing: readonly string[], words: Words): CliOutput {
  const lines = missing.map(
    (folder) => cliOutput(refusedReply('folder-not-found'), false, words, [shown(folder)]).stderr
  )
  return { ...ownRefusal('folder-not-found', words), stderr: lines.join('') }
}

/** Der Kern lief schon: je Ordner, ob er dort offen ist. */
async function alreadyRuns(door: AgentDoorClient, folders: readonly string[], words: Words): Promise<CliOutput> {
  const open = await openFolders(door, folders, ASK_WITHIN_MS)
  const lines = folders.map(
    (folder) => `${open.includes(folder) ? words.serve.folderOpen : words.serve.folderClosed}: ${shown(folder)}\n`
  )
  return { stdout: `${words.serve.running}\n`, stderr: lines.join(''), exitCode: 0 }
}

/**
 * Der Befehl von der Frage nach einem laufenden Kern bis zu dessen Ende. Hält ein anderer die Instanz, startet er gerade
 * erst (dann läuft der Kern schon, SERVE-3) oder endet gerade (dann beginnt der Befehl noch einmal).
 */
export async function runServe(
  parts: ServeParts,
  words: Words,
  given: ServeChoice & { cwd: string }
): Promise<CliOutput> {
  if (parts.linuxRoot) return ownRefusal('linux-root', words)
  const checked = await openableFolders(given.folders, given.cwd)
  if ('missing' in checked) return missingFolders(checked.missing, words)
  const { folders } = checked
  const until = performance.now() + (parts.readyWithinMs ?? READY_WITHIN_MS)
  let comes = await coreRuns(parts.door)
  while (!comes) {
    const served = await serveOnce(parts, words, { folders, remote: given.remote })
    if (served !== 'held') return served
    comes = await coreComes(parts.door)
    if (!comes && performance.now() > until) return ownRefusal('start-failed', words)
  }
  return given.remote ? ownRefusal('core-running', words) : alreadyRuns(parts.door, folders, words)
}
