/**
 * Die App aus dem Quelltext, immer auf dem letzten geprüften Stand (remote-control/121). Hier steht, was der Dienst
 * entscheidet: welcher Stand der nächste ist, wann er ihn übernimmt und was nach dem Ende der App geschieht. Git, GitHub
 * und die Prozesse kommen von `scripts/dev/app-dienst.mjs`.
 */

/** Eine von beiden muss für genau diesen Commit grün sein: die erste am Entwurf, die zweite an der bereiten PR. */
const GATES = ['Entwurf grün', 'CI grün']
/** So viele Stände sieht der Dienst je Mal höchstens bei GitHub nach. */
const MOST = 10

/** So oft sieht der Dienst nach einem neuen Stand. */
export const LOOK_MS = 120_000
/** So lange darf die App nach ihrer Zusage zum Beenden brauchen; danach gilt das Beenden als abgebrochen. */
export const LEAVE_MS = 120_000
/** Lief sie so lange, war der Start gelungen: Der nächste Absturz zählt wieder als erster. */
const STEADY_MS = 60_000
/** So oft nacheinander versucht er einen Stand, der nicht läuft; dazwischen wartet er. */
const ATTEMPTS = 3
const PAUSES_MS = [5_000, 30_000]
/** So lange hat ein neuer Stand Zeit für sein Lebenszeichen (remote-control/122). */
export const TRIAL_MS = 120_000
const PROBE_MS = 5_000

/** Was ein Update anhält, bis jemand am Rechner eingreift. Das Handy nennt es auch (`src/shared/remote/update.ts`). */
const HELD = {
  branch: 'Der Worktree steht auf einem anderen Branch',
  changes: 'Im Worktree gibt es lokale Änderungen',
  commits: 'Der Worktree hat eigene Commits',
  rewritten: 'Der Verlauf des Branches wurde umgeschrieben',
  dependencies: 'package-lock.json hat sich geändert; erst installieren',
  paused: 'Updates sind angehalten',
  backup: 'Die Chats ließen sich nicht sichern'
}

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
 * Der nächste Stand für den Worktree: `{ target }`, `{ held }`, wenn etwas dagegen spricht (`HELD`), `{ reason }`, solange
 * nur die CI fehlt, oder `{}`, wenn er aktuell ist. `git(args)` liefert `{ status, stdout }`, `verdict(commit)` das
 * Ergebnis von `verdictOf`, `heads()` die Commits, die auf GitHub Kopf des Branches waren, den neuesten zuerst: Nur sie
 * kommen in Frage, denn ein Merge kann sie im Verlauf zum zweiten Elternteil machen und bringt andere, nie geprüfte
 * Commits mit (remote-control/149). `failed`: der Stand, der zuletzt nicht lief; nur ein neuerer kommt noch in Frage.
 */
export async function nextVersion({ git, verdict, heads }, { remote, local, failed }) {
  const read = (...args) => {
    const { status, stdout } = git(args)
    if (status !== 0) throw Error(`git ${args[0]} ist gescheitert`)
    return stdout.trim()
  }
  const within = (older, newer) => git(['merge-base', '--is-ancestor', older, newer]).status === 0
  if (read('rev-parse', '--abbrev-ref', 'HEAD') !== local) return { held: 'branch' }
  if (read('status', '--porcelain')) return { held: 'changes' }
  const head = read('rev-parse', 'HEAD')
  const tip = read('rev-parse', `refs/remotes/origin/${remote}`)
  if (head === tip) return {}
  if (!within(head, tip)) return { held: within(tip, head) ? 'commits' : 'rewritten' }
  const fits = (id) => id !== head && within(head, id) && within(id, tip) && !(failed && within(id, failed))
  const newer = [...new Set(await heads())].filter(fits).slice(0, MOST)
  for (const target of newer) {
    if ((await verdict(target)) !== 'green') continue
    // Alle Worktrees teilen sich `node_modules`: Ein Stand mit anderen Abhängigkeiten braucht einen Menschen.
    if (git(['diff', '--quiet', head, target, '--', 'package-lock.json']).status !== 0) return { held: 'dependencies' }
    return { target }
  }
  return { reason: 'Kein neuerer Stand ist fertig geprüft und grün' }
}

