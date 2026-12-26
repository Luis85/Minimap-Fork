// Das Steuern im Leitstand: Antworten auf Fragen, Tempo, eine Nachricht und das PDF. Im Artefakt speichert die Seite in
// ihrer Datenbank (`capabilities: db`, nur der Besitzer), wo der Delivery Manager es liest und mit `gelesen` quittiert. Ohne
// Datenbank, etwa als Datei im Browser, gibt die Seite denselben Satz zum Kopieren aus.

/**
 * Läuft in der Seite; ohne Module und ohne fremde Quellen, darum steht alles in dieser einen Funktion.
 * @param {Record<string, any>} texts
 */
export function control(texts) {
  const { document, localStorage, claude, fetch } = /** @type {any} */ (globalThis)
  const use = (name) => (claude?.use ? claude.use(name).catch(() => null) : Promise.resolve(null))
  const store = use('db')
  const soon = (promise) => Promise.race([promise, new Promise((done) => setTimeout(done, 10_000, null))])
  const say = (box, text) => (box.querySelector('.said').textContent = text)
  // In UTC wie jede andere Zeit auf der Seite, sonst stünden zwei Uhren nebeneinander.
  const when = (at) =>
    new Date(at).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short', timeZone: 'UTC' }) + ' UTC'

  function arrived({ gelesen, ergebnis }) {
    if (!gelesen) return texts.later
    return ergebnis ? texts.arrivedWith.replace('{}', () => ergebnis) : texts.arrived
  }
  const describe = (saved) =>
    texts.saved.replace(/\{(at|text)\}/g, (_, key) => (key === 'at' ? when(saved.at) : saved.text)) + arrived(saved)

  async function save(box, path, entry) {
    say(box, texts.saving)
    const db = await soon(store)
    const saved = { ...entry, at: new Date().toISOString() }
    try {
      if (!db) throw new Error('ohne Datenbank')
      await db.doc(path).set(saved)
      say(box, describe(saved))
      return true
    } catch {
      const sentence = [entry.question, entry.text].filter(Boolean).join(' ')
      say(
        box,
        texts.notSaved.replace('{}', () => sentence)
      )
      return false
    }
  }

  /** Was schon gespeichert ist; eine Antwort auf eine frühere Fassung der Frage zählt nicht. */
  async function show(box, path, matches, found) {
    const db = await soon(store)
    if (!db) return
    db.doc(path).onSnapshot(
      (snap) => {
        const saved = snap.exists ? snap.data() : undefined
        if (!saved || !matches(saved)) return
        say(box, describe(saved))
        found?.(saved)
      },
      () => {}
    )
  }

  /** Ein angefangener Text überlebt das Neuladen, wenn der Leitstand neu erscheint. */
  function keepDraft(field) {
    try {
      field.value = localStorage.getItem(field.id) ?? ''
      field.addEventListener('input', () => localStorage.setItem(field.id, field.value))
    } catch {
      // Ohne Speicher im Browser geht nur der Entwurf verloren.
    }
  }
  const forget = (field) => {
    field.value = ''
    try {
      localStorage.removeItem(field.id)
    } catch {
      // Wie oben.
    }
  }

  /** Der Text im Feld; ist keiner da, sagt die Seite, was fehlt. */
  function written(box, field) {
    const text = field.value.trim()
    if (!text) {
      say(box, texts.empty)
      field.focus()
    }
    return text
  }

  function steerQuestion(box) {
    const { question: id, text: question, recommendation } = box.dataset
    const part = (choice) => box.querySelector(`[data-choice=${choice}]`)
    const [field, send, accept, other] = [
      box.querySelector('textarea'),
      ...['senden', 'empfehlung', 'anders'].map(part)
    ]
    const open = () => (field.hidden = send.hidden = false)
    /** Beantwortet: Auch das gelbe Feld oben sagt es, und die Knöpfe bieten nur noch an, die Antwort zu ändern. */
    const settled = ({ choice }) => {
      const note = [...document.querySelectorAll('[data-note]')].find((one) => one.dataset.note === id)
      note?.replaceChildren(note.querySelector('a'), document.createElement('br'), texts.answered)
      other.textContent = texts.change
      accept?.classList.remove('main')
      if (accept) accept.hidden = choice === 'empfehlung'
    }
    keepDraft(field)
    if (field.value) open()
    show(box, `answers/${id}`, (saved) => saved.question === question, settled)
    const answer = async (entry) => {
      const isSaved = await save(box, `answers/${id}`, { question, ...entry })
      if (isSaved) settled(entry)
      return isSaved
    }
    const actions = {
      anders: () => {
        open()
        field.focus()
      },
      empfehlung: () => answer({ choice: 'empfehlung', recommendation, text: texts.accepted }),
      senden: async () => {
        const text = written(box, field)
        if (text && (await answer({ choice: 'eigene', text }))) forget(field)
      }
    }
    box.addEventListener('click', ({ target }) => actions[target.closest('button')?.dataset.choice]?.())
  }

  function steerPace(steer, wish) {
    const press = (value) => {
      for (const one of steer.querySelectorAll('[aria-pressed]'))
        one.setAttribute('aria-pressed', String(one.dataset.steer === value))
    }
    keepDraft(wish)
    show(
      steer,
      'steuerung/tempo',
      () => true,
      (saved) => press(saved.value)
    )
    const send = async () => {
      const text = written(steer, wish)
      if (text && (await save(steer, `nachrichten/${Date.now()}`, { text }))) forget(wish)
    }
    steer.addEventListener('click', async ({ target }) => {
      const button = target.closest('button')
      const value = button?.dataset.steer
      if (value === 'wunsch') return send()
      if (value && (await save(steer, 'steuerung/tempo', { value, text: button.textContent }))) press(value)
    })
  }

  /** Als Datei ist der Knopf ein einfacher Link; im Artefakt gibt nur `downloads` eine Datei heraus. */
  async function offerPdf(link) {
    if (!claude?.use) return
    link.hidden = true
    const downloads = await use('downloads')
    if (!downloads) return
    link.hidden = false
    link.addEventListener('click', async (event) => {
      event.preventDefault()
      try {
        const answer = await fetch(link.getAttribute('href'))
        if (answer.ok) await downloads.save({ filename: link.download, data: await answer.blob() })
      } catch {
        // Der Nutzer hat abgelehnt oder die Datei fehlt gerade: Die Seite bleibt, wie sie ist.
      }
    })
  }

  /** Nur was wirklich seitlich rollt, ist ein Halt für die Tabulatortaste. */
  function reachTables() {
    for (const box of document.querySelectorAll('.wide'))
      if (box.scrollWidth > box.clientWidth) box.tabIndex = 0
      else box.removeAttribute('tabindex')
  }
  reachTables()
  document.defaultView?.addEventListener('resize', reachTables)

  for (const box of document.querySelectorAll('[data-question]')) steerQuestion(box)
  steerPace(document.getElementById('steuern'), document.getElementById('text-wunsch'))
  const pdf = document.querySelector('.pdf')
  if (pdf) offerPdf(pdf)
}

/** Das Skript samt `<script>`; die Texte kommen aus der Tabelle der Beschriftungen. */
export const script = (texts) =>
  `<script>{(${control.toString()})(${JSON.stringify(texts).replace(/</g, String.raw`\u003c`)})}</script>`
