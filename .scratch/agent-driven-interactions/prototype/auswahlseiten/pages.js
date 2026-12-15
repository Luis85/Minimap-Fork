// Lokale Beispieldaten für die gemeinsame Designprüfung.
const items = [
  ['Release planen', 'Produktplanung', 'Grilling', 'list'],
  ['Navigation vergleichen', 'Frontend', 'Vergleich', 'split'],
  ['Benachrichtigungen', 'Desktop', 'Konfiguration', 'settings'],
  ['Architektur erkunden', 'Technik', 'Information', 'tree']
]
const nodes = [
  [
    'Agent',
    'Claude Code erstellt die Frage und wartet auf eine Entscheidung. Ein erneuter Abruf nutzt dieselbe Ereignis-ID.'
  ],
  [
    'Controller',
    'Prüft die Session und speichert die Antwort vor der Zustellung. Ein Verbindungsabbruch lässt die Frage bestehen.'
  ],
  [
    'Interaktionsseite',
    'Die Seite zeigt Optionen und speichert lokale Eingaben. Nur der App-Rahmen bestätigt die Übermittlung.'
  ]
]
const questions = [
  [
    'Wer erhält die erste Version?',
    ['Pilotteam', 'Alle Nutzer'],
    ['Mit fünf Personen testen und Feedback sammeln.', 'Direkt für das ganze Team veröffentlichen.']
  ],
  [
    'Wie melden wir Probleme?',
    ['Über die Agent Inbox', 'Im wöchentlichen Review'],
    ['Rückmeldungen direkt der Session zuordnen.', 'Gesammelte Hinweise gemeinsam besprechen.']
  ]
]
function header(heading, description, tag = '') {
  return '<header>' + tag + '<h1 tabindex="-1">' + heading + '</h1><p>' + description + '</p></header>'
}
function options(key, labels, details = [], recommend = false) {
  return (
    '<div class="choices">' +
    labels
      .map(
        (label, i) =>
          '<label class="option"><input type="radio" name="' +
          key +
          '" data-key="' +
          key +
          '" value="' +
          i +
          '" ' +
          (s[key] === i ? 'checked' : '') +
          '><span><strong>' +
          label +
          '</strong>' +
          (recommend && !i ? ' <span class="rec">Empfohlen</span>' : '') +
          '<small>' +
          (details[i] || '') +
          '</small></span></label>'
      )
      .join('') +
    '</div>'
  )
}
function grill() {
  const q =
    s.round === 1
      ? questions
      : [
          [
            s.q0 === 0 ? 'Wie lange soll der Pilot laufen?' : 'Wann soll die Veröffentlichung starten?',
            s.q0 === 0 ? ['Eine Woche', 'Zwei Wochen'] : ['Montag', 'Freitag'],
            ['Früh auswerten und bei Bedarf anpassen.', 'Mehr Zeit für die Vorbereitung.']
          ]
        ]
  const tag = '<div class="eyebrow">Grilling · Runde ' + s.round + ' von 2</div>'
  return (
    header(
      s.round === 1 ? 'Wie starten wir den Rollout?' : 'Wann geht es weiter?',
      s.round === 1
        ? 'Deine Antworten bestimmen, welche Frage der Agent als Nächstes stellt.'
        : 'Aus deiner Wahl „' + questions[0][1][s.q0] + '“ ergibt sich noch eine Frage.',
      tag
    ) +
    '<div class="row"><strong class="grow">' +
    q.filter((_, i) => s['q' + (s.round === 1 ? i : 2)] != null).length +
    ' von ' +
    q.length +
    ' beantwortet</strong>' +
    btn('recommend', 'Alle Empfehlungen übernehmen') +
    '</div>' +
    q
      .map(([title, labels, desc], i) => {
        const n = s.round === 1 ? i : 2
        return (
          '<section class="question" role="group" aria-labelledby="qTitle' +
          n +
          '"><h2 id="qTitle' +
          n +
          '">' +
          (n + 1) +
          '. ' +
          title +
          '</h2>' +
          options('q' + n, labels, desc, true) +
          '<details ' +
          (s['note' + n] ? 'open' : '') +
          '><summary>Kommentar hinzufügen</summary>' +
          area('note' + n, 'Kommentar zu Frage ' + (n + 1)) +
          '</details></section>'
        )
      })
      .join('') +
    (s.round === 2 ? '<div>' + btn('back', 'Zurück zur ersten Runde') + '</div>' : '')
  )
}
function mock(i) {
  return (
    '<div class="mock ' +
    (i ? 'vertical' : '') +
    (s.version > 1 && !s.restored ? ' compact' : '') +
    '"><div class="menu"><b>Atlas</b><span>Projekte</span><span>Team</span></div><section><strong>Projekte</strong><div>Website</div><div>App</div><div>Dokumentation</div></section></div>'
  )
}
function compare() {
  return (
    header(
      'Welche Navigation passt besser?',
      'Vergleiche die Projektansicht. Über „Feedback“ kannst du eine Variante gezielt überarbeiten lassen.'
    ) +
    '<div class="row">' +
    btn('layout', s.vertical ? 'Nebeneinander' : 'Untereinander', 'layout') +
    btn('diff', 'Unterschiede', s.diff ? 'active' : '') +
    btn('refine', 'Kompakter gestalten') +
    '</div>' +
    '<div class="' +
    (s.vertical ? 'stack' : 'variants') +
    '">' +
    ['Seitenleiste', 'Kopfleiste']
      .map(
        (title, i) =>
          '<div class="stack"><label class="option stack" style="display:grid"><span class="row"><input type="radio" name="variant" value="' +
          i +
          '" data-key="variant" ' +
          (s.variant === i ? 'checked' : '') +
          '><strong>' +
          title +
          '</strong></span>' +
          mock(i) +
          (s.diff
            ? '<small>' +
              (i
                ? 'Mehr Breite für Inhalte, weniger Platz für Menüpunkte.'
                : 'Mehr Platz für Menüpunkte, weniger Breite für Inhalte.') +
              '</small>'
            : '') +
          '</label>' +
          btn('feedback:' + title, (s.marker === title ? '● Markiert · ' : '') + title + ' kommentieren', 'quiet') +
          '</div>'
      )
      .join('') +
    '</div>' +
    (s.version > 1 && s.restored
      ? '<p>Ursprüngliche Abstände wiederhergestellt.</p>'
      : s.version > 1
        ? '<p>Version ' +
          s.version +
          ' · Der simulierte Agent hat die Abstände reduziert. Deine Auswahl blieb erhalten.</p>'
        : '')
  )
}
function wizard() {
  return (
    header(
      'Wann darf Minimap dich informieren?',
      'Konfiguriere die Meldungen für deine Arbeitsumgebung. Die Vorschau bleibt lokal.'
    ) +
    '<section class="box"><h2>1. Anlass</h2>' +
    options('mode', ['Nur Entscheidungen', 'Auch Abschlüsse']) +
    '</section>' +
    '<section class="box"><h2>2. Mindestabstand</h2><label>Zwischen zwei Hinweisen mindestens <output>' +
    s.delay +
    '</output> Minuten warten<input type="range" min="0" max="60" step="5" data-key="delay" value="' +
    s.delay +
    '"></label><p>' +
    (s.mode === 0
      ? 'Nur offene Entscheidungen lösen einen Hinweis aus.'
      : 'Du erhältst auch Hinweise, wenn eine Aufgabe endet.') +
    '</p></section>'
  )
}
function architecture() {
  return (
    header(
      'Wie erreicht die Antwort den Agenten?',
      'Wähle einen Baustein aus. Diese Informationsseite benötigt keine Antwort.'
    ) +
    '<div class="graph">' +
    nodes
      .map(
        ([title], i) =>
          (i ? '<span>↕ &nbsp; ' + ['', 'MCP über stdio', 'Geprüfte Nachrichten'][i] + '</span>' : '') +
          btn('node:' + i, title, i === s.node ? 'active' : '')
      )
      .join('') +
    '</div>' +
    '<div class="box"><h2>' +
    nodes[s.node][0] +
    '</h2><p>' +
    nodes[s.node][1] +
    '</p></div><div>' +
    btn('permission', 'Aktuelle Daten von GitHub anfragen') +
    '</div>'
  )
}
function payload() {
  if (s.id === 0) {
    const data = { zielgruppe: questions[0][1][s.q0], feedback: questions[1][1][s.q1] }
    if (s.round === 2)
      data[s.q0 === 0 ? 'pilotdauer' : 'starttag'] = (
        s.q0 === 0 ? ['Eine Woche', 'Zwei Wochen'] : ['Montag', 'Freitag']
      )[s.q2]
    for (let i = 0; i <= (s.round === 1 ? 1 : 2); i++) if (s['note' + i]) data['kommentar' + (i + 1)] = s['note' + i]
    return data
  }
  if (s.id === 1) return { navigation: ['Seitenleiste', 'Kopfleiste'][s.variant] }
  return { anlass: s.mode ? 'Auch Abschlüsse' : 'Nur Entscheidungen', minuten: s.delay }
}
function receipt() {
  const history = s.answers[s.id]
  return (
    header(history.at(-1).kind, 'Die Simulation speichert den Verlauf bis zum Neuladen.') +
    history
      .map(
        (e, i) =>
          '<section class="box"><strong>' +
          (i + 1) +
          '. ' +
          e.kind +
          ' · Version ' +
          e.version +
          '</strong>' +
          summary(e.data) +
          '</section>'
      )
      .join('') +
    (s.applied && s.id === 0 ? '<p class="muted">Im Beispielprojekt übernommen</p>' : '')
  )
}
function library() {
  return (
    header(
      'Vorlagen',
      'Wähle einen Ausgangspunkt für eine neue Simulation. Deine bisherigen Seiten bleiben erhalten.'
    ) +
    '<div class="grid">' +
    items
      .map(
        (item, i) =>
          '<section class="box"><div class="preview">' +
          icon(item[3]) +
          '</div><h2>' +
          item[2] +
          '</h2><p>' +
          item[0] +
          '</p>' +
          btn('template:' + i, 'Vorlage ausprobieren') +
          '</section>'
      )
      .join('') +
    '</div>'
  )
}
function settings() {
  return (
    header('Interaktionen', 'Einstellungen für diese Simulation · Minimap') +
    '<section class="box"><h2>Verhalten</h2>' +
    check('auto', 'Neue Fragen in der aktiven Session öffnen') +
    check('test', 'Entwürfe vor Veröffentlichung prüfen') +
    check('live', 'Live-Übertragung zur Freigabe anbieten') +
    '</section>' +
    '<section class="box"><h2>Berechtigungen</h2><p>Netzwerkzugriff wird für jede neue Quelle angefragt. Es werden keine echten Verbindungen hergestellt.</p><div class="row"><strong class="grow">api.github.com · ' +
    (s.grant ? 'Erlaubt' : 'Nachfragen') +
    '</strong>' +
    btn(s.grant ? 'revoke' : 'permission', s.grant ? 'Widerrufen' : 'Anfrage simulieren') +
    '</div></section>'
  )
}

