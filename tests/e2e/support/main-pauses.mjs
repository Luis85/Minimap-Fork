// Was der Hauptprozess in seiner längsten Pause tat (remote-control/542). Ein Takt von 10 ms misst je Pause die Uhrzeit
// und die Rechenzeit des Hauptthreads, ein Profil dazu nennt die Funktionen. Wenig Rechenzeit in einer langen Pause heißt:
// Der Thread wartete oder der Rechner stand; viel heißt: Die App rechnete selbst.
//
// `startPauses` und `stopPauses` laufen im Hauptprozess und verwenden darum keine Variablen von außen.

/** Beginnt mit dem Profil: Sein Start hält den Hauptprozess kurz an und zählt nicht mit. */
export async function startPauses() {
  const { Session } = process.getBuiltinModule('node:inspector/promises')
  const { monitorEventLoopDelay } = process.getBuiltinModule('node:perf_hooks')
  const session = new Session()
  session.connect()
  await session.post('Profiler.enable')
  await session.post('Profiler.setSamplingInterval', { interval: 2_000 })
  await session.post('Profiler.start')
  const micros = () => Number(process.hrtime.bigint() / 1_000n)
  const computed = () => {
    const { user, system } = process.threadCpuUsage()
    return user + system
  }
  const delay = monitorEventLoopDelay({ resolution: 10 })
  const state = { longest: { from: 0, to: 0, cpu: 0 }, at: micros(), cpu: computed() }
  const look = () => {
    const [at, cpu] = [micros(), computed()]
    if (at - state.at > state.longest.to - state.longest.from)
      state.longest = { from: state.at, to: at, cpu: cpu - state.cpu }
    Object.assign(state, { at, cpu })
  }
  const tick = setInterval(look, 10)
  delay.enable()
  globalThis.minimapPauses = { session, delay, state, look, tick }
}

/** Verzögerung der Ereignisschleife, die längste Pause (µs) und das Profil. */
export async function stopPauses() {
  const { session, delay, state, look, tick } = globalThis.minimapPauses
  // Eine Pause, die bis hierher reicht, sah der Takt noch nicht.
  look()
  delay.disable()
  clearInterval(tick)
  delete globalThis.minimapPauses
  const { profile } = await session.post('Profiler.stop')
  session.disconnect()
  return {
    mainMaxDelayMs: Math.round(delay.max / 1e6),
    mainP99Ms: Math.round(delay.percentile(99) / 1e6),
    longest: state.longest,
    profile
  }
}

const place = ({ functionName, url, lineNumber }) => {
  const file = url.split('/').slice(-2).join('/')
  return `${functionName || '(ohne Namen)'}${file && ` ${file}:${lineNumber + 1}`}`
}

/** Ab diesem Abstand (µs) fehlen Stichproben; üblich sind 2 ms. */
const GAP = 20_000

/** Je Funktion die Zeit an der Spitze des Stapels in `from` bis `to`, die längsten zuerst. */
function spentIn({ nodes, samples = [], timeDeltas = [], startTime }, { from, to }) {
  const names = new Map(nodes.map(({ id, callFrame }) => [id, place(callFrame)]))
  const spent = new Map()
  let at = startTime
  samples.forEach((id, index) => {
    const before = at
    at += timeDeltas[index] ?? 0
    const inside = Math.min(at, to) - Math.max(before, from)
    // Ein Abstand gehört zu dem, was an seinem Anfang lief. Wartet der Thread auf die Platte, fehlen die Stichproben, bis er
    // zurück ist: Der Anfang nennt dann nur die Funktion davor, das Ende die, in der er wartete.
    const first = names.get(samples[index - 1] ?? id)
    const last = names.get(id)
    const name = at - before < GAP || first === last ? first : `${first} bis ${last}`
    if (inside > 0) spent.set(name, (spent.get(name) ?? 0) + inside)
  })
  return [...spent].sort(([, a], [, b]) => b - a)
}

const ms = (micros) => Math.round(micros / 1_000)

/** Die längste Pause in ms und was darin lief, samt einem Satz für die Meldung des Tests. */
export function describePause({ longest, profile }) {
  const wallMs = ms(longest.to - longest.from)
  const cpuMs = ms(longest.cpu)
  const ran = spentIn(profile, longest)
    .slice(0, 8)
    .map(([name, micros]) => `${name} ${ms(micros)} ms`)
  return {
    ...{ wallMs, cpuMs, ran },
    text: `Längste Pause ${wallMs} ms, davon rechnete der Hauptthread ${cpuMs} ms. Darin lief: ${ran.join(', ') || 'nichts Erfasstes'}`
  }
}