/** Ob die App ordentlich endete; nach einem Speichermangel tut sie das nur dem Code nach. */
const endedWell = ({ code, starved }) => code === 0 && !starved

/** Warum ein Stand nicht gilt, der bis zum Ende seiner Frist kein Lebenszeichen gab. Ohne Freigabe oder Netzwerk gilt er. */
const unheard = (answer) => (answer === 'offline' ? undefined : { silent: true })
/** Dasselbe für ein Ende davor: Beendet sie der Nutzer, ist das kein Fehler; hätte sie erst noch antworten sollen, schon. */
const endedEarly = (end, answers) => (endedWell(end) && !answers ? undefined : end)

const messageOf = (error) => (error instanceof Error ? error.message : String(error))

/**
 * Hält die App am Laufen, bis der Nutzer sie beendet oder `stop` auslöst. Nie laufen zwei Fassungen zugleich: Der Stand
 * wechselt nur, während keine App läuft. Ein neuer Stand gilt erst nach seinem Lebenszeichen; bleibt es aus, läuft wieder
 * der vorige (remote-control/122).
 *
 * - `next(failed)`: das Ergebnis von `nextVersion` · `apply(target)`: übernimmt ihn und nennt den vorigen · `back(commit)`
 * - `chats`: `save(target)` kopiert die Chats und nennt die Kopie, `restore(target, saved)` setzt sie wieder ein
 * - `start()`: startet die App; `ended` ergibt ihren Endcode, `end()` beendet sie, zur Not hart, `starved()` sagt nach dem
 *   Ende, ob systemd sie wegen Speichermangels beendete: Sie endet dann geordnet mit Code 0 (remote-control/329)
 * - `expected()`: ob nach dem Start die Handyseite antworten soll · `probe()`: `yes`, `no` oder `offline` ohne Netzwerk
 * - `request`: die Vormerkung, die die App liest und zum Beenden löscht (`put`, `drop`, `pending`)
 * - `state`: was die App dem Handy zum Update sagt (`read`, `write`); übersteht den Dienst
 */
