/**
 * Der Kern ohne Fenster (agenten-zugriff/31 bis 33): `minimap serve` startet das Programm der App mit `serve`, und
 * hier entsteht derselbe Zusammenbau wie mit Fenster, nur ohne Startfenster und Tray. Er nimmt dieselbe
 * Einzelinstanz, öffnet die lokale Tür und meldet der CLI Zeile für Zeile, was geschieht (`core-events.ts`).
 *
 * „Bereit“ ist er erst, wenn die Tür offen und der Start durch ist: Die Tür geht vorher auf, die Dienste hinter manchen
 * Operationen entstehen aber erst mit den Routen. Bleibt die Tür zu, nennt er den Grund und endet.
 *
 * Beenden, immer über den einen Ablauf (`quit-flow.ts`), nie mit `shell.exit`; sonst bliebe die Datei der Tür liegen.
 * Was ihn hält, sagt auf jedem Weg dieselbe Stelle (`RunningCore.held`, `quit/held.ts`):
 * - **Bitte** (`minimap stop` an der Tür, die Zeile `stop` zu Strg+C an der CLI, SIGINT, SIGTERM): Hält etwas, endet
 *   nichts, und die Antwort nennt den Grund. Ein zweites Strg+C oder Signal binnen `FORCE_WITHIN_MS` beendet ihn
 *   trotzdem (A25); `minimap stop` setzt nie etwas durch.
 * - **Dienstende** (E308): SIGTERM und die Zeile `service-stop` beenden den Dienst schon beim ersten Mal.
 * - **Niemand mehr da** (die Eingabe endet mit CLI und Terminal, oder SIGHUP): Er endet, sobald ihn nichts mehr hält
 *   (E263), und sieht dafür regelmäßig nach.
 *
 * Mit `--remote` ist er erst bereit, wenn auch die Freigabe steht; ohne sie nennt er den Grund und endet
 * (`serve-start.ts`, remote-control/85).
 *
 * Offene Anfragen auf eine Stufe nennt er der CLI ab „bereit“, und nur eine Zeile von ihr beantwortet sie
 * (agenten-zugriff/46); ohne CLI bleiben sie offen, für das Fenster.
 *
 * Signale meldet er erst an, wenn Electron bereit ist, denn dessen eigene Handler verdrängten sie. Davor beendet ein
 * Signal den Prozess, solange Electron noch keine Handler hat und die Tür noch keine Datei; danach meldet Electron
 * `before-quit`. Eine Lücke bleibt: Kommt dasselbe Signal kurz vor „bereit“ zweimal in wenigen Millisekunden, endet der
 * Prozess hart und lässt die Datei liegen; es läuft dann noch nichts, die CLI meldet `app-not-running`, und der nächste
 * Start schreibt sie neu. Das fremde Beenden kommt über `quitAsked` herein, auch später noch, etwa beim Abmelden. Öffnet die
 * Tür noch oder läuft etwas, gilt es wie eine Bitte. Unter macOS kann der Nutzer nach dem Hinweis trotzdem beenden.
 */
import type { AgentDoorState } from '../../shared/agent-api/door-state'
import {
  SERVICE_STOP_LINE,
  SERVICE_ARGUMENT,
  CORE_STOP_LINE,
  coreEventLine,
  readAccessAnswer,
  readPerformanceOrder,
  readServedOrder,
  type AccessAnswer,
  type CoreEvent
} from '../../shared/agent-api/core-events'
import type { CoreHeldReason, NotCheckedCause } from '../../shared/agent-api/own-commands'
import { untilAborted } from '../../shared/util/until-aborted'
import type { AppIpcEvent } from '../ipc/sender'
import type { AppShell } from '../ports/app-shell'
import type { CoreChannel } from '../ports/core-channel'
import type { Disposable } from '../ports/disposable'
import type { AppParts } from './app-parts'
import { foldersFrom, remoteFrom, type RemoteChoice } from './serve-folders'
import { compose } from './compose'
import { fromSession } from './own-command'
import { remoteTerminal, type RemoteTerminal } from './serve-remote'
import type { RunningCore } from './serve-run'

