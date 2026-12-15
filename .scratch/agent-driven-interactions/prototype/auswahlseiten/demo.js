const $ = (q) => document.querySelector(q)
const esc = (x) =>
  String(x).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const paths = {
  layers: 'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  comment: 'M4 3h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-6 4v-4a2 2 0 0 1-1-2V5a2 2 0 0 1 2-2zM8 10h8m-4-4v8',
  list: 'M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1',
  split: 'M3 4h18v16H3zM12 4v16',
  tree: 'M8 3h8v5H8zM12 8v5M5 17v-4h14v4M2 17h6v4H2zM16 17h6v4h-6z',
  settings: 'M3 6h6m4 0h8M3 17h11m4 0h3M9 3h4v6H9zM14 14h4v6h-4z',
  session: 'M3 4h18v16H3zM6 9l3 3-3 3m6 0h5',
  chat: 'M3 4h18v13H9l-6 4zM7 9h10M7 13h5',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  focus: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  pin: 'M7 3h10l-2 4v5l4 4H5l4-4V7zM12 16v6'
}
const icon = (k) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  paths[k] +
  '"/></svg>'
const hints = {
  versions: 'Versionsverlauf öffnen',
  list: 'Liste umschalten',
  chat: 'Session ein- oder ausblenden',
  focus: 'Fokusmodus umschalten · Esc zum Verlassen',
  more: 'Weitere Aktionen',
  send: 'An die Session senden · Strg+Enter',
  later: 'Zurückstellen · Esc',
  reset: 'Simulation zurücksetzen',
  preview: 'Antwort vor dem Senden prüfen',
  feedback: 'Feedback zum aktuellen Stand'
}
const btn = (a, t, c = '', extra = '') =>
  '<button data-act="' +
  a +
  '" class="' +
  c +
  '" ' +
  (hints[a] ? 'title="' + hints[a] + '" ' : '') +
  extra +
  '>' +
  t +
  '</button>'
const area = (key, label) =>
  '<textarea data-key="' +
  key +
  '" aria-label="' +
  label +
  '" placeholder="' +
  label +
  '">' +
  esc(s[key] || '') +
  '</textarea>'
const check = (k, t) =>
  '<label class="row"><input type="checkbox" data-key="' + k + '" ' + (s[k] ? 'checked' : '') + '>' + t + '</label>'
const initial = () => ({
  page: 'home',
  branches: {},
  deferred: {},
  sessionList: innerWidth > 720,
  id: 0,
  round: 1,
  version: 1,
  versions: [false],
  answers: [[], [], [], []],
  chat: [[], [], [], [], []],
  pinned: [],
  node: 1,
  delay: 15,
  mode: 0,
  auto: true,
  test: true,
  search: '',
  filter: 'all',
  list: innerWidth > 720
})
let s = initial(),
  saved = null,
  timer