export async function keepRunning(parts) {
  const { next, apply, back, chats, start, expected, probe, request, state, wait, now, say, stop } = parts
  let known = state.read()
  function note(change) {
    known = { ...known, ...change }
    state.write(known)
  }
  let told
  /** Jeden Grund einmal, nicht alle zwei Minuten. */
  const tell = (text) => {
    if (text && text !== told) say(text)
    told = text
  }
  /** Ohne Kopie der Chats kein Update (remote-control/129). Nichts, wenn sie nicht gelingt. */
  function saved(target) {
    try {
      return { chats: chats.save(target) }
    } catch (error) {
      return { problem: `${HELD.backup}: ${messageOf(error)}` }
    }
  }
  /** Der nächste Stand, der sich übernehmen lässt; `running`: Die App läuft noch. */
  async function look(running) {
    try {
      const { target, held, reason } = await next(known.failed?.target)
      // Neben der App nur zur Probe, solange es zuletzt scheiterte: Sie soll nicht umsonst enden.
      const copy = target && (!running || known.held === 'backup') ? saved(target) : {}
      const hold = copy.problem ? 'backup' : held
      if (hold !== known.held) note({ held: hold })
      tell(copy.problem ?? (held ? HELD[held] : reason))
      return target && !copy.problem ? { target, chats: copy.chats } : undefined
    } catch (error) {
      tell(`Nachsehen nicht möglich: ${messageOf(error)}`)
      return undefined
    }
  }
  /** Der neue und der vorige Stand, wenn es einen neuen gab. */
  async function update() {
    const found = await look(false)
    if (!found) return undefined
    const { target } = found
    try {
      const previous = await apply(target)
      say(`Neuer Stand ${target.slice(0, 10)}`)
      return { ...found, previous }
    } catch (error) {
      say(`${target.slice(0, 10)} ließ sich nicht übernehmen: ${messageOf(error)}`)
      return undefined
    }
  }

  /** Wartet auf das Lebenszeichen eines neuen Standes. Nichts: Es kam. Sonst, warum er nicht gilt. */
  async function trial(ended, answers) {
    const began = now()
    for (;;) {
      const answer = answers ? await probe() : 'offline'
      if (answer === 'yes') return undefined
      // Ohne Freigabe oder Netzwerk genügt es, dass die App so lange läuft.
      if (now() - began >= TRIAL_MS) return unheard(answer)
      const end = await Promise.race([ended, wait(PROBE_MS)])
      if (stop.aborted) return undefined
      if (end) return endedEarly(end, answers)
    }
  }

  /** Wartet auf das Ende der App und merkt derweil neue Stände vor. `accepted`: Sie endete für das Update. */
  async function follow(ended) {
    let offered = false
    let taken
    const leaving = () => {
      if (offered && !request.pending()) {
        offered = false
        taken = now()
      }
      return taken !== undefined && now() - taken < LEAVE_MS
    }
    for (;;) {
      const end = await Promise.race([ended, wait(LOOK_MS)])
      if (end || stop.aborted) return { ...(end ?? (await ended)), accepted: leaving() }
      if (leaving()) continue
      const found = await look(true)
      // Während des Nachsehens kann sie zugesagt haben; eine zweite Vormerkung sähe aus wie keine Zusage.
      if (leaving()) continue
      if (found) request.put(found.target)
      else request.drop()
      offered = !!found
    }
  }

  /** Zurück zum vorigen Stand; der gescheiterte kommt nicht noch einmal. */
  async function rollBack({ target, previous, chats: saved }) {
    await back(previous)
    try {
      chats.restore(target, saved)
    } catch (error) {
      // Der vorige Stand überschreibt nichts, was er nicht lesen kann: Kopie und Datei bleiben für einen Menschen.
      say(`Die Chats von vor dem Update ließen sich nicht einsetzen: ${messageOf(error)}`)
    }
    note({ failed: { target, running: previous } })
    say(`Zurück auf ${previous.slice(0, 10)}; ${target.slice(0, 10)} wird nicht noch einmal versucht`)
  }

  /** So oft lief die App nacheinander nicht richtig an. */
  let misses = 0
  /** Nach einem Rückfall muss sich auch der vorige Stand melden. */
  let returned = false
  let answers = false
  function startOver() {
    misses = 0
    returned = false
  }

  /** Ob ein neuer oder wieder eingesetzter Stand richtig anlief; sonst, warum nicht. */
  async function check(ended, fresh) {
    const miss = fresh || returned ? await trial(ended, answers) : undefined
    if (miss) say(miss.silent ? 'Die Handyseite antwortet nicht' : `Die App endete beim Start mit Code ${miss.code}`)
    else if (fresh && !stop.aborted) note({ failed: undefined })
    return miss
  }

  /** Der letzte Versuch bleibt offen, auch ohne Antwort: Am Rechner lässt er sich vielleicht noch bedienen. */
  async function endSilent(app) {
    if (misses < ATTEMPTS - 1) await app.end()
    else say(`Auch nach ${ATTEMPTS} Versuchen antwortet die Handyseite nicht; die App bleibt offen`)
  }

  /** Wie lange der Dienst nach diesem Ende bis zum neuen Start wartet; nichts, wenn er selbst endet. */
  function pauseAfter(end, miss, began) {
    if (endedWell(end) && !miss) {
      say('Die App wurde beendet; der Dienst startet sie erst nach der nächsten Anmeldung')
      return undefined
    }
    misses = !miss && now() - began > STEADY_MS ? 1 : misses + 1
    const why = end.starved ? 'wegen Speichermangels' : `mit Code ${end.code}`
    if (misses >= ATTEMPTS) {
      say(`Die App lief ${ATTEMPTS}-mal nacheinander nicht; der Dienst gibt auf. Zuletzt endete sie ${why}`)
      return undefined
    }
    const pause = PAUSES_MS[misses - 1] ?? 0
    say(`Die App endete ${why}; neuer Start in ${pause / 1000} s`)
    return pause
  }

  /** Ein Lauf der App vom Nachsehen bis zu ihrem Ende. Ergibt, ob danach noch einer folgt. */
  async function round() {
    request.drop()
    const fresh = await update()
    if (stop.aborted) return false
    if (fresh) startOver()
    // Den Rückfall misst er an dem, was vor dem Update galt; der gescheiterte Stand kann es geändert haben.
    if (!returned) answers = expected()
    const began = now()
    const app = await start()
    const ended = app.ended.then((code) => ({ code, starved: app.starved() }))
    const miss = await check(ended, fresh)
    if (miss && fresh) {
      await app.end()
      await rollBack(fresh)
      returned = true
      return true
    }
    if (miss?.silent) await endSilent(app)
    const { accepted, ...end } = await follow(ended)
    request.drop()
    if (stop.aborted) return false
    if (accepted) {
      startOver()
      return true
    }
    const pause = pauseAfter(end, miss, began)
    if (pause === undefined) return false
    await wait(pause)
    return true
  }

  let again = true
  while (again && !stop.aborted) again = await round()
}

