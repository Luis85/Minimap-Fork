export const meta = {
  name: 'factory-review',
  description: 'Ein fertiges Paket prüfen, neben der Entwicklung: zwei Blickwinkel, auf Wunsch die Benutzung, dann eine Gegenprüfung',
  phases: [{ title: 'Prüfen' }, { title: 'Gegenprüfen' }],
}
/* global agent, args, log, parallel */
// Teil des Skills factory (.claude/skills/factory). Aufruf: Workflow mit name 'factory-review', sonst scriptPath. args:
//   name      Paket
//   repo      absoluter Pfad des Klons
//   tree      eigener Arbeitsbaum auf dem Stand des Pakets, node_modules verlinkt; dort dürfen Prüfer Tests fahren
//   scratch   eigener Ordner für Probedateien außerhalb des Repositorys
//   deviations  Zeilen, die ein Schreiber leicht falsch baut (aus Bauauftrag oder Plan), sonst leer
//   tickets   [{ id: '<bereich>/<NN>', merges: ['<Merge-Commit>', …], file: '.scratch/<bereich>/issues/<NN>-*.md' }]
//   notes     Plan mit Nummern der Entscheidungen, bekannte Grenzen der Maschine, andere Pakete an denselben Schnittstellen.
//             Nur Tatsachen: Begründungen des Schreibers gehören nicht hinein, sie nähmen das Urteil vorweg.
//   use       ein Satz: welchen Weg der Nutzer geht. Dann benutzt ein dritter Prüfer das Paket einmal wirklich (braucht tree).
//             Höchstens einer je Maschine; bei reinen Regeln und Listen weglassen.
// Rückgabe: Mit Einträgen in failed oder open ist das Paket nicht frei. open: Kriterien, die nicht belegt sind, und Tickets,
//   deren Kriterien niemand geprüft hat; belegen, als P1 eintragen oder als Grenze der Maschine benennen. severity in confirmed
//   ist die gegengeprüfte Stufe, verdict 'nicht gegengeprüft' lässt ihn stehen. used: Beleg der Benutzung.
const FINDINGS = { type: 'object', required: ['findings', 'criteria'], properties: {
  findings: { type: 'array', items: { type: 'object', required: ['ticket', 'severity', 'place', 'problem', 'fix'], properties: {
    ticket: { type: 'string' }, severity: { type: 'string', enum: ['P0', 'P1', 'P2'] }, place: { type: 'string' }, problem: { type: 'string' }, fix: { type: 'string' },
    rule: { type: 'string', description: 'die verletzte Regel, nicht nur das Beispiel, an dem sie auffiel' } } } },
  used: { type: 'string', description: 'nur bei der Benutzung: der gegangene Weg und Pfad des Bilds oder Ausgabe des Befehls' },
  criteria: { type: 'array', items: { type: 'object', required: ['ticket', 'criterion', 'verdict', 'evidence'], properties: {
    ticket: { type: 'string' }, criterion: { type: 'string' }, verdict: { type: 'string', enum: ['belegt', 'teilweise', 'nicht belegt'] }, evidence: { type: 'string' } } } } } }
const VERDICTS = { type: 'object', required: ['verdicts'], properties: { verdicts: { type: 'array', items: { type: 'object', required: ['index', 'real', 'reproduced', 'severity', 'why'], properties: {
  index: { type: 'integer' }, real: { type: 'boolean' }, reproduced: { type: 'boolean', description: 'nachgestellt, nicht nur gelesen' }, severity: { type: 'string', enum: ['P0', 'P1', 'P2'] }, why: { type: 'string' } } } } } }
const EVIDENCE = { type: 'object', required: ['checked'], properties: { checked: { type: 'array', items: { type: 'object', required: ['index', 'holds', 'why'], properties: {
  index: { type: 'integer' }, holds: { type: 'boolean', description: 'der genannte Beleg trägt das Kriterium wirklich' }, why: { type: 'string' } } } } } }
