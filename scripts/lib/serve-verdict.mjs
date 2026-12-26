// Die Urteile über den Kern ohne Anzeige aus dem Linux-Paket (agenten-zugriff/36): Wurde er bereit, hat `core.status`
// geantwortet, ist er mit Strg+C zu Ende gegangen? Jede Funktion ergibt den Fehler als Satz oder nichts. Den Lauf macht
// `scripts/package/serve-linux-package.mjs`; er selbst startet Prozesse und läuft nur am gebauten Paket.

/** Bereit ist der Kern, wenn die CLI etwas gemeldet hat und noch läuft. */
export function startProblem({ running, stdout }) {
  return running && stdout !== '' ? undefined : 'Der Kern wurde nicht bereit.'
}

/** Die Antwort von `minimap core status --json`: gelungen und ohne Fenster. */
export function statusProblem({ code, stdout }) {
  if (code !== 0) return `core.status endete mit ${code}.`
  const { ok, result } = parsed(stdout)
  return ok === true && result?.window === 'none' ? undefined : 'core.status nennt nicht „kein Fenster“.'
}

function parsed(text) {
  try {
    return JSON.parse(text) ?? {}
  } catch {
    return {}
  }
}

/** Das Ende nach Strg+C: Die CLI meldet Erfolg, und vom Kern ist nichts übrig. */
export function endProblem({ exitCode, signalCode, core, coreLeft }) {
  if (exitCode !== 0) return `minimap serve endete nach Strg+C mit ${signalCode ?? exitCode}.`
  return coreLeft ? `Der Kern (PID ${core}) läuft nach dem Ende der CLI weiter.` : undefined
}
