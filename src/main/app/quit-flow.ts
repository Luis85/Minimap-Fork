/**
 * Das Beenden der App als ein Ablauf (reliability/08): zuerst die Rückfrage, die
 * abbrechen kann (`quit.ts`), dann die Schritte der Reihe nach, dann genau ein
 * Beenden. `before-quit` und `will-quit` von Electron geben nur hierher ab, und
 * der Zustand liegt nur hier. Hier steht das einzige `app.quit()` im
 * Hauptprozess; wer die App beenden will, ruft `request`.
 *
 * Welche Schritte es gibt, weiß der Ablauf nicht: Sie entstehen beim Beenden
 * aus der Liste der Ressourcen (`lifecycle.ts`, architecture/89).
 *
 * Ein Schritt gibt ein Versprechen zurück, wenn das Beenden auf ihn warten
 * muss, sonst nichts. Bleiben alle ohne Versprechen, hält `will-quit` nichts an
 * (so endet die App unter macOS und Linux ohne Aufzeichnung sofort). Wirft ein
 * Schritt oder reißt er die Zeitgrenze, steht das im Protokoll, und der nächste
 * kommt dran.
 *
 * Drei Ränder (app-rahmen/37): Ist nichts offen (`quiet`), hält `before-quit`
 * nichts an; unter macOS bräche ein angehaltenes `before-quit` sonst das
 * Abmelden ab. Bleibt `will-quit` nach dem Beschluss aus, weil Electron das
 * Beenden abbrach, fällt der Ablauf nach `allowedLimitMs` zurück auf `idle`.
 * Unter Windows meldet Electron beim Abmelden und Herunterfahren weder
 * `before-quit` noch `will-quit`, sondern `query-session-end` (anhaltbar) und
 * `session-end` (nicht mehr anhaltbar): Das erste führt in die Rückfrage, das
 * zweite sofort in die Schritte.
 */
import type { Logger } from '../ports/logger'

export interface QuitStep {
  /** Steht im Protokoll, wenn der Schritt scheitert, etwa `diagnostics.stop`. */
  name: string
  limitMs?: number
  run(): Promise<void> | void
}

/** Was der Ablauf von Electrons `app` braucht; die Ereignisse beim Ende der Sitzung nur unter Windows. */
interface QuitApp {
  on(
    event: 'before-quit' | 'will-quit' | 'query-session-end' | 'session-end',
    listener: (event: { preventDefault(): void }) => void
  ): unknown
  quit(): void
}

/** Was `nothingToAsk` über den Stand der App fragt. */
interface QuietParts {
  /** Die offenen Umgebungen, auch ohne Fenster: Eine Session darin läuft vielleicht. */
  openEnvironments(): readonly unknown[]
  hasProtectedPage(): boolean
  terminals: { anyStopping(): boolean }
  contributions: { running(): number }
  nativeSessions: { outstanding(): boolean; runningCount(): number }
  sandboxes?: { mayAsk(): boolean }
}

/** Ohne Umgebung, geschützte Eingabe, Stoppen und Sandbox-Projekte gibt es nichts zu fragen; dann hält nichts das Beenden an (`quiet`). */
export const nothingToAsk =
  ({ openEnvironments, hasProtectedPage, terminals, contributions, nativeSessions, sandboxes }: QuietParts) =>
  (): boolean =>
    openEnvironments().length === 0 &&
    !hasProtectedPage() &&
    !terminals.anyStopping() &&
    !contributions.running() &&
    !nativeSessions.outstanding() &&
    !nativeSessions.runningCount() &&
    !sandboxes?.mayAsk()

export const quitTimeouts = {
  /** Höchstdauer eines einzelnen Schritts beim Beenden. */
  stepLimitMs: 10_000,
  /** Wartezeit auf `will-quit`, bevor das Beenden als abgebrochen gilt (app-rahmen/37). */
  allowedLimitMs: 10_000
} as const