/** Ein Wort in einer Unit: Anführungszeichen, `%` und `$` haben dort eine eigene Bedeutung. */
const quoted = (text) => `"${text.replaceAll('\\', '\\\\').replaceAll('"', '\\"').replaceAll('%', '%%')}"`
const argument = (text) => quoted(text).replaceAll('$', '$$$$')

/**
 * Der `PATH` des Nutzers ohne die Ordner, die `npm run` voranstellt: `node_modules/.bin` jedes Ordners aufwärts, zuletzt
 * `node-gyp-bin`. Sonst fänden Agenten in der App zuerst die Programme von Minimap (remote-control/331). Hinter
 * `node-gyp-bin` steht nur, was der Nutzer selbst eingetragen hat.
 */
export function pathWithoutNpm(path) {
  const folders = path.split(':')
  const last = folders.findLastIndex((folder) => folder.endsWith('/node-gyp-bin'))
  return folders.filter((folder, at) => at > last || !/\/(node_modules\/\.bin|node-gyp-bin)$/.test(folder)).join(':')
}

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
# Wird ein Programm eines Agenten aus Speichermangel beendet, bleibt die App. Für ihren Hauptprozess gilt \`scopeRule\`.
OOMPolicy=continue

[Install]
WantedBy=default.target
`

/**
 * Electron verlegt seinen Hauptprozess und alles, was er startet, aus dem Dienst in einen eigenen Scope
 * `app-minimap-<pid>.scope`. Dort gilt die Vorgabe `OOMPolicy=stop`: Beendet der Kernel ein Programm eines Agenten, beendet
 * systemd die ganze App (remote-control/329). Diese Ergänzung gilt für jeden Scope mit diesem Namen, `folder` ist ihr
 * Ordner neben der Unit.
 */
export const scopeRule = {
  folder: 'app-minimap-.scope.d',
  file: 'speichermangel.conf',
  text: '[Scope]\nOOMPolicy=continue\n'
}

/** Die Umgebung der Anmeldung aus `systemctl --user show-environment`; Werte mit Sonderzeichen fehlen. */
export const sessionEnvironment = (text) =>
  Object.fromEntries(
    text.split('\n').flatMap((line) => {
      const at = line.indexOf('=')
      const value = line.slice(at + 1)
      return at > 0 && !value.startsWith("$'") ? [[line.slice(0, at), value]] : []
    })
  )

/**
 * Ob diese Befehlszeile aus `/proc` die App aus ihrem Arbeitsordner startet (`electron .`). Electron überschreibt seine
 * eigene: Dann steht sie als ein Text mit Leerzeichen da, sonst trennen Nullzeichen.
 */
export const opensOwnFolder = (cmdline) => /^[^\0]*electron[\0 ]\.(?:[\0 ]|$)/.test(cmdline)