const modal = $('dialog')
const done = (i) => s.answers[i].length > 0
const pending = () => [0, 1, 2].filter((i) => !done(i))
const status = (i) => (i === 3 ? 'Information' : done(i) ? s.answers[i].at(-1).kind : 'Offen')
function revise(compact = true) {
  s.versions.push(compact)
  s.version = s.versions.length
  s.restored = !compact
}
const version = () => (s.id === 1 ? s.version : 1)
const data = (x) => '<pre>' + esc(JSON.stringify(x, null, 2)) + '</pre>'
function notice(text) {
  $('#notice').textContent = text
  clearTimeout(timer)
  timer = setTimeout(() => ($('#notice').textContent = ''), 2900)
}
function pop(title, body, buttons = '') {
  modal.innerHTML =
    '<div class="dialogBody"><h2 id="modalTitle">' +
    title +
    '</h2><div class="stack">' +
    body +
    '</div><div class="dialogActions row">' +
    btn('close', buttons ? 'Abbrechen' : 'Schließen', 'quiet') +
    buttons +
    '</div></div>'
  if (!modal.open) modal.showModal()
}
function entries() {
  let out = ''
  for (const [section, test] of [
    ['Angeheftet', (i) => s.pinned.includes(i)],
    ['Offen', (i) => i !== 3 && !done(i)],
    ['Informationen', (i) => i === 3],
    ['Abgeschlossen', done]
  ]) {
    const rows = items
      .map(([t, origin, type, k], i) => {
        if (
          !test(i) ||
          (section !== 'Angeheftet' && s.pinned.includes(i)) ||
          !(t + ' ' + origin + ' ' + type).toLowerCase().includes(s.search.toLowerCase()) ||
          (s.filter === 'open' && !pending().includes(i)) ||
          (s.filter === 'done' && !done(i))
        )
          return ''
        return btn(
          'item:' + i,
          '<span class="row">' +
            icon(k) +
            t +
            '</span><small>' +
            origin +
            ' · <span class="' +
            (pending().includes(i) ? 'wait' : '') +
            '">' +
            status(i) +
            '</span></small>',
          'entry ' + (s.id === i ? 'active' : 'quiet')
        )
      })
      .join('')
    if (rows) out += '<h3>' + section + '</h3>' + rows
  }
  return out || '<p>Keine Treffer</p>' + btn('clear', 'Filter löschen')
}
function sidebar() {
  return (
    '<aside class="interactionList"><div class="stack"><h2>Entscheidungen</h2>' +
    '<input type="search" data-key="search" aria-label="Suche" placeholder="Titel oder Session suchen" value="' +
    esc(s.search) +
    '"><select aria-label="Status" data-key="filter">' +
    [
      ['all', 'Alle Status'],
      ['open', 'Offen'],
      ['done', 'Abgeschlossen']
    ]
      .map(([k, v]) => '<option value="' + k + '" ' + (s.filter === k ? 'selected' : '') + '>' + v + '</option>')
      .join('') +
    '</select></div><div id="entries">' +
    entries() +
    '</div>' +
    btn('templates', icon('grid') + 'Komponenten', 'quiet templateButton') +
    '</aside>'
  )
}
function chat() {
  const { title, terminal: isTerminal } = examples[s.id]
  return (
    '<aside class="sidechat"><div class="stack"><div class="row"><h2 class="grow">' +
    title +
    '</h2>' +
    btn('chat', 'Schließen', 'quiet') +
    '</div>' +
    (isTerminal
      ? terminal()
      : '<small>Agenten-Session · Claude</small><p>' + examples[s.id].reply + '</p>' + transcript(s.id)) +
    area('msg' + s.id, isTerminal ? 'Hinweis an den Agenten' : 'Nachricht an Claude') +
    btn('message', isTerminal ? 'Hinweis senden' : 'Nachricht senden') +
    '</div></aside>'
  )
}
function canApply() {
  return s.id === 0 && !s.applied && s.answers[0].some((e) => Object.keys(e.data).length)
}
function footer() {
  if (s.id === 3)
    return btn('pin', s.pinned.includes(3) ? 'Lösen' : 'Anheften') + btn('permission', 'Datenquelle prüfen', 'push')
  if (done(s.id))
    return btn('correct', 'Antwort korrigieren') + (canApply() ? btn('apply', 'Übernahme prüfen', 'push primary') : '')
  const label =
    s.id === 0
      ? s.round === 1
        ? 'Senden und weiter'
        : 'Antworten senden'
      : s.id === 1
        ? 'Variante senden'
        : 'Konfiguration senden'
  return (
    '<span class="destination">An <strong>' +
    items[s.id][1] +
    '</strong></span>' +
    btn('later', 'Später', 'quiet') +
    btn('alternatives', 'Andere Antwort', 'quiet') +
    '<span class="push"></span>' +
    btn('preview', 'Vorschau') +
    btn('send', label + ' <kbd>Strg+Enter</kbd>', 'primary')
  )
}
function switchBranch(next) {
  if (s.q0 === next) return
  if (s.q0 != null) s.branches[s.q0] = { q2: s.q2, note2: s.note2 }
  const prior = s.branches[next]
  s.q2 = prior?.q2
  s.note2 = prior?.note2 || ''
}
function missingChoice() {
  const group = s.id === 1 ? 'variant' : s.round === 2 ? 'q2' : s.q0 == null ? 'q0' : 'q1'
  const first = $('[data-key="' + group + '"]')
  const section = first.closest('.question') || $('article')
  const error = document.createElement('p')
  error.className = 'error'
  error.id = 'choiceError'
  error.setAttribute('role', 'alert')
  error.textContent = 'Wähle eine Antwort aus oder nutze „Andere Antwort“.'
  section.querySelector('h2,h1').after(error)
  first.setAttribute('aria-describedby', error.id)
  first.focus({ preventScroll: true })
  section.scrollIntoView({ block: 'start' })
}
function render(keep = false) {
  const pos = $('.scroll')?.scrollTop || 0
  const focused = document.activeElement?.dataset.act
  const home = s.page === 'home',
    session = s.page === 'session',
    active = home || (session && !s.term)
  const [name, origin] = items[s.id]
  const total = pending().length
  const top = saved
    ? '<div class="bar">Komponentenvorschau ' + btn('return', 'Zu den Komponenten', 'push') + '</div>'
    : s.focus
      ? ''
      : '<div class="bar"><span class="mark">' +
        icon('split') +
        '</span><strong>Minimap</strong><span class="muted"> / &nbsp; ' +
        (session ? 'Sessions' : s.page === 'settings' ? 'Einstellungen' : 'Entscheidungen') +
        '</span><span class="push tiny ' +
        (total ? 'wait' : '') +
        '">' +
        total +
        ' offen</span><span class="tiny">Simulation</span>' +
        btn('reset', 'Neu starten', 'quiet') +
        '</div>'
  const ribbon = s.focus
    ? ''
    : '<nav aria-label="Bereiche" class="' +
      (s.expanded ? 'expanded' : '') +
      '">' +
      [
        ['session', 'Sessions', 'session'],
        ['home', 'Entscheidungen', 'chat'],
        ['settings', 'Einstellungen', 'settings'],
        ['expand', s.expanded ? 'Einklappen' : 'Ausklappen', 'split']
      ]
        .map(([id, t, k]) => {
          const count = id === 'home' && total
          return btn(
            id,
            icon(k) + '<span>' + t + '</span>' + (count ? '<b>' + total + '</b>' : ''),
            s.page === id || (s.page === 'templates' && id === 'home') ? 'active' : 'quiet',
            'title="' +
              t +
              '" aria-label="' +
              t +
              (count ? ', ' + total + ' offen' : '') +
              '"' +
              (s.page === id || (s.page === 'templates' && id === 'home') ? ' aria-current="page"' : '')
          )
        })
        .join('') +
      '</nav>'
  const tools = active
    ? '<div class="tools">' +
      (home && !s.focus ? btn('list', icon('list'), 'quiet', 'aria-label="Liste umschalten"') : '') +
      '<div class="grow"><strong>' +
      name +
      '</strong>' +
      (session && !s.focus
        ? ''
        : '<div class="origin">' +
          btn(
            'source',
            icon(examples[s.id].terminal ? 'session' : 'layers') + origin,
            'quiet',
            'title="' + (examples[s.id].terminal ? 'Terminal-Session' : 'Agenten-Session') + ' öffnen"'
          ) +
          '<small class="' +
          (pending().includes(s.id) ? 'wait' : '') +
          '">' +
          (pending().includes(s.id) ? 'braucht dich' : status(s.id)) +
          '</small></div>') +
      '</div>' +
      btn('versions', 'Version ' + version(), 'quiet') +
      btn('feedback', 'Feedback', 'quiet') +
      btn('chat', icon('chat'), 'quiet', 'aria-label="Session einblenden"') +
      btn('focus', s.focus ? 'Zurück' : icon('focus'), 'quiet', 'aria-label="Fokusmodus"') +
      btn('more', '•••', 'quiet', 'aria-label="Weitere Aktionen"') +
      '</div>'
    : ''
  const tabs = session && !s.focus ? sessionHeader() : ''
  const native = !examples[currentSession()].terminal
  const body = active
    ? done(s.id)
      ? receipt()
      : [grill, compare, wizard, architecture][s.id]()
    : session
      ? native
        ? nativeSession()
        : terminal()
      : s.page === 'templates'
        ? '<div>' + btn('fromTemplates', '← Entscheidungen', 'quiet') + '</div>' + library()
        : settings()
  $('#app').innerHTML =
    top +
    '<div class="shell">' +
    ribbon +
    (home && s.list && !s.focus && !s.showChat ? sidebar() : '') +
    (session && s.sessionList && !s.focus && !s.showChat ? sessionList() : '') +
    '<main>' +
    tabs +
    tools +
    '<div class="scroll"><article class="' +
    (session && !active ? (native ? 'conversation' : 'terminalPage') : '') +
    '">' +
    body +
    '</article></div>' +
    (active
      ? '<div class="actions">' + footer() + '</div>'
      : session
        ? native
          ? composer(currentSession())
          : terminalAction()
        : '') +
    '</main>' +
    (s.showChat && active ? chat() : '') +
    '</div>'
  if (keep) {
    $('.scroll').scrollTop = pos
    if (focused) document.querySelector('[data-act="' + focused + '"]')?.focus({ preventScroll: true })
  }
  if (keep && started && document.activeElement === document.body && !s.showChat)
    $('main h1')?.focus({ preventScroll: true })
  if (!keep && document.activeElement === document.body && started) {
    if ($('article')?.getClientRects().length) $('main h1')?.focus({ preventScroll: true })
    else $('aside input, aside button')?.focus()
  }
  if (s.showChat && (!keep || focused === 'chat' || !focused)) $('.sidechat textarea')?.focus()
  if (session && !active && s.chat[currentSession()].length) $('.scroll').scrollTop = $('.scroll').scrollHeight
  if (s.showChat && innerWidth <= 860) $('main').inert = true
}
function complete(kind, value) {
  s.answers[s.id].push({ kind, data: value, version: version() })
  if (s.id === 0) s.applied = false
  s.showChat = false
  render()
  notice('Simuliert · ' + kind)
}
function choose(id) {
  s.id = id
  s.page = 'home'
  s.list = innerWidth > 720
  s.showChat = false
  s.focus = false
  s.term = false
  s.quick = false
  s.deferred[id] = false
}
function act(action) {
  const [a, n] = action.split(':'),
    i = Number(n),
    id = s.id
  if (modal.open && ((a === 'custom' && !s.free.trim()) || (a === 'annotate' && !s.feedback.trim()))) {
    const field = $('dialog textarea')
    field.setCustomValidity('Bitte eine Nachricht eingeben.')
    field.reportValidity()
    return
  }
  if (modal.open) modal.close()
  $('#notice').textContent = ''
  switch (a) {
    case 'close':
      return
    case 'reset':
      return pop(
        'Simulation zurücksetzen?',
        'Alle Antworten und Entwürfe dieses Beispiels werden verworfen.',
        btn('resetNow', 'Zurücksetzen', 'primary')
      )
    case 'resetNow':
      s = initial()
      saved = null
      break
    case 'source':
      s.page = 'session'
      s.term = true
      s.sessionList = innerWidth > 720
      s.focus = false
      s.quick = false
      s.showChat = false
      break
    case 'home':
    case 'session':
    case 'templates':
    case 'settings':
      s.quick = false
      s.page = a
      s.term = a === 'session'
      s.sessionList = innerWidth > 720
      s.list = true
      s.focus = false
      s.showChat = false
      break
    case 'expand':
      s.expanded = !s.expanded
      break
    case 'fromTemplates':
      s.page = 'home'
      s.list = innerWidth > 720
      break
    case 'showSessions':
      s.sessionList = !s.sessionList
      s.showChat = false
      break
    case 'selectSession':
      if (i !== 4) s.id = i
      s.quick = i === 4
      s.term = true
      s.sessionList = innerWidth > 720
      s.showChat = false
      break
    case 'conversation':
      s.term = true
      s.showChat = false
      break
    case 'note':
    case 'noteDone':
      if (a === 'noteDone') s['note' + i] = s['note' + i]?.trim() || ''
      s.editor = a === 'note' ? i : null
      render(true)
      if (s.editor === i) $('[data-key="note' + i + '"]').focus()
      else $('[data-act="note:' + i + '"]').focus()
      return
    case 'quickSend':
      if (!s.quickChoice || s.quickSent) return
      s.quickSent = s.quickChoice
      break
    case 'quickEnd':
      s.quickSent = 'Abgelehnt'
      break
    case 'laterNative':
      s.deferred[id] = true
      break
    case 'alternatives':
      return pop('Andere Antwort', btn('own', 'Eigene Antwort schreiben') + btn('decline', 'Frage ablehnen'))
    case 'open':
      s.showChat = false
      s.sessionList = innerWidth > 720
      s.term = false
      s.quick = false
      s.deferred[id] = false
      break
    case 'item':
      choose(i)
      break
    case 'clear':
      s.search = ''
      s.filter = 'all'
      break
    case 'list':
      s.list = !s.list
      s.showChat = false
      break
    case 'focus':
      s.focus = !s.focus
      s.showChat = false
      break
    case 'chat':
      s.showChat = !s.showChat
      if (innerWidth <= 720) s.sessionList = false
      if (!s.showChat && innerWidth <= 720) s.list = false
      break
    case 'compose':
    case 'message':
    case 'annotate': {
      const target = currentSession()
      const k = a === 'annotate' ? 'feedback' : 'msg' + target
      if (!s[k]?.trim()) return notice('Bitte einen Hinweis eingeben.')
      s.chat[target].push({
        text: (a === 'annotate' ? (s.anchor || 'Ganze Seite') + ' · ' : '') + s[k],
        reply:
          target === 1 && !done(1)
            ? 'Ich habe eine kompaktere Fassung erstellt.'
            : 'Ich habe deinen Hinweis für den nächsten Schritt vorgemerkt.'
      })
      s[k] = ''
      s.showChat = a !== 'compose'
      if (target === 1 && !done(id)) {
        revise()
        if (a === 'annotate') s.marker = s.anchor
      }
      break
    }
    case 'feedback':
      s.anchor = n || 'Ganze Seite'
      s.feedback = ''
      return pop(
        'Feedback zu Version ' + version(),
        '<label>Bereich<select data-key="anchor"><option>Ganze Seite</option>' +
          (id === 1
            ? '<option ' +
              (n === 'Seitenleiste' ? 'selected' : '') +
              '>Seitenleiste</option><option ' +
              (n === 'Kopfleiste' ? 'selected' : '') +
              '>Kopfleiste</option>'
            : '<option>Überschrift</option><option>Inhalt</option>') +
          '</select></label>' +
          area('feedback', 'Was soll sich ändern?'),
        btn('annotate', 'Feedback senden', 'primary')
      )
    case 'more':
      return pop(
        'Weitere Aktionen',
        btn('pin', s.pinned.includes(id) ? 'Anheften lösen' : 'Anheften') +
          btn('source', 'Zur Session') +
          btn('settings', 'Einstellungen') +
          btn('focus', 'Fokusmodus umschalten')
      )
    case 'pin':
      s.pinned = s.pinned.includes(id) ? s.pinned.filter((x) => x !== id) : [...s.pinned, id]
      break
    case 'recommend':
      if ((s.round === 1 && (s.q0 === 1 || s.q1 === 1)) || (s.round === 2 && s.q2 === 1))
        return pop(
          'Auswahl ersetzen?',
          'Deine abweichende Auswahl wird ersetzt. Kommentare bleiben erhalten.',
          btn('replace', 'Ersetzen', 'primary')
        )
    case 'replace':
      if (s.round === 1) {
        switchBranch(0)
        s.q0 = s.q1 = 0
      } else s.q2 = 0
      break
    case 'back':
      s.round = 1
      break
    case 'layout':
      s.vertical = !s.vertical
      break
    case 'diff':
      s.diff = !s.diff
      break
    case 'refine':
      revise()
      notice('Kompaktere Version veröffentlicht')
      break
    case 'node':
      s.node = i
      break
    case 'versions':
      return pop(
        'Versionshistorie',
        Array.from(
          { length: version() },
          (_, j) =>
            '<div class="row"><strong class="grow">Version ' +
            (version() - j) +
            (j ? '' : ' · aktuell') +
            '</strong>' +
            (id === 1 && j && !done(id) ? btn('restore:' + (version() - j), 'Als neuen Stand öffnen') : '') +
            '</div><p>' +
            (version() - j === 1
              ? 'Erster Entwurf'
              : s.versions[version() - j - 1]
                ? 'Kompakte Abstände'
                : 'Ursprüngliche Abstände') +
            '</p>'
        ).join('')
      )
    case 'restore':
      revise(s.versions[i - 1])
      notice('Als Version ' + s.version + ' übernommen')
      break
    case 'later':
      s.sessionList = innerWidth > 720
      s.focus = false
      s.page = 'session'
      s.term = true
      s.quick = false
      s.deferred[id] = true
      s.showChat = false
      break
    case 'decline':
      return pop(
        'Frage ablehnen?',
        'Die Session erhält eine Ablehnung ohne Auswahl.',
        btn('reject', 'Ablehnen', 'primary')
      )
    case 'reject':
      return complete('Abgelehnt', {})
    case 'own':
    case 'correct':
      s.free = ''
      return pop(
        a === 'own' ? 'Eigene Antwort' : 'Korrektur senden',
        area('free', 'Deine Nachricht') + '<p>Die ursprüngliche Entscheidung bleibt im Verlauf.</p>',
        btn('custom', 'Senden', 'primary')
      )
    case 'custom':
      if (!s.free.trim()) return
      return complete(done(id) ? 'Korrigiert' : 'Eigene Antwort', { text: s.free })
    case 'preview':
    case 'send':
      if (
        (id === 0 && (s.q0 == null || s.q1 == null || (s.round === 2 && s.q2 == null))) ||
        (id === 1 && s.variant == null)
      ) {
        $('#choiceError')?.remove()
        return missingChoice()
      }
      if (a === 'preview')
        return pop('Antwort an ' + items[id][1], summary(payload()), btn('send', 'Antwort senden', 'primary'))
      if (id === 0 && s.round === 1) {
        s.firstRound = payload()
        s.round = 2
        notice('Erste Runde simuliert übermittelt')
        break
      }
      return complete('Beantwortet', payload())
    case 'apply':
      if (!canApply()) return
      return pop(
        'Änderung an spec.md prüfen',
        '<p>Beispielprojekt · Keine Datei wird geschrieben.</p><pre>  # Release planen\n+ ## Entscheidungen\n' +
          esc(
            s.answers[0]
              .map((x) =>
                Object.entries(x.data)
                  .map(([k, v]) => '+ - ' + k + ' · ' + v)
                  .join('\n')
              )
              .join('\n')
          ) +
          '</pre>',
        btn('applied', 'Übernehmen', 'primary')
      )
    case 'applied':
      s.applied = true
      break
    case 'permission':
      if (s.grant) return notice('Simuliert · Zugriff erlaubt')
      return pop(
        'Zugriff auf api.github.com?',
        '<p>Die Architekturansicht möchte öffentliche Projektdaten abrufen. Keine Zugangsdaten. Dieser Test stellt keine Verbindung her.</p><pre>GET /repos/example/demo</pre>',
        btn('deny', 'Ablehnen') + btn('once', 'Einmal') + btn('grant', 'Für diese Interaktion')
      )
    case 'deny':
      return notice('Anfrage abgelehnt')
    case 'once':
      return notice('Einmalig simuliert · Freigabe verbraucht')
    case 'grant':
    case 'revoke':
      s.grant = a === 'grant'
      notice(s.grant ? 'Freigabe erteilt' : 'Freigabe widerrufen')
      break
    case 'template':
      saved = saved || s
      s = initial()
      choose(i)
      s.list = false
      s.focus = true
      break
    case 'return':
      s = saved
      saved = null
      break
  }
  render(
    [
      'expand',
      'chat',
      'message',
      'annotate',
      'layout',
      'diff',
      'refine',
      'node',
      'pin',
      'replace',
      'recommend'
    ].includes(a)
  )
  if (a === 'compose') $('.composer textarea')?.focus()
}
document.addEventListener('click', (e) => {
  const link = e.target.closest('a.interactionLink')
  if (link && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
    e.preventDefault()
    if (interactionTargets.get(link.hash) !== currentSession()) return
    s.page = 'session'
    act('open')
    return
  }
  const button = e.target.closest('button[data-act]')
  if (button) act(button.dataset.act)
})
document.addEventListener('input', (e) => {
  const el = e.target,
    k = el.dataset.key
  if (!k) return
  if (el.tagName === 'TEXTAREA') el.setCustomValidity('')
  if (k === 'q0') switchBranch(Number(el.value))
  s[k] = el.type === 'checkbox' ? el.checked : ['radio', 'range'].includes(el.type) ? Number(el.value) : el.value
  if (el.closest('.composer')) $('[data-act=compose]').disabled = !el.value.trim()
  if (k === 'search') $('#entries').innerHTML = entries()
  if (k === 'delay') $('output').value = s.delay
  if (k === 'filter' || k === 'quickChoice' || el.type === 'radio') {
    const selector = '[data-key="' + k + '"]' + (el.type === 'radio' ? ':checked' : '')
    render(true)
    $(selector)?.focus({ preventScroll: true })
  }
})
document.addEventListener('keydown', (e) => {
  if (e.repeat || e.isComposing || modal.open) return
  if (e.key === 'Escape' && s.showChat) {
    act('chat')
    return
  }
  if (e.target.closest('.noteEditor') && e.key === 'Escape') {
    act('noteDone:' + s.editor)
    return
  }
  if (e.target.closest('.composer') && e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    act('compose')
    return
  }
  if (e.target.matches('input:not([type=radio]),select,textarea')) return
  if (e.key === 'Escape') {
    if (s.showChat) act('chat')
    else if (s.focus) act(saved ? 'return' : 'focus')
    else if ($('[data-act=later]')) act('later')
  }
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    e.preventDefault()
    $('.actions [data-act=send]')?.click()
  }
})
let started = false
if (location.hash === '#session' || location.hash === '#frage') {
  s.page = 'session'
  s.term = true
  s.quick = location.hash === '#frage'
}
if (location.hash === '#terminal') {
  s.page = 'session'
  s.id = 1
  s.term = true
}
if (location.hash === '#vergleich') choose(1)
if (interactionTargets.has(location.hash)) {
  s.page = 'session'
  s.id = interactionTargets.get(location.hash)
  s.term = false
}
render()
started = true
