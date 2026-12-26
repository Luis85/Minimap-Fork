// Liest und prüft die Dateien des Koordinationsbranchs; rein, ohne Git und ohne Dateisystem. Alles hier Gelesene schreiben
// auch andere: Was in Git-Aufrufe, Pfade oder Startprompts geht, muss vorher durch die Muster dieser Datei.

const STATUS = ['offen', 'vergeben', 'geliefert', 'nacharbeit', 'wartet', 'übernommen']
/** Status, in denen der Worker des Pakets noch daran arbeitet. */
export const ACTIVE = ['vergeben', 'nacharbeit', 'wartet']

const FILE = /^pakete\/(\d{2})-([a-z0-9]+(?:-[a-z0-9]+)*)\.md$/
export const isWorker = (name) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name) && name.length <= 40
export const isRepository = (name) => /^[A-Za-z0-9][\w.-]*\/[A-Za-z0-9_][\w.-]*$/.test(name)
/** Enger als Git: Der Name steht auch in Befehlen zum Kopieren, darum keine Zeichen mit Bedeutung in einer Shell. */
export const isBranch = (name) =>
  /^[\p{L}\p{N}][\p{L}\p{N}_.+/-]*$/u.test(name) && !/\.\.|\/\/|\/\.|\/$|\.$|\.lock(\/|$)/.test(name)

/** Text ohne Steuerzeichen, damit Fremdes weder das Terminal steuert noch neue Zeilen beginnt. */
export const clean = (text) => String(text).replace(/[\p{Cc}\u2028\u2029]+/gu, ' ').trim()

const FIELD = /^([\p{L}\w-]+):(.*)$/u
const HEAD = /^(\uFEFF?---[ \t]*\r?\n)([\s\S]*?)(\r?\n---[ \t]*(?:\r?\n|$))/

