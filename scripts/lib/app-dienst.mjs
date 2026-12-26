/**
 * Die App aus dem Quelltext, immer auf dem letzten geprüften Stand (remote-control/121). Hier steht, was der Dienst
 * entscheidet: welcher Stand der nächste ist, wann er ihn übernimmt und was nach dem Ende der App geschieht. Git, GitHub
 * und die Prozesse kommen von `scripts/dev/app-dienst.mjs`.
 */

/** Eine von beiden muss für genau diesen Commit grün sein: die erste am Entwurf, die zweite an der bereiten PR. */
const GATES = ['Entwurf grün', 'CI grün']
/** So viele Commits sieht der Dienst je Mal höchstens bei GitHub nach. */
const MOST = 10

/** So oft sieht der Dienst nach einem neuen Stand. */
export const LOOK_MS = 120_000
/** So lange darf die App nach ihrer Zusage zum Beenden brauchen; danach gilt das Beenden als abgebrochen. */
export const LEAVE_MS = 120_000
/** Lief sie so lange, war der Start gelungen: Der nächste Absturz zählt wieder als erster. */
const STEADY_MS = 60_000
const PAUSES_MS = [5_000, 30_000, 90_000, 300_000]

/**
 * `green`, `red` oder `open` (läuft noch oder fehlt) aus den Prüfungen eines Commits. Der jüngste Lauf entscheidet: Wird
 * ein Entwurf bereit, prüft die CI denselben Commit noch einmal.
 */
export function verdictOf(checks) {
  const [last] = checks
    .filter(({ name, app, conclusion }) => app === 'github-actions' && GATES.includes(name) && conclusion !== 'skipped')
    .toSorted((a, b) => (b.started ?? '').localeCompare(a.started ?? ''))
  if (!last || last.status !== 'completed') return 'open'
  return last.conclusion === 'success' ? 'green' : 'red'
}

/**
 * Der nächste Stand für den Worktree: `{ target }`, `{ reason }`, wenn etwas dagegen spricht, oder `{}`, wenn er aktuell
 * ist. `git(args)` liefert `{ status, stdout }`, `verdict(commit)` das Ergebnis von `verdictOf`.
 */
export async function nextVersion({ git, verdict }, { remote, local }) {
  const read = (...args) => {
    const { status, stdout } = git(args)
    if (status !== 0) throw Error(`git ${args[0]} ist gescheitert`)
    return stdout.trim()
  }
  const within = (older, newer) => git(['merge-base', '--is-ancestor', older, newer]).status === 0
  if (read('rev-parse', '--abbrev-ref', 'HEAD') !== local) return { reason: `Der Worktree steht nicht auf ${local}` }
  if (read('status', '--porcelain')) return { reason: 'Im Worktree gibt es lokale Änderungen' }
  const head = read('rev-parse', 'HEAD')
  const tip = read('rev-parse', `refs/remotes/origin/${remote}`)
  if (head === tip) return {}
  if (!within(head, tip)) {
    if (within(tip, head)) return { reason: 'Der Worktree hat eigene Commits' }
    return { reason: `Der Verlauf von ${remote} wurde umgeschrieben` }
  }
  const newer = read('rev-list', '--first-parent', '--ancestry-path', `--max-count=${MOST}`, `${head}..${tip}`).split(
    '\n'
  )
  for (const target of newer.filter((commit) => commit && within(head, commit))) {
    if ((await verdict(target)) !== 'green') continue
    // Alle Worktrees teilen sich `node_modules`: Ein Stand mit anderen Abhängigkeiten braucht einen Menschen.
    if (git(['diff', '--quiet', head, target, '--', 'package-lock.json']).status !== 0)
      return { reason: `package-lock.json ist in ${target.slice(0, 10)} anders; erst installieren` }
    return { target }
  }
  return { reason: 'Kein neuer Stand ist fertig geprüft und grün' }
}

const messageOf = (error) => (error instanceof Error ? error.message : String(error))