interface QuitFlowOptions {
  /**
   * Schritt 1, die Rückfrage: `true`, wenn die App enden darf; `false` bricht ab. Ab `decided` hat der Nutzer
   * geantwortet. Erst nach „Abbrechen“ beim Verschieben zählt ein weiteres Beenden wieder als neuer Wunsch.
   */
  ask(decided: (value?: boolean) => void, isCurrent: () => boolean): Promise<boolean>
  /** Jetzt dürfen die Fenster schließen. Der Beschluss kann bei Electron noch an der Frist scheitern. */
  onAllowed?(): void
  /** Das Beenden ist abgebrochen, vom Nutzer oder von Electron: Was er dafür zustimmte, gilt nicht mehr. */
  cancelled?(): void
  /** Die Sitzung von Windows endet, oder `end` überholt eine offene Rückfrage; gleich danach laufen die Schritte. */
  sessionEnds?(): void
  systemEnding?(ending: boolean): void
  /** Nichts zu fragen: keine Umgebung oder geschützte Eingabe offen, kein Stoppen im Gang. Dann hält nichts das Beenden an. */
  quiet(): boolean
  /**
   * Nur im Kern ohne Fenster (agenten-zugriff/32): `true`, wenn er dieses Beenden übernimmt. Dann hält der Ablauf es an,
   * fragt nicht und bleibt `idle`. `quiet`: ob es sonst ohne Rückfrage durchginge.
   */
  takes?(quiet: boolean): boolean
  /** Ein Kern ohne sichtbares Fenster hält die Windows-Sitzung nie auf. */
  withoutWindow?(): boolean
  /** Nur die Anfrage des Systems am Mac, nie der ausdrückliche Befehl im Tray. */
  systemQuiet?(): boolean | undefined
  /** Die Schritte nach der Rückfrage, erst bei `will-quit` gefragt (`Lifecycle.quitSteps`). */
  steps(): readonly QuitStep[]
  log: Pick<Logger, 'error' | 'info'>
  /** So lange darf ein Schritt höchstens dauern. */
  stepLimitMs: number
  /** So lange wartet „beschlossen“ höchstens auf `will-quit`, dann gilt das Beenden als abgebrochen. */
  allowedLimitMs: number
}

interface QuitFlow {
  /**
   * Verlangt das Beenden, etwa nach dem letzten Fenster oder aus dem Tray. Die Rückfrage kommt trotzdem, auch im Kern
   * ohne Fenster (`takes` gilt hier nicht: Der Nutzer hat es in der App verlangt). Endet sie ohne Beenden
   * („Abbrechen“, oder Electron bricht nach dem Beschluss ab), ruft der Ablauf `cancelled` einmal (erweiterungen/12:
   * ein vorgemerkter Neustart gilt dann nicht mehr).
   */
  readonly request: (cancelled?: () => void) => void
  /**
   * Beendet die App ohne Rückfrage, wenn `calm` zustimmt (remote-control/121). Sonst bleibt alles, wie es war. Verlangt
   * inzwischen jemand das Beenden, kommt danach dessen Rückfrage.
   */
  readonly quitWhen: (calm: () => Promise<boolean>) => Promise<void>
  /**
   * Beendet die App ohne Rückfrage, auch über eine offene hinweg, mit allen Schritten. Nur für den Kern ohne Fenster
   * (`serve-core.ts`): Er hat vorher selbst geprüft, was ihn hält, oder der Nutzer beendet ihn trotzdem. Bricht Electron
   * das Ende ab, ruft der Ablauf `cancelled` einmal, wie bei `request`.
   */
  readonly end: (cancelled?: () => void) => void
  /** Das System beendet die Sitzung. Alle Schritte beginnen sofort. */
  readonly sessionEnd: (shutdown?: { preventDefault(): void }) => void
  /** Die Rückfrage ist offen: Jemand verlangte das Beenden in der App und wartet auf sie. */
  readonly isAsking: () => boolean
  /** Die Rückfrage ist durch: Ein Fenster, das jetzt zugeht, fragt nicht mehr selbst. */
  readonly isQuitting: () => boolean
}

/**
 * `idle`: nichts verlangt oder abgebrochen. `asking`: die Rückfrage ist offen.
 * `allowed`: beschlossen, die Fenster gehen zu; höchstens `allowedLimitMs` lang. `running`: die Schritte laufen.
 * `done`: das nächste `will-quit` beendet die App.
 */
type Phase = 'idle' | 'asking' | 'allowed' | 'running' | 'done'