function summary(value) {
  const words = {
    zielgruppe: 'Zielgruppe',
    feedback: 'Rückmeldungen',
    pilotdauer: 'Pilotdauer',
    starttag: 'Starttag',
    navigation: 'Navigation',
    anlass: 'Anlass',
    minuten: 'Mindestabstand',
    text: 'Nachricht'
  }
  if (!Object.keys(value).length) return '<p>Keine Antwort gesendet.</p>'
  return (
    '<dl>' +
    Object.entries(value)
      .map(
        ([k, v]) =>
          '<dt>' +
          esc(words[k] || 'Kommentar ' + (Number(k.at(-1)) + 1)) +
          '</dt><dd>' +
          esc(v) +
          (k === 'minuten' ? ' Minuten' : '') +
          '</dd>'
      )
      .join('') +
    '</dl><details><summary>Technische Daten</summary>' +
    data(value) +
    '</details>'
  )
}
function nativeSession() {
  const item = items[s.id]
  const waiting = !done(s.id) && s.id !== 3
  const subtitle = waiting || (s.quick && !s.quickSent) ? 'braucht dich' : 'frei'
  const quick = s.quickSent
    ? '<p>' +
      (s.quickSent === 'Abgelehnt'
        ? 'Du hast die Frage abgelehnt.'
        : 'Du hast „' + esc(s.quickSent) + '“ geantwortet.') +
      '</p>'
    : '<section class="decision stack"><strong>Frage von Claude</strong><p>Für wen soll ich die Zusammenfassung schreiben?</p>' +
      '<label>Antwort <select data-key="quickChoice"><option value="">Bitte wählen</option>' +
      ['Entwicklung', 'Produktteam']
        .map((x) => '<option ' + (s.quickChoice === x ? 'selected' : '') + '>' + x + '</option>')
        .join('') +
      '</select></label>' +
      '<div class="row">' +
      btn('quickEnd', 'Ablehnen', 'quiet') +
      btn('quickSend', 'Antwort senden', 'primary push', s.quickChoice ? '' : 'disabled') +
      '</div></section>'
  const linked =
    '<section class="stack ' +
    (waiting ? 'decision' : 'box') +
    '"><small>Interaktion · ' +
    status(s.id) +
    '</small><h2>' +
    item[0] +
    '</h2><p>' +
    (waiting
      ? 'Öffne die Seite und sende mir deine Auswahl.'
      : s.id === 3
        ? 'Diese Übersicht kannst du direkt erkunden.'
        : status(s.id) === 'Abgelehnt'
          ? 'Du hast die Frage abgelehnt.'
          : 'Die Entscheidung ist im Verlauf gespeichert.') +
    '</p>' +
    '<div class="row">' +
    (waiting ? btn('laterNative', 'Später', 'quiet') : '') +
    btn('open', waiting ? 'Interaktion öffnen' : 'Im Verlauf ansehen', 'primary push') +
    '</div></section>'
  return (
    '<header><div class="row"><h1 tabindex="-1">' +
    item[1] +
    '</h1><span class="' +
    (subtitle === 'frei' ? 'free' : 'wait') +
    '">' +
    subtitle +
    '</span></div><p>Agenten-Session · Claude · Minimap</p></header>' +
    '<div class="prompt">' +
    (s.quick ? 'Bereite eine Zusammenfassung vor.' : 'Zeige mir „' + item[0] + '“ interaktiv.') +
    '</div>' +
    (s.quick
      ? quick
      : s.deferred && waiting
        ? '<div class="row">Frage zurückgestellt ' + btn('open', 'Interaktion öffnen', 'push') + '</div>'
        : linked) +
    '<div class="row">' +
    btn('quickToggle', s.quick ? 'Zur verknüpften Interaktion' : 'Einfache Frage ausprobieren') +
    '</div>' +
    '<small>Simulation · ' +
    (s.quick
      ? 'Die Antwort geht direkt an die fragende Session.'
      : 'Die Seite öffnet sich in derselben Session. Datei- und Befehlsfreigaben bleiben separat.') +
    '</small>'
  )
}