/** So oft sieht der Kern ohne CLI nach, ob ihn noch etwas hält. */
const END_AGAIN_MS = 1_000
/** So kurz nach dem ersten setzt ein zweites Strg+C das Ende durch (A25). */
export const FORCE_WITHIN_MS = 5_000
/** So lange wartet das Ende nach `minimap stop` höchstens, bis der Fragende die Antwort hat. */
const ANSWERED_WITHIN_MS = 1_000

/** Was den Kern hält, bei `not-checked` vielleicht mit der Ursache. */
interface Held {
  reason: CoreHeldReason
  cause?: NotCheckedCause
}

/** Zählt Strg+C und Signale: `true`, wenn dieses kurz genug auf das vorige folgt. */
function presses(): () => boolean {
  let last: number | undefined
  return () => {
    const now = performance.now()
    const again = last !== undefined && now - last <= FORCE_WITHIN_MS
    last = now
    return again
  }
}

/**
 * Startargumente der CLI im Paket und im Testbau gleich auswerten. Wer das Programm der App selbst startet, umgeht die
 * Prüfung der CLI; darum sieht auch der Kern nach dem Token einer Session. Das hält einen irrenden Agenten auf, keinen
 * Angreifer: Der nimmt es aus der Umgebung (ADR 0063).
 */
export function serveProgram(
  parts: AppParts,
  shell: AppShell<AppIpcEvent>,
  channel: CoreChannel,
  args: readonly string[],
  env: Parameters<typeof fromSession>[0]
) {
  const service = parts.platform.id === 'linux' && args.includes(SERVICE_ARGUMENT)
  const asked = remoteFrom(args)
  const remote = asked && fromSession(env) ? { ...asked, refused: 'session-token' as const } : asked
  return serveCore(parts, shell, channel, foldersFrom(args), service ? process : undefined, remote)
}