/** Führt die Schritte aus, jeden höchstens `stepLimitMs` lang. */
function stepRunner(steps: readonly QuitStep[], { log, stepLimitMs }: Pick<QuitFlowOptions, 'log' | 'stepLimitMs'>) {
  /** Wartet auf den Schritt, höchstens `stepLimitMs`. Wird nie abgelehnt. */
  function bounded(step: QuitStep, running: Promise<void>): Promise<void> {
    const duration = step.limitMs ?? stepLimitMs
    let timer: ReturnType<typeof setTimeout> | undefined
    const limit = new Promise<void>((resolve) => {
      timer = setTimeout(() => {
        log.error(step.name, `Beenden: nach ${duration} ms nicht fertig, es geht ohne weiter`)
        resolve()
      }, duration)
    })
    const done = running.catch((error: unknown) => log.error(step.name, error))
    return Promise.race([done, limit]).finally(() => clearTimeout(timer))
  }

  /** Führt den Schritt aus. Ein Versprechen nur, wenn er warten lässt. */
  function attempt(step: QuitStep): Promise<void> | undefined {
    try {
      const running = step.run()
      return running ? bounded(step, running) : undefined
    } catch (error) {
      log.error(step.name, error)
      return undefined
    }
  }

  async function rest(from: number): Promise<void> {
    for (const step of steps.slice(from)) await attempt(step)
  }

  /** Bis zum ersten Schritt, der warten lässt, ohne Anhalten; ab dort der Reihe nach. */
  return function runAll(): Promise<void> | undefined {
    for (const [index, step] of steps.entries()) {
      const waiting = attempt(step)
      if (waiting) return waiting.then(() => rest(index + 1))
    }
    return undefined
  }
}