function scalar(raw) {
  const text = raw.trim()
  const quoted = /^(["'])(.*?)\1(?:\s+#.*)?$/.exec(text)
  return clean(quoted ? quoted[2] : text.replace(/(^|\s)#.*$/, ''))
}

function value(raw) {
  const list = /^\s*\[(.*)\](?:\s+#.*)?\s*$/.exec(raw)
  return list ? list[1].split(',').map(scalar).filter(Boolean) : scalar(raw)
}

/** Der Kopf zwischen den `---`: einfache Werte und Listen, kein volles YAML. Ohne Kopf null. */
export function readHead(text) {
  const match = HEAD.exec(text)
  if (!match) return null
  const fields = new Map()
  let last = ''
  for (const line of match[2].split(/\r?\n/)) {
    const pair = FIELD.exec(line)
    const item = /^\s*-\s+(.*)$/.exec(line)
    if (pair) fields.set((last = pair[1]), value(pair[2]))
    else if (item && last) fields.set(last, [...[fields.get(last)].flat().filter(Boolean), scalar(item[1])])
  }
  return fields
}

/** Ein doppeltes Feld liest und ändert jeder anders, etwa nach einem halb bereinigten Konflikt. */
function repeated(text) {
  const keys = (HEAD.exec(text)?.[2] ?? '').split(/\r?\n/).flatMap((line) => FIELD.exec(line)?.[1] ?? [])
  return keys.filter((key, i) => keys.indexOf(key) < i).map((key) => `\`${key}\` steht mehrfach im Kopf`)
}

/** Setzt Felder im Kopf; jede andere Zeile bleibt Zeichen für Zeichen, auch unbekannte Felder und Kommentare. */
export function setHead(text, values) {
  return text.replace(HEAD, (_all, open, body, close) => {
    const eol = open.endsWith('\r\n') ? '\r\n' : '\n'
    const lines = body.split(/\r?\n/)
    for (const [key, next] of Object.entries(values)) {
      const at = lines.findIndex((line) => line.startsWith(`${key}:`))
      if (at < 0) lines.push(`${key}: ${next}`)
      else lines[at] = `${key}: ${next}${/\s+#.*$/.exec(lines[at])?.[0] ?? ''}`
    }
    return open + lines.join(eol) + close
  })
}

const one = (fields, key) => [fields?.get(key) ?? ''].flat().join(', ')
export const isCommit = (text) => /^[0-9a-f]{7,40}$/.test(text)
const number = (text) => (/^\d$/.test(text) ? `0${text}` : text)

/** Der Kopf der Koordination mit dem, was daran nicht stimmt. */
function readCoordination(nr, text) {
  const fields = readHead(text ?? '')
  const [vorhaben, repository, pr, head] = ['vorhaben', 'repository', 'pr', 'head'].map((key) => one(fields, key))
  const target = one(fields, 'pr-repository') || repository
  const findings = repeated(text ?? '').map((problem) => `KOORDINATION.md: ${problem}`)
  if (!isRepository(target)) findings.push('KOORDINATION.md: `pr-repository` ist nicht <besitzer>/<name>')
  if (!isRepository(repository)) findings.push('KOORDINATION.md: `repository` fehlt oder ist nicht <besitzer>/<name>')
  if (!isBranch(head)) findings.push('KOORDINATION.md: `head` fehlt oder ist kein brauchbarer Branch-Name')
  if (pr !== String(nr)) findings.push(`KOORDINATION.md: \`pr\` ist nicht ${nr}`)
  return { head: { vorhaben, repository, target, pr, head }, findings }
}

/** Die Teile des Auftrags, die fehlen oder noch die Klammer der Vorlage tragen: Ein Worker kennt sonst nichts. */
function unfilled(text) {
  const end = String.raw`(?=^\*\*(?:Ziel|Umfang|Schon da|Grenzen|Fertig, wenn):|^#|(?![\s\S]))`
  const written = (name) => new RegExp(String.raw`^\*\*${name}:\*\*([\s\S]*?)${end}`, 'm').exec(text)?.[1].trim() ?? ''
  return ['Ziel', 'Umfang', 'Fertig, wenn'].filter((name) => /^(\([^()]*\))?$/.test(written(name)))
}

/** Ein Paket aus seiner Datei; `problems` nennt, was daran nicht stimmt. */
function readPackage(nr, file, text) {
  const [, id, name] = FILE.exec(file)
  const fields = readHead(text)
  if (!fields) return { problems: ['kein Kopf zwischen zwei Zeilen `---`'] }
  const branch = `pr-${nr}/${id}-${name}`
  const status = one(fields, 'status').normalize('NFC').toLowerCase().replace('uebernommen', 'übernommen')
  const pack = {
    ...{ nr: id, name, file, branch, status, titel: one(fields, 'titel') || name, worker: one(fields, 'worker') },
    braucht: [fields.get('braucht') ?? []].flat().filter(Boolean).map(number),
    ...{ commit: one(fields, 'commit'), pr: one(fields, 'pr').replace(/^#/, ''), frei: false }
  }
  const taken = STATUS.includes(status) && status !== 'offen'
  const problems = [
    ...repeated(text),
    ...unfilled(text).map((name) => `„${name}“ ist nicht ausgefüllt`),
    number(one(fields, 'paket')) !== id && `\`paket\` ist nicht ${id}`,
    one(fields, 'branch') !== branch && `\`branch\` ist nicht ${branch}`,
    !STATUS.includes(status) && `Status „${status}“ unbekannt (${STATUS.join(', ')})`,
    taken && !pack.worker && `Status „${status}“ ohne \`worker\``,
    pack.worker && !isWorker(pack.worker) && '`worker` hat andere Zeichen als a-z, 0-9 und -',
    pack.commit && !isCommit(pack.commit) && '`commit` ist kein Commit',
    status === 'geliefert' && !pack.commit && 'Status „geliefert“ ohne `commit`',
    pack.pr && !/^\d+$/.test(pack.pr) && '`pr` ist keine Nummer'
  ]
  return { pack, problems: problems.filter(Boolean) }
}

/** Die Nummern, die einander im Kreis brauchen: Was nichts Übriges braucht oder wen niemand Übriges braucht, fällt weg. */
function circle(packages) {
  let rest = packages
  for (;;) {
    const kept = rest.filter(
      (one) => rest.some((other) => one.braucht.includes(other.nr)) && rest.some((other) => other.braucht.includes(one.nr))
    )
    if (kept.length === rest.length) return kept.map((one) => one.nr)
    rest = kept
  }
}

/**
 * Der ganze Stand aus `files` (Pfad auf Inhalt). Ein Paket mit Befund steht in der Liste, ist aber nie frei.
 */
export function readState(nr, files) {
  const { head, findings } = readCoordination(nr, files.get('KOORDINATION.md'))
  const headOk = findings.length === 0
  const bad = new Set()
  const packages = []
  for (const [file, text] of [...files].filter(([path]) => path.startsWith('pakete/')).sort()) {
    const { pack, problems } = FILE.test(file)
      ? readPackage(nr, file, text)
      : { problems: ['heißt nicht <nn>-<name>.md mit a-z, 0-9 und -'] }
    findings.push(...problems.map((problem) => `${clean(file)}: ${problem}`))
    if (pack) packages.push(pack)
    if (problems.length) bad.add(file)
  }
  const find = (id) => packages.filter((pack) => pack.nr === id)
  for (const pack of packages) {
    if (find(pack.nr).length > 1) findings.push(`${pack.file}: Nummer ${pack.nr} ist doppelt`)
    for (const id of pack.braucht) if (!find(id).length) findings.push(`${pack.file}: braucht ${id}, das es nicht gibt`)
  }
  const inCircle = circle(packages)
  if (inCircle.length) findings.push(`Kreis: ${inCircle.join(', ')} brauchen einander`)
  const done = (id) => find(id).length === 1 && find(id)[0].status === 'übernommen'
  for (const pack of packages)
    pack.frei = !bad.has(pack.file) && pack.status === 'offen' && find(pack.nr).length === 1 && pack.braucht.every(done)
  return { head, packages, findings, headOk }
}

/** Der Stand eines Pakets in Worten: „frei“ und „wartet auf …“ sind berechnet, der Rest steht im Kopf. */
export function describe(pack, packages) {
  if (pack.frei) return 'frei'
  const open = pack.braucht.filter((id) => !packages.some((one) => one.nr === id && one.status === 'übernommen'))
  return pack.status === 'offen' && open.length ? `offen, braucht ${open.join(', ')}` : pack.status
}