/**
 * Hält die App am Laufen, bis der Nutzer sie beendet oder `stop` auslöst. Nie laufen zwei Fassungen zugleich: Der Stand
 * wechselt nur, während keine App läuft.
 *
 * - `next()`: das Ergebnis von `nextVersion` · `apply(target)`: übernimmt ihn
 * - `start()`: startet die App; `ended` ergibt ihren Endcode
 * - `request`: die Vormerkung, die die App liest und zum Beenden löscht (`put`, `drop`, `pending`)
 */
export async function keepRunning({ next, apply, start, request, wait, now, say, stop }) {
  let told
  /** Jeden Grund einmal, nicht alle zwei Minuten. */
  const tell = (text) => {
    if (text && text !== told) say(text)
    told = text
  }
  async function look() {
    try {
      const { target, reason } = await next()
      tell(reason)
      return target
    } catch (error) {
      tell(`Nachsehen nicht möglich: ${messageOf(error)}`)
      return undefined
    }
  }
  async function update() {
    const target = await look()
    if (!target) return
    try {
      await apply(target)
      say(`Neuer Stand ${target.slice(0, 10)}`)
    } catch (error) {
      say(`${target.slice(0, 10)} ließ sich nicht übernehmen: ${messageOf(error)}`)
    }
  }

  /** Wartet auf das Ende der App und merkt derweil neue Stände vor. `accepted`: Sie endete für das Update. */
  async function follow(app) {
    let offered = false
    let taken
    const leaving = () => {
      if (offered && !request.pending()) {
        offered = false
        taken = now()
      }
      return taken !== undefined && now() - taken < LEAVE_MS
    }
    const ended = app.ended.then((code) => ({ code }))
    for (;;) {
      const end = await Promise.race([ended, wait(LOOK_MS)])
      if (end || stop.aborted) return { ...(end ?? (await ended)), accepted: leaving() }
      if (leaving()) continue
      const target = await look()
      // Während des Nachsehens kann sie zugesagt haben; eine zweite Vormerkung sähe aus wie keine Zusage.
      if (leaving()) continue
      if (target) request.put(target)
      else request.drop()
      offered = !!target
    }
  }

  let crashes = 0
  while (!stop.aborted) {
    request.drop()
    await update()
    if (stop.aborted) return
    const began = now()
    const { code, accepted } = await follow(await start())
    request.drop()
    if (stop.aborted) return
    if (accepted) {
      crashes = 0
      continue
    }
    if (code === 0) return say('Die App wurde beendet; der Dienst startet sie erst nach der nächsten Anmeldung wieder')
    crashes = now() - began > STEADY_MS ? 1 : crashes + 1
    const pause = PAUSES_MS[Math.min(crashes, PAUSES_MS.length) - 1] ?? 0
    say(`Die App endete mit Code ${code}; neuer Start in ${pause / 1000} s`)
    await wait(pause)
  }
}

/** Ein Wort in einer Unit: Anführungszeichen, `%` und `$` haben dort eine eigene Bedeutung. */
const quoted = (text) => `"${text.replaceAll('\\', '\\\\').replaceAll('"', '\\"').replaceAll('%', '%%')}"`
const argument = (text) => quoted(text).replaceAll('$', '$$$$')

/** Die systemd-Unit im Benutzerkonto. */
export const unitOf = ({ worktree, command, path }) => `[Unit]
Description=Minimap aus dem Quelltext, auf dem letzten geprüften Stand

[Service]
Type=exec
WorkingDirectory=${worktree.replaceAll('%', '%%')}
ExecStart=${command.map(argument).join(' ')}
Environment=${quoted(`PATH=${path}`)}
# Der Dienst beendet die App selbst. Sessions im Hintergrund laufen weiter, auch wenn er endet.
KillMode=process
TimeoutStopSec=90
Restart=on-failure
RestartSec=10
# Wird ein Programm eines Agenten aus Speichermangel beendet, bleibt die App.
OOMPolicy=continue

[Install]
WantedBy=default.target
`

/** Die Umgebung der Anmeldung aus `systemctl --user show-environment`; Werte mit Sonderzeichen fehlen. */
export const sessionEnvironment = (text) =>
  Object.fromEntries(
    text.split('\n').flatMap((line) => {
      const at = line.indexOf('=')
      const value = line.slice(at + 1)
      return at > 0 && !value.startsWith("$'") ? [[line.slice(0, at), value]] : []
    })
  )