export function quitFlow(app: QuitApp, options: QuitFlowOptions): QuitFlow {
  const { ask, quiet, steps, log } = options
  let phase: Phase = 'idle'
  /** Ein Beenden kam, während die Rückfrage offen war: Endet sie ohne Beenden, kommt sie noch einmal. */
  let again = false
  /** Die offene Rückfrage ist beantwortet, das Beenden aber noch nicht beschlossen. */
  let currentQuestion: { decided: boolean } | undefined
  /** Läuft, solange der Beschluss auf `will-quit` wartet. */
  let deadline: ReturnType<typeof setTimeout> | undefined
  /** Dieses `before-quit` kommt von `request`. */
  let requested = false
  /** Wer das Beenden verlangte und vom Abbruch erfahren will. */
  let requesters: (() => void)[] = []

  /** Das Beenden ist abgebrochen: Wer es verlangte, erfährt es einmal. */
  function cancel(count = requesters.length, repeating = false): void {
    if (!repeating) options.systemEnding?.(false)
    options.cancelled?.()
    for (const cancelled of requesters.splice(0, count)) cancelled()
  }

  /** Das einzige `app.quit()` im Hauptprozess (Lint-Test in `tests/lint/grenzen.test.ts`). */
  const quit = (): void => app.quit()

  /** Beschlossen: Die Fenster gehen zu. Kommt `will-quit` nicht, gilt das Beenden als abgebrochen. */
  function allow(): void {
    phase = 'allowed'
    clearTimeout(deadline)
    deadline = setTimeout(() => {
      if (phase !== 'allowed') return
      phase = 'idle'
      cancel()
    }, options.allowedLimitMs)
    // Ein Fehler beim Verwerfen der Zustimmungen darf die App weder aufhalten noch die Frist aufheben.
    try {
      options.onAllowed?.()
    } catch (error) {
      log.error('App beenden', error)
    }
  }

  function question(): void {
    // Spätere Wünsche gehören bei einer Wiederholung zur nächsten Rückfrage.
    const asked = requesters.length
    void decide(ask, {
      // Eine Zusage gilt nur für die Wünsche, die beim Öffnen der Frage vorlagen.
      accepted: () => requesters.splice(asked).forEach((withdraw) => withdraw()),
      declined: (repeating) => cancel(repeating ? asked : requesters.length, repeating)
    })
  }

  /** Beendet, wenn `answer` zustimmt; sonst `declined`. Fertig, sobald eines davon feststeht. */
  function decide(
    answer: QuitFlowOptions['ask'],
    { accepted, declined }: { accepted?(): void; declined?(repeating: boolean): void } = {}
  ): Promise<void> {
    phase = 'asking'
    again = false
    const current = { decided: false }
    currentQuestion = current
    const isCurrent = () => phase === 'asking' && currentQuestion === current
    return answer((value = true) => (current.decided = value), isCurrent)
      .catch((error: unknown) => {
        log.error('App beenden', error)
        return false
      })
      .then((allowed) => {
        // Inzwischen endete die Sitzung von Windows; die Schritte laufen schon.
        if (!isCurrent()) return
        if (allowed) {
          accepted?.()
          allow()
          // Electron meldet `before-quit` noch einmal; diesmal geht es durch.
          quit()
          return
        }
        phase = 'idle'
        declined?.(again)
        if (again && phase === 'idle') question()
      })
  }

  /** Die Schritte; `true`, solange auf einen gewartet wird. Danach beendet der Ablauf die App selbst. */
  function finish(): boolean {
    clearTimeout(deadline)
    requesters = []
    const list = steps()
    // Eine Zeile zum Beenden (architecture/120), bevor die Schritte das Protokoll womöglich schließen.
    log.info('app.quit', { steps: list.length })
    const waiting = stepRunner(list, options)()
    if (!waiting) {
      phase = 'done'
      return false
    }
    phase = 'running'
    // Erst nach `will-quit`: Sind alle Schritte schon in derselben Runde fertig (etwa der MCP-Endpunkt ohne
    // offene Verbindung), überhörte Electron ein `app.quit()` noch während `will-quit`, danach gälte das
    // angehaltene `will-quit`, und die App liefe ohne Fenster weiter.
    void waiting.then(() => {
      phase = 'done'
      // In einer neuen Aufgabe, nicht in der Kette des letzten Schritts: Unter Windows überging Electron ein
      // app.quit() aus der Kette, die das Schließen des HTTP-Servers des MCP-Endpunkts erfüllt; ohne Fenster blieb
      // der Prozess stehen und hielt die Sperre aufs Profil (testarchitektur/82).
      setTimeout(quit, 0)
    })
    return true
  }

  app.on('before-quit', (event) => {
    if (phase !== 'idle' && phase !== 'asking') return
    if (phase === 'idle') {
      const nothingOpen = (!requested ? options.systemQuiet?.() : undefined) ?? quiet()
      if (!requested && options.takes?.(nothingOpen)) {
        event.preventDefault()
        return cancel()
      }
      // Nichts offen: durchlassen, ohne Rückfrage.
      if (nothingOpen) return allow()
    }
    // Electron wartet nicht. Der Ablauf beendet die App danach selbst noch einmal.
    event.preventDefault()
    if (phase === 'asking') again ||= !currentQuestion?.decided
    else question()
  })

  app.on('will-quit', (event) => {
    if (phase === 'done') return
    // Ein weiteres Beenden, während die Schritte laufen: weiter anhalten, nichts doppelt.
    if (phase === 'running') return event.preventDefault()
    if (finish()) event.preventDefault()
  })

  // Windows will die Sitzung beenden; jedes Fenster meldet es. Ist etwas offen,
  // hält das die Sitzung an, bis die Rückfrage entschieden ist und die Schritte durch sind.
  app.on('query-session-end', (event) => {
    if (options.withoutWindow?.()) return
    // Ohne Rückfrage bestätigt erst session-end die Abmeldung. Andere Programme können sie noch abbrechen.
    if (phase === 'done' || (phase === 'idle' && quiet())) return
    options.systemEnding?.(true)
    event.preventDefault()
    if (phase === 'idle' && !options.takes?.(false)) question()
  })

  // Die Sitzung endet, ob die App will oder nicht: ohne Rückfrage sofort die Schritte.
  function sessionEnd(shutdown?: { preventDefault(): void }) {
    shutdown?.preventDefault()
    options.systemEnding?.(true)
    if (phase === 'running' || phase === 'done') return
    options.sessionEnds?.()
    if (!finish()) quit()
  }
  app.on('session-end', () => sessionEnd())

  return {
    sessionEnd,
    request(cancelled) {
      if (cancelled) requesters.push(cancelled)
      requested = true
      try {
        quit()
      } finally {
        requested = false
      }
    },
    end(cancelled) {
      if (cancelled) requesters.push(cancelled)
      if (phase !== 'idle' && phase !== 'asking') return
      // Was die offene Rückfrage schon angefangen hat (eine Sandbox zieht um), bricht ab; ihre Antwort gilt nicht mehr.
      if (phase === 'asking') options.sessionEnds?.()
      // Schon beschlossen, bevor Electron `before-quit` meldet: Dieses Beenden kommt vom Kern selbst (`takes`).
      allow()
      quit()
    },
    quitWhen: async (calm) => {
      if (phase === 'idle') await decide(calm)
    },
    isAsking: () => phase === 'asking',
    isQuitting: () => phase !== 'idle' && phase !== 'asking'
  }
}
