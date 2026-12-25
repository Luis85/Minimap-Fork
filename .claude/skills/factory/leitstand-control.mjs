// Das Steuern im Leitstand: Antworten auf Fragen, Tempo und eine Nachricht. Im Artefakt speichert die Seite sie in ihrer
// Datenbank (`capabilities: db`, nur der Besitzer), wo der Art-Director sie liest und mit `gelesen` quittiert. Ohne
// Datenbank, etwa als Datei im Browser, gibt die Seite denselben Satz zum Kopieren aus.

/* global document */
/** Läuft in der Seite; ohne Module und ohne fremde Quellen. */
function control() {
  const store = globalThis.claude?.use ? globalThis.claude.use('db').catch(() => null) : Promise.resolve(null)
  const soon = (promise) => Promise.race([promise, new Promise((done) => setTimeout(done, 10_000, null))])
  const say = (box, text) => (box.querySelector('.said').textContent = text)
  const when = (at) => new Date(at).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' })
  const LATER = 'Der Art-Director liest es beim nächsten Abgleich. Soll es sofort gelten, schreib im Chat „Leitstand lesen“.'

  const describe = (saved) =>
    `Gespeichert ${when(saved.at)}: ${saved.text}. ${saved.gelesen ? `Angekommen${saved.ergebnis ? `: ${saved.ergebnis}` : '.'}` : LATER}`

  async function save(box, path, entry) {
    say(box, 'Speichert …')
    const db = await soon(store)
    const saved = { ...entry, at: new Date().toISOString() }
    try {
      if (!db) throw new Error('ohne Datenbank')
      await db.doc(path).set(saved)
      say(box, describe(saved))
      return true
    } catch {
      say(box, `Hier nicht gespeichert. Schreib das im Chat: „${entry.question ? `${entry.question} ` : ''}${entry.text}“`)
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

  for (const box of document.querySelectorAll('[data-question]')) {
    const { question: id, text: question, recommendation } = box.dataset
    const [field, send] = [box.querySelector('textarea'), box.querySelector('[data-choice=senden]')]
    const open = () => (field.hidden = send.hidden = false)
    keepDraft(field)
    if (field.value) open()
    show(box, `answers/${id}`, (saved) => saved.question === question)
    box.addEventListener('click', async ({ target }) => {
      const choice = target.closest('button')?.dataset.choice
      if (choice === 'anders') {
        open()
        field.focus()
      }
      if (choice === 'empfehlung') await save(box, `answers/${id}`, { question, choice, recommendation, text: 'Empfehlung angenommen' })
      if (choice === 'senden' && field.value.trim())
        if (await save(box, `answers/${id}`, { question, choice: 'eigene', text: field.value.trim() })) forget(field)
    })
  }

  const steer = document.getElementById('steuern')
  const wish = document.getElementById('text-wunsch')
  const press = (value) => {
    for (const one of steer.querySelectorAll('[aria-pressed]')) one.setAttribute('aria-pressed', String(one.dataset.steer === value))
  }
  keepDraft(wish)
  show(steer, 'steuerung/tempo', () => true, (saved) => press(saved.value))
  steer.addEventListener('click', async ({ target }) => {
    const button = target.closest('button')
    const value = button?.dataset.steer
    if (value === 'wunsch') {
      if (wish.value.trim() && (await save(steer, `nachrichten/${Date.now()}`, { text: wish.value.trim() }))) forget(wish)
    } else if (value && (await save(steer, 'steuerung/tempo', { value, text: button.textContent }))) press(value)
  })
}

export const SCRIPT = `<script>{(${control.toString()})()}</script>`