export function serveCore(
  parts: AppParts,
  shell: AppShell<AppIpcEvent>,
  channel: CoreChannel,
  folders: readonly string[] = [],
  service?: Pick<NodeJS.EventEmitter, 'prependListener' | 'off'>,
  remote?: RemoteChoice
): Disposable {
  let door: AgentDoorState = { state: 'opening' }
  let doorSettled: (open: boolean) => void = () => {}
  const doorOpen = new Promise<boolean>((resolve) => (doorSettled = resolve))
  let core: RunningCore | undefined
  let devices: RemoteTerminal | undefined
  /** Was schon vor „bereit“ verlangt wurde: eine Bitte, oder sie wurde durchgesetzt. */
  let early: 'asked' | 'forced' | undefined
  /** Niemand hält den Kern mehr offen: Er endet, sobald ihn nichts mehr hält. */
  let leaving = false
  /** Die CLI ist fort und hört nichts mehr. */
  let alone = false
  let announced = false
  let ending = false
  let serviceStopping = false
  let again: ReturnType<typeof setTimeout> | undefined
  /** Die laufende Prüfung; wer dazukommt, bekommt dieselbe Antwort. */
  let checking: Promise<Held | undefined> | undefined
  const forces = presses()

  /** Der Kern, sobald der Start durch und die Tür offen oder zu ist: Vorher bliebe ihre Datei liegen. */
  const started = (): RunningCore | undefined => (door.state === 'opening' ? undefined : core)
  function say(event: CoreEvent): void {
    if (!alone) channel.say(coreEventLine(event))
  }
  function end(running: RunningCore): void {
    if (ending) return
    ending = true
    clearTimeout(again)
    running.end(() => {
      // Electron brach es ab: Alles gilt wie vorher, auch was ihn hält. Ohne CLI versucht er es weiter.
      ending = false
      if (leaving) again = setTimeout(() => void leaveWhenFree(running), END_AGAIN_MS)
    })
  }
  async function check({ held }: RunningCore): Promise<Held | undefined> {
    let cause: NotCheckedCause | undefined
    const reason = await held.by({ why: (named) => (cause = named) })
    return reason && { reason, ...(cause && { cause }) }
  }
  /** Was den Kern hält; dieselbe Prüfung für jeden Weg. */
  async function heldBy(running: RunningCore): Promise<Held | undefined> {
    checking ??= check(running).finally(() => (checking = undefined))
    const found = await checking
    if (found) return found
    // Während die Prüfung wartete, kann etwas begonnen haben.
    const reason = running.held.now()
    return reason && { reason }
  }

  /** Bei zwei Zustellungen zählt nur die erste. Kein frischer Anbieteraufruf beim Dienstende. */
  async function finishService(running: RunningCore) {
    // Nur für die Ausgabe kurz auf den vorhandenen Stand warten. Eine stumme Seite darf den Abbau nicht verhindern.
    const reason =
      running.held.now() ??
      (await untilAborted(running.held.by({ fresh: false }), AbortSignal.timeout(250), 'not-checked' as const))
    ending = true
    clearTimeout(again)
    say({ event: 'service-ending', ...(reason && { reason }) })
    running.sessionEnd()
  }
  function stopService() {
    if (!service || serviceStopping) return
    serviceStopping = true
    const running = started()
    if (running) void finishService(running)
  }

  /** Eine Bitte um das Ende: ein Versuch, sonst `busy` mit dem Grund. */
  async function ask(): Promise<void> {
    const running = started()
    if (!running) return void (early ??= 'asked')
    if (ending) return
    const held = await heldBy(running)
    if (ending) return
    if (serviceStopping) return
    if (held) say({ event: 'busy', ...held })
    else end(running)
  }
  let asking = false
  /** Ohne Fenster ersetzt unter macOS ein eigener Hinweis die normale Rückfrage (E274). */
  async function askOnMac(running: RunningCore) {
    if (asking || ending) return
    asking = true
    try {
      const reason = running.logoutReason ? (running.logoutReason() ?? 'not-checked') : (await heldBy(running))?.reason
      if (ending) return
      if (!reason) return end(running)
      if (await running.confirmLogout?.(reason)) end(running)
    } finally {
      asking = false
    }
  }
  /** Strg+C an der CLI oder ein Signal an den Kern. */
  function press(): void {
    if (serviceStopping) return
    if (!forces()) return void ask()
    const running = started()
    if (running) end(running)
    else early = 'forced'
  }
  /** Niemand ist mehr da: Er versucht es, bis ihn nichts mehr hält. */
  async function leaveWhenFree(running: RunningCore): Promise<void> {
    clearTimeout(again)
    // Erst, was ohne Warten feststeht, dann der vorhandene Stand der Sessions. Nur wenn auch der nichts nennt, liest die
    // Prüfung alles neu: Beendet wird nie auf einem alten Stand.
    const { held } = running
    // Eine ungeprüfte Eingabe im Tray bekommt hier ihre stille Prüfung, auch ohne weiteren Stoppbefehl.
    const reason = held.now()
    const holds =
      (reason === 'not-checked' ? undefined : reason) ?? (await held.by({ fresh: false })) ?? (await heldBy(running))
    if (ending || serviceStopping) return
    if (holds) again = setTimeout(() => void leaveWhenFree(running), END_AGAIN_MS)
    else end(running)
  }
  function leave(): void {
    if (leaving || serviceStopping) return
    leaving = true
    const running = started()
    if (running) void leaveWhenFree(running)
  }

  /** Bereit: Ab jetzt nennt der Kern der CLI auch die offenen Anfragen auf eine Stufe. */
  function opened({ serverOn, waiting, requests, share, sharesWithApp, files }: RunningCore): void {
    say({
      ...{ event: 'ready', server: serverOn ? 'on' : 'off', files },
      ...(waiting && { waiting }),
      ...(!share && sharesWithApp && { shares: 'app' })
    })
    requests.watch({
      asked: (asked) => say({ event: 'access-asked', ...asked }),
      closed: (request) => say({ event: 'access-closed', request })
    })
    devices = share && remoteTerminal(share, say)
    if (alone) devices?.end()
  }

  /** Der Start ist durch, und die Tür ist offen oder bleibt zu: Das hört die CLI einmal; dann gilt, was vorher kam. */
  function settle(): void {
    const running = started()
    if (!running || announced) return
    announced = true
    if (door.state === 'closed') say({ event: 'closed', reason: door.reason })
    else if (running.notShared) say({ event: 'remote-closed', reason: running.notShared })
    else opened(running)
    if (serviceStopping) return void finishService(running)
    if (early === 'forced') return end(running)
    // Ohne Freigabe hat der Kern noch nichts begonnen: Es genügt, was ohne Warten feststeht. Der Status fremder Sessions
    // hielte ihn sonst offen, obwohl der Befehl schon gescheitert ist.
    if (running.notShared && !running.held.now()) return end(running)
    if (early) void ask()
    if (door.state === 'closed' || running.notShared) leaving = true
    if (leaving) void leaveWhenFree(running)
  }

  /** Die Antwort des Menschen an der CLI; ob sie noch gilt, entscheidet die offene Anfrage. */
  function answered(answer: AccessAnswer): void {
    const outcome = started()?.requests.answer(answer) ?? 'gone'
    say({ event: 'access-answered', request: answer.request, outcome })
  }

  /** Vor „bereit“ gibt es kein Menü, das darum bitten könnte. */
  function turnPerformanceLog(on: boolean): void {
    const running = started()
    if (!running) return
    running.performanceLog.turn(on)
    say({ event: 'performance-log', on })
  }

  channel.onLine((line) => {
    if (line === SERVICE_STOP_LINE) return stopService()
    if (line === CORE_STOP_LINE) return press()
    const answer = readAccessAnswer(line)
    if (answer) return answered(answer)
    const measure = readPerformanceOrder(line)
    if (measure !== undefined) return turnPerformanceLog(measure)
    const order = readServedOrder(line)
    if (order) devices?.order(order)
  })
  channel.onEnd(() => {
    alone = true
    core?.performanceLog.turn(false)
    devices?.end()
    leave()
  })
  let disposed = false
  void shell.whenReady().then(() => {
    if (disposed) return
    channel.onSignal((signal) => (signal === 'stop' ? press() : leave()))
    // Der Kanal fasst SIGINT und SIGTERM zusammen. Bei SIGTERM entscheidet zuerst der Dienst.
    service?.prependListener('SIGTERM', stopService)
  })
  const app = compose(parts, shell, {
    folders,
    remote: remote && { ...remote, doorOpen },
    quitAsked({ quiet, visible }) {
      if (started() && (quiet || visible)) return false
      // Erst nach dem Ereignis: Ein `app.quit()` noch darin überginge Electron, sobald es angehalten ist.
      const running = started()
      setTimeout(() => void (running?.confirmLogout ? askOnMac(running) : ask()), 0)
      return true
    },
    async stopAsked(gone) {
      const running = started()
      if (!running) return { reason: 'start-pending' }
      const held = ending ? undefined : await heldBy(running)
      if (held && !ending) return held
      // Beginnt in diesem Augenblick noch etwas, läuft er weiter; der Befehl merkt es daran, dass die Tür offen bleibt.
      const answered = (): void => {
        clearTimeout(waiting)
        if (!ending && !running.held.now()) end(running)
      }
      const waiting = setTimeout(answered, ANSWERED_WITHIN_MS)
      // Schon fort, bevor er eine Antwort hat: Dann gilt die Bitte nicht mehr.
      if (gone?.aborted) clearTimeout(waiting)
      gone?.addEventListener('abort', answered, { once: true })
      return { ok: true }
    },
    isReady: () => announced,
    doorChanged(state) {
      door = state
      if (state.state !== 'opening') doorSettled(state.state === 'open')
      settle()
    },
    ready(running) {
      core = running
      settle()
    }
  })
  return {
    dispose() {
      disposed = true
      service?.off('SIGTERM', stopService)
      app.dispose()
    }
  }
}
