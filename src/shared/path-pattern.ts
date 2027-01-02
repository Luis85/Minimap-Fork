/**
 * Pfade mit Sternen (checks/22): `*` steht für beliebige Zeichen ohne Schrägstrich, `**` auch für Ordner, und ein Ordner
 * ohne Stern meint alles darin. Verglichen wird Stück für Stück, ohne regulären Ausdruck: Ein ungünstiges Muster kann so
 * niemanden aufhalten. Rein.
 */

/** Ein Teil eines Pfads gegen ein Muster mit `*`; der letzte Stern nimmt jeweils ein Zeichen mehr. */
function fitsPart(pattern: string, part: string): boolean {
  let [at, read, star, retry] = [0, 0, -1, 0]
  while (read < part.length) {
    if (pattern[at] === '*') [star, retry, at] = [at, read, at + 1]
    else if (pattern[at] === part[read]) [at, read] = [at + 1, read + 1]
    else if (star < 0) return false
    else [at, read, retry] = [star + 1, retry + 1, retry + 1]
  }
  return pattern.slice(at).replaceAll('*', '') === ''
}

export function fitsPattern(pattern: string, path: string): boolean {
  const wanted = pattern.replace(/\/$/, '').split('/')
  const parts = path.split('/')
  /** Welche Anfänge des Musters bis hierher passen; `wanted.length` heißt: das ganze. */
  let open = new Set([0])
  const spread = (from: Set<number>) => {
    // `**` passt auch auf gar keinen Ordner.
    for (const at of from) if (wanted[at] === '**') from.add(at + 1)
    return from
  }
  open = spread(open)
  for (const part of parts) {
    const next = new Set<number>()
    for (const at of open) {
      // Das Muster ist schon erfüllt: Der Pfad liegt darin.
      if (at === wanted.length) return true
      if (wanted[at] === '**') next.add(at)
      else if (fitsPart(wanted[at]!, part)) next.add(at + 1)
    }
    open = spread(next)
  }
  return open.has(wanted.length)
}