const MOST_P2 = 5
const given = args && typeof args === 'object' ? args : {}
const isText = v => typeof v === 'string' && v.trim() !== ''
/** Landet in Git-Befehlen des Auftrags: nichts, was eine Shell deutet oder Git für eine Option hält. */
const isRef = v => isText(v) && /^[\p{L}\p{N}_][\p{L}\p{N}_./+#@-]*$/u.test(v) && !v.includes('..')
/** Alles auf einmal, was am Aufruf fehlt. Ohne merges läse ein Prüfer irgendeinen Stand und gäbe ihn frei. */
function problemsOf({ name, repo, scratch, tree, use, tickets }) {
  const texts = Object.entries({ name, repo, scratch }).filter(([, v]) => !isText(v)).map(([k]) => `${k} fehlt`)
  const using = use === undefined || use === null || use === '' || (isText(use) && isText(tree)) ? [] : ['use braucht einen Satz und dazu tree']
  if (!Array.isArray(tickets) || !tickets.length) return [...texts, ...using, 'tickets fehlt oder ist leer']
  return [...texts, ...using, ...tickets.flatMap((t, at) => [
    ...(isText(t?.id) ? [] : [`tickets[${at}]: id fehlt`]),
    ...(isText(t?.file) ? [] : [`${t?.id ?? `tickets[${at}]`}: file fehlt`]),
    ...(Array.isArray(t?.merges) && t.merges.length && t.merges.every(isText) ? [] : [`${t?.id ?? `tickets[${at}]`}: merges fehlt oder ist leer`]),
    ...(Array.isArray(t?.merges) && t.merges.some(m => isText(m) && !isRef(m)) ? [`${t?.id ?? `tickets[${at}]`}: merges nennt etwas, das kein Commit ist`] : [])
  ])]
}
const problems = typeof args === 'string' ? ['args ist ein Text, erwartet wird das Objekt selbst'] : problemsOf(given)
if (problems.length) throw new Error(`factory-review, args stimmen nicht: ${problems.join('; ')}`)
const { name, repo, tree, scratch, deviations, tickets, notes, use } = given
const list = tickets.map(t => `- ${t.id}: Diff ${t.merges.map(m => `\`git diff ${m}^1 ${m}\``).join(', dann ')}, Ticket ${t.file} auf ${t.merges.at(-1)}`).join('\n')
const common = `Nur lesen im Repository ${repo}: keine Datei ändern, nichts committen, keinen Branch wechseln. Dateien eines Stands liest du mit git show <commit>:<pfad>. Du hast keins dieser Tickets gebaut. Probedateien legst du nur in einem eigenen neuen Ordner unter ${scratch} an, nie im Repository.${tree ? ` Zum Nachstellen gibt es den Arbeitsbaum ${tree}: Dort darfst du einzelne Testdateien fahren (npx vitest run --maxWorkers=1 <datei>) und nichts ändern. Prüf vorher, dass er die Merge-Commits unten enthält (\`git merge-base --is-ancestor <commit> HEAD\`); sonst sagt ein Test dort nichts, und du meldest es als Befund. Verboten sind npm run check, check:fast, build, E2E und npm install, sonst laufen mehrere schwere Läufe zugleich.` : ''}
Paket „${name}“:
${list}
${notes || ''}
P0: Datenverlust, Sicherheit, zweiter Schreiber, kaputtes Verhalten. P1: verfehltes Kriterium, Verstoß gegen Entscheidung, Anforderung oder Regel. P2: Rest, der sich lohnt, jeder mit seiner Folge für Nutzer oder Wartung. Nur Befunde mit Stelle und Beleg. Fehlende Haken, CI, check:fast, E2E und quality:change sind kein Befund, sie laufen später.`
const LENSES = [
  ['waechter', `Wächter des Plans: Prüfe jedes Abnahmekriterium jedes Tickets einzeln am Code (criteria), dazu die Entscheidungen und Anforderungen, die die Tickets nennen (per grep nach Nummer im verlinkten Plan) und docs/architecture.md.${deviations ? ` Prüfe auch jede dieser Zeilen, die ein Schreiber leicht falsch baut: ${deviations}` : ''} Achte auf gelockerte Regeln, verlängerte Erlaubnislisten, geänderte expect-Zeilen.`],
  ['verhalten', 'Fehlersuche: Versuche, das Paket kaputt zu machen. Wettläufe, Abbruch und Neustart, Fehlerpfade, leere, riesige und fremde Daten (auch Eingaben, an denen die Laufzeit überlinear wächst), Windows und macOS, vergessene Importeure und Mocks, Sicherheit an jeder Grenze, Tests, die ihr Kriterium nicht wirklich belegen, Schnittstellen zwischen den Tickets des Pakets. criteria darf leer bleiben.'],
  ...(use ? [['benutzung', `Benutzung: Geh diesen Weg des Nutzers einmal wirklich, statt ihn zu lesen: ${use} Nimm die laufende App (\`npm run live\` nach docs/howto/live-pruefung.md, eigenes Profil) oder den Befehl, in ${tree}; nur dafür gilt das Verbot unten nicht. Rühr keine Sitzung und keine Daten des Nutzers an und beende am Ende, was du gestartet hast. Melde in used den Weg mit Pfad des Bilds oder Ausgabe, und als Befund, was klemmt, verwirrt oder fehlt. Geht es auf dieser Maschine nicht, sag in used, woran es lag, und trag das Kriterium als „nicht belegt“ ein.`]] : []),
]
const reviews = await parallel(LENSES.map(([key, text]) => () => agent(`${text}\n${common}`, { label: key, phase: 'Prüfen', schema: FINDINGS })))
const findings = reviews.filter(Boolean).flatMap(r => r.findings)
const failed = LENSES.filter((_, i) => !reviews[i]).map(l => l[0])
if (use && reviews.at(-1) && !isText(reviews.at(-1).used)) failed.push('benutzung')
const criteria = reviews.filter(Boolean).flatMap(r => r.criteria)
const numbered = list => JSON.stringify(list.map((one, index) => ({ index, ...one })))
const proven = criteria.filter(c => c.verdict === 'belegt')
const second = (task, schema) => agent(`Gegenprüfung: ${task}`, { label: 'gegenprüfung', phase: 'Gegenprüfen', schema })
let verdicts = []
let checked = []
if (findings.length) {
  const v = await second(`Versuche jeden Befund am Code zu widerlegen. Einen doppelten markierst du beim späteren Index als real=false mit Verweis. Gib je Index ein Urteil und die berechtigte Stufe.\n${common}\nBefunde: ${numbered(findings)}`, VERDICTS)
  if (v) verdicts = v.verdicts
  else failed.push('gegenprüfung')
} else if (reviews.some(Boolean)) {
  // Kein Befund heißt nicht, dass es keinen gibt: Dann muss der Beleg halten.
  const v = await second(`Zu diesem Paket gibt es keinen Befund. Such unter den als „belegt“ gemeldeten Kriterien die mit dem schwächsten Beleg, höchstens fünf, und prüf am Code und im Ticket, ob der Beleg das Kriterium wirklich trägt. Gib je geprüftem Index ein Urteil.\n${common}\nKriterien: ${numbered(proven)}`, EVIDENCE)
  checked = v ? v.checked.filter(c => proven[c.index]) : []
  // Wer von belegten Kriterien keines nachsah, hat nichts gegengeprüft.
  if (!v || (proven.length && !checked.length)) failed.push('gegenprüfung')
}
const judged = findings.map((f, i) => ({ ...f, verdict: verdicts.find(v => v.index === i) || null }))
const real = judged.filter(f => !f.verdict || f.verdict.real).map(f => ({ ...f, severity: f.verdict ? f.verdict.severity : f.severity, verdict: f.verdict || 'nicht gegengeprüft' }))
const minor = real.filter(f => f.severity === 'P2').length
if (minor > MOST_P2) log(`${minor} P2: alle gehören in die Datei des Pakets, in eine Nachricht höchstens ${MOST_P2}.`)
/** Prüfer schreiben die Kennung mal mit Schrägstrich, mal mit Strich, mal mit dem Titel dahinter. */
const sameTicket = (id, said) => {
  const [short, words] = [id, String(said).trim()].map(one => one.replace('/', '-'))
  return words.startsWith(short) && !/^\w/.test(words.slice(short.length))
}
const open = [
  ...criteria.filter(c => c.verdict !== 'belegt'),
  ...checked.filter(c => !c.holds).map(c => ({ ...proven[c.index], verdict: 'nicht belegt', evidence: `Beleg trägt nicht: ${c.why}` })),
  ...tickets.filter(t => !criteria.some(c => sameTicket(t.id, c.ticket))).map(t => ({ ticket: t.id, criterion: 'alle', verdict: 'nicht belegt', evidence: 'kein Prüfer hat ein Kriterium dieses Tickets beurteilt' }))
]
if (open.length) log(`${open.length} Kriterien offen: Das Paket ist nicht frei.`)
return { name, failed, open,
  confirmed: real,
  refuted: judged.filter(f => f.verdict && !f.verdict.real).map(f => ({ place: f.place, problem: f.problem, why: f.verdict.why })),
  criteria,
  used: reviews.filter(Boolean).map(r => r.used).filter(isText).join('\n') }
