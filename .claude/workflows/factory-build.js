export const meta = {
  name: 'factory-build',
  description: 'Ein vertikales Paket bauen: je Ticket ein Schreiber im eigenen Worktree, ohne auf ein Review zu warten',
  phases: [{ title: 'Bauen' }],
}
/* global agent, args, log */
// Teil des Skills factory (.claude/skills/factory). Aufruf: Workflow mit name 'factory-build', sonst scriptPath. Je unabhängige
// Ticketkette ein eigener Lauf: Das Ergebnis kommt erst, wenn der letzte Schreiber fertig ist. args:
//   name         Paket, wie es der Nutzer lesen soll
//   slots        Schreiber zugleich in diesem Lauf; die Summe aller Läufe bleibt die vereinbarte Zahl
//   rules        absoluter Pfad zu writer-rules.md
//   main         absoluter Pfad des Hauptklons (für node_modules)
//   base, pr     Integrationsbranch, von dem jeder Schreiber abzweigt, und Nummer des Pull Requests
//                (pr darf fehlen, wenn jedes Ticket seinen branch nennt)
//   attribution  Zeilen am Ende jeder Commit-Nachricht
//   repo         Name des Repositorys im Auftrag, ohne Angabe Minimap
//   tickets      [{ id: '<bereich>/<NN>', file: '.scratch/<bereich>/issues/<NN>-*.md', extra?, deps?: [id], branch?, resume? }]
//                deps: nur IDs dieses Laufs, Vorgänger zuerst; was schon in base gemergt ist, gehört nicht hinein.
//                Der Branch heißt pr-<pr>/<bereich>-<NN>, wenn branch fehlt; auch '<bereich>-<NN>' gilt als id.
//                resume: Der Branch hat einen Zwischenstand und ist in keinem Worktree mehr ausgecheckt. Nach einem Abbruch erst
//                denselben Lauf fortsetzen (resumeFromRunId); resume ist für den Fall, dass es nichts fortzusetzen gibt.
// Rückgabe je Ticket: der Bericht und checked, gelesen aus delivery: grün, rot, abgebrochen, anderer Commit oder nicht geprüft.
//   built heißt nur, dass committet ist. Übergeben wird allein, was checked: 'grün' hat.
const REPORT = { type: 'object', required: ['branch', 'commit', 'built', 'report', 'questions', 'surprises'], properties: {
  branch: { type: 'string' }, commit: { type: 'string', description: 'voller SHA des letzten Commits, leer ohne Commit' },
  built: { type: 'boolean', description: 'true, wenn der Auftrag committet ist' },
  report: { type: 'string', description: 'je Kriterium oder Befund erfüllt/offen mit Beleg; gelaufene Tests mit Ergebnis; geteilte Dateien; Abweichungen; höchstens 25 Zeilen' },
  delivery: { type: 'string', description: 'Ausgabe von npm run factory -- liefern, unverändert; leer, wenn der Befehl nicht lief' },
  questions: { type: 'array', items: { type: 'string' } },
  surprises: { type: 'array', maxItems: 3, items: { type: 'string' }, description: 'was anders war als im Auftrag und der nächste Schreiber wissen muss, sonst leer' } } }
const given = args && typeof args === 'object' ? args : {}
const isText = v => typeof v === 'string' && v.trim() !== ''
/** Namen landen in Git-Befehlen des Auftrags: nichts, was eine Shell deutet oder Git für eine Option hält. */
const isRef = v => isText(v) && /^[\p{L}\p{N}_][\p{L}\p{N}_./+#@-]*$/u.test(v) && !v.includes('..')
/** Alles auf einmal, was am Aufruf fehlt: Ohne slots etwa startete kein Schreiber, und der Lauf endete nie. */
function problemsOf({ name, slots, rules, main, base, pr, attribution, tickets }) {
  const texts = Object.entries({ name, rules, main, base, attribution }).filter(([, v]) => !isText(v)).map(([k]) => `${k} fehlt`)
  const count = Number.isInteger(Number(slots)) && Number(slots) >= 1 ? [] : ['slots muss eine ganze Zahl ab 1 sein']
  if (!Array.isArray(tickets) || !tickets.length) return [...texts, ...count, 'tickets fehlt oder ist leer']
  const number = /^\d+$/.test(String(pr)) || tickets.every(t => isText(t?.branch)) ? [] : ['pr muss die Nummer des Pull Requests sein']
  const names = [...(isText(base) && !isRef(base) ? ['base'] : []), ...tickets.flatMap((t, at) => [isText(t?.branch) ? 'branch' : 'id'].filter(k => isText(t?.[k]) && !isRef(t[k])).map(k => `tickets[${at}].${k}`))]
  return [...texts, ...count, ...number, ...names.map(one => `${one} ist kein Name für einen Branch`), ...tickets.flatMap(ticketProblems)]
}
/** `kasse/04` und `kasse-04` ergeben denselben Branch, sind also dasselbe Ticket. */
const keyOf = id => id.replace('/', '-')
function ticketProblems(t, at, all) {
  if (!isText(t?.id)) return [`tickets[${at}]: id fehlt`]
  const before = all.slice(0, at).map(o => o?.id)
  return [
    ...(isText(t.file) ? [] : [`${t.id}: file fehlt`]),
    ...(before.some(id => isText(id) && keyOf(id) === keyOf(t.id)) ? [`${t.id} steht doppelt in tickets`] : []),
    ...(t.deps || []).filter(d => !before.includes(d)).map(d => `${t.id}: Vorgänger ${d} steht nicht davor in tickets`)
  ]
}
const problems = typeof args === 'string' ? ['args ist ein Text, erwartet wird das Objekt selbst'] : problemsOf(given)
if (problems.length) throw new Error(`factory-build, args stimmen nicht: ${problems.join('; ')}`)
const { name, slots, rules, main, base, pr, attribution, tickets, repo = 'Minimap' } = given
/** Wie viele Ketten nichts miteinander zu tun haben. */
function chains() {
  const chainOf = {}
  for (const t of tickets) {
    const joined = (t.deps || []).map(d => chainOf[d])
    for (const id of Object.keys(chainOf)) if (joined.includes(chainOf[id])) chainOf[id] = t.id
    chainOf[t.id] = t.id
  }
  return new Set(Object.values(chainOf)).size
}
if (chains() > 1) log(`${chains()} unabhängige Ketten in einem Lauf: Alle warten auf den langsamsten Schreiber. Besser je Kette ein Lauf.`)
let free = Number(slots)
const queue = []
const acquire = () => free > 0 ? (free--, Promise.resolve()) : new Promise(r => queue.push(r))
const release = () => { const n = queue.shift(); if (n) n(); else free++ }
const done = {}
/** Was der Lieferzettel sagt; ein Zettel zu einem anderen Commit als dem gemeldeten sagt nichts über ihn. */
function checkedOf({ commit, delivery }) {
  const word = /^(GRÜN|ROT|ABGEBROCHEN)(?=,|\s|$)/m.exec(delivery || '')?.[1]
  const about = /, Commit ([0-9a-f]{40,64}),/.exec(delivery || '')?.[1]
  if (!word || !about) return 'nicht geprüft'
  return about === commit ? word.toLowerCase() : 'anderer Commit'
}
async function build(t) {
  const deps = (await Promise.all((t.deps || []).map(d => done[d]))).filter(d => d && d.built).map(d => d.branch)
  const missing = (t.deps || []).length - deps.length
  await acquire()
  try {
    const branch = t.branch || `pr-${pr}/${keyOf(t.id)}`
    const start = t.resume
      ? `Dein Branch ${branch} gibt es schon mit einem ungeprüften Zwischenstand deines Vorgängers: \`git switch ${branch}\` statt \`switch -c\`, dann \`git merge --no-edit ${base}\`. Lies seinen Diff gegen ${base}, übernimm, was stimmt, und bring das Ticket zu Ende.`
      : `Branch: ${branch}
Basis: ${base}
Gibt es ${branch} schon, bist du der Neustart eines Schreibers, der hängen blieb: Statt \`git switch -c\` wechselst du darauf, liest seinen Diff gegen die Basis und machst dort weiter. Ist er in einem anderen Arbeitsbaum ausgecheckt, zweigst du ${branch}-2 davon ab (\`git switch -c ${branch}-2 ${branch}\`, bei vergebenem Namen die nächste Zahl) und nennst diesen Namen als branch im Bericht. In fremde Arbeitsbäume greifst du nicht ein.`
    const r = await agent(`Du bist Schreiber für genau einen Auftrag im Repository ${repo} (Paket „${name}“). Lies zuerst ${rules} und halte dich daran.
${start}
${deps.length ? `Danach holst du die Vorgänger in deinen Branch (hier ist Merge erlaubt), einen nach dem anderen: ${deps.map(d => `git merge --no-edit ${d}`).join('; ')}` : ''}${missing ? `\nAchtung: ${missing} Vorgänger wurde nicht gebaut; baue nur, was ohne ihn geht, und sag es.` : ''}
Vor \`npm run factory -- liefern\` holst du die Basis noch einmal, falls sie weiterlief: \`git merge --no-edit ${base}\` (hier ist Merge erlaubt). Kennt dein Branch den Befehl danach nicht („Missing script“), fährst du stattdessen \`npm run check:push -- --voll\` und deine Tests und sagst es im Bericht; delivery bleibt dann leer.
Hauptklon: ${main}
Zeilen am Ende jeder Commit-Nachricht:
${attribution}
Ticket: ${t.file}
${t.extra || ''}
Deine Rückgabe ersetzt den Bericht aus Regel 10; die Ausgabe von liefern kommt unverändert in delivery.`, { label: t.id, phase: 'Bauen', schema: REPORT, isolation: 'worktree' })
    const checked = r ? checkedOf(r) : 'nicht geprüft'
    log(`${t.id}: ${r && r.built ? 'gebaut' : 'NICHT gebaut'}, liefern: ${checked}`)
    return r ? { id: t.id, ...r, checked } : { id: t.id, built: false, checked }
  } catch (e) { return { id: t.id, built: false, checked: 'nicht geprüft', error: e.message } } finally { release() }
}
for (const t of tickets) done[t.id] = build(t)
return await Promise.all(tickets.map(t => done[t.id]))
