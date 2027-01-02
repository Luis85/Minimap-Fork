/**
 * Neue Wörter des Entwurfs, beim Bau für den Katalog unter `src/shared/i18n/`. Was die Handyseite schon sagt
 * (Ordner, Startschritte, verfallene Wahl, Teile der Übergabe), nimmt der Entwurf von dort.
 */
export const texts = {
  de: {
    card: {
      decision: { open: 'offen', answered: 'beantwortet', declined: 'abgelehnt' }, prototype: { name: 'Clickdummy', new: 'neu', noted: 'Rückmeldung gegeben', accepted: 'abgenommen' },
      version: (n: number) => `Fassung ${n}`, send: 'Antwort senden', view: 'Ansehen', accept: 'Abnehmen', mark: 'Markieren', add: 'Hinzufügen', noteAt: 'Rückmeldung',
      accepted: (title: string, n: number) => `„${title}“, Fassung ${n}, ist abgenommen.`, about: (title: string) => `Rückfrage zu „${title}“`, revised: 'Ich habe die Rückmeldung eingearbeitet.'
    },
    screen: { title: 'Anmelden', mail: 'E-Mail-Adresse', code: 'Passwort', submit: 'Weiter', help: 'Passwort vergessen?' },
    toChat: 'Zurück zum Verlauf', toStart: 'Zum Anfang der Antwort', toEnd: 'Zum Ende', reuse: 'Ins Feld übernehmen', share: 'Ansicht teilen',
    linked: {
      parts: { decisions: 'Entscheidungen', prototypes: 'Clickdummys', changes: 'Änderungen', tickets: 'Tickets', files: 'Dateien', pages: 'Dokumente', chats: 'Chats', pulls: 'Lieferungen', contexts: 'Arbeitsstände', branches: 'Zweige', context: 'Kontext' },
      releasable: ['tickets', 'files', 'pages', 'chats', 'pulls', 'contexts'] as string[], release: (name: string) => `Verknüpfung lösen: ${name}`, again: 'Noch einmal mitgeben', pull: 'Lieferung erstellen', pulled: (name: string) => `Lieferung ${name} erstellt`, sample: 'Hier steht der Inhalt.'
    },
    ask: { allow: 'Erlauben', deny: 'Ablehnen', allowed: (what: string) => `Erlaubt: ${what}`, denied: (what: string) => `Abgelehnt: ${what}` },
    verdict: { title: 'Antwort bewerten', yes: 'Passt', no: 'Passt nicht', help: 'Bring mich auf Stand' },
    to: 'An', newTerminal: 'Neues Terminal', branch: 'Ab hier abzweigen', waits: 'Wartet', now: 'Sofort senden', withdraw: 'Zurücknehmen', interrupt: 'Unterbrechen', paste: 'Aus der Zwischenablage',
    copy: 'Kopieren', copied: 'Kopiert', copyFailed: 'Nicht kopiert', sendIt: 'Senden', quote: 'Zitieren', fork: 'In neuem Chat fortsetzen',
    work: {
      done: (n: number) => (n === 1 ? '1 Schritt erledigt' : `${n} Schritte erledigt`), failed: (n: number) => `${n} gescheitert`, stoppedSteps: (n: number) => `${n} abgebrochen`, running: (n: number) => (n === 1 ? '1 läuft noch' : `${n} laufen noch`),
      state: { done: 'erledigt', running: 'läuft', failed: 'gescheitert', stopped: 'abgebrochen' }, woken: 'Durch ein Ereignis gestartet', now: 'Arbeitet', stopped: 'Unterbrochen', reply: 'Ich habe angefangen und melde mich mit einem Plan.'
    },
    find: {
      field: 'Projekt durchsuchen', none: (query: string) => `Nichts passt zu „${query}“.`, recent: 'Im Chat', compact: 'Platz schaffen', compacted: (from: number, to: number) => `Platz geschaffen, von ${from} % auf ${to} %`, filled: (n: number) => `${n} % voll`, hits: (n: number) => `${n} Treffer`, all: (n: number) => `Alle ${n} zeigen`,
      kinds: { tickets: 'Tickets', files: 'Dateien', pages: 'Dokumente', decisions: 'Entscheidungen', prototypes: 'Clickdummys', chats: 'Chats', pulls: 'Lieferungen', contexts: 'Arbeitsstände' },
      one: { tickets: 'Ticket', files: 'Datei', pages: 'Dokument', decisions: 'Entscheidung', prototypes: 'Clickdummy', chats: 'Chat', pulls: 'Lieferung', contexts: 'Arbeitsstand' }
    },
    quick: {
      title: 'Schnellaktionen', filled: 'Eingefügt',
      status: { name: 'Stand zeigen', text: 'Wo steht das Projekt gerade? Nenne, was fertig ist, was läuft und was auf mich wartet.' },
      next: { name: 'Nächster Schritt', text: 'Was ist der sinnvollste nächste Schritt, und warum?' },
      simple: { name: 'Einfacher erklären', text: 'Erkläre das noch einmal in einfachen Worten, ohne Fachbegriffe.' },
      explain: { name: 'Einfach erklären', text: 'Erkläre mir das in einfachen Worten, ohne Fachbegriffe.' },
      sum: { name: 'Zusammenfassen', text: 'Fasse das Wichtigste in höchstens fünf Sätzen zusammen.' },
      ticket: { name: 'Als Ticket festhalten', text: 'Halte das Ergebnis als Ticket fest, und schreib dazu, woran man erkennt, dass es fertig ist.' },
      split: { name: 'In Schritte teilen', text: 'Teile das in kleine Schritte, die sich einzeln prüfen lassen.' },
      interactive: { name: 'Interaktiv darstellen', text: 'Bitte stelle deine letzte Antwort interaktiv im Gespräch dar.' },
      prototype: { name: 'Clickdummy bauen', text: 'Baue dazu einen Clickdummy, den ich ausprobieren kann.' },
      risks: { name: 'Risiken zeigen', text: 'Was kann hier schiefgehen? Sortiere nach Folgen für die Nutzer.' }
    },
    remove: (what: string) => `Entfernen: ${what}`, details: (n: number) => (n === 1 ? '1 Angabe' : `${n} Angaben`), things: (n: number) => `${n} mitgegeben`, notes: (n: number) => (n === 1 ? '1 Rückmeldung' : `${n} Rückmeldungen`), outgoing: 'So geht es hinaus', readOnly: 'Der Agent darf nur lesen', allow: 'Mit Freigabe ändern', starters: 'Worum geht es?',
    brief: {
      note: (n: number, title: string, version: number, target: string, text: string) => `Rückmeldung ${n} zu „${title}“, Fassung ${version}, ${target}: ${text}`, open: 'Kontext und Auftrag', back: 'Zurück', chosen: 'Gewählt', give: 'Mitgeben', task: 'Auftrag', way: 'Vorgehen',
      files: 'Datei oder Bild vom Rechner …', filesTouch: 'Datei oder Bild …', seen: 'Was ich gerade sehe', given: 'Aus Minimap',
      kind: 'Worum geht es', free: 'Offen', kinds: { build: 'Etwas bauen', fix: 'Fehler beheben', understand: 'Etwas verstehen', review: 'Etwas prüfen', write: 'Text schreiben' },
      result: 'Ergebnis', results: { change: 'Fertige Änderung', proposal: 'Vorschlag', short: 'Kurze Antwort', list: 'Liste', table: 'Tabelle' },
      more: 'Angabe ergänzen', fields: { happens: 'Was passiert', expected: 'Was soll passieren', audience: 'Für wen', done: 'Fertig, wenn', keep: 'Soll so bleiben', example: 'Beispiel' },
      ask: 'Bei Unklarem nachfragen', noAsk: 'Ohne Nachfragen', plan: 'Erst planen', skills: 'Anleitungen …',
      askLine: 'Frag nach, bevor du anfängst, wenn etwas unklar ist.', noAskLine: 'Arbeite ohne Rückfragen weiter.', planLine: 'Zeig zuerst einen Plan und warte auf meine Zustimmung.'
    },
    chats: 'Chats', drafts: 'Entwürfe', draft: 'Entwurf', newChat: 'Neuer Chat', chat: 'Chat', terminal: 'Terminal', name: 'Name des Chats',
    discard: 'Verwerfen', undo: 'Rückgängig', close: 'Schließen', back: 'Zurück zur Liste', more: (n: number) => `${n} weitere`, fewer: 'Weniger', discardOne: (title: string) => `Verwerfen: ${title}`, discardedOne: (title: string) => `Verworfen: ${title}`, worktree: (name: string) => `Worktree „${name}“`,
    target: 'Anbieter und Konto', kind: 'Art', ticket: 'Ticket', noTicket: 'Ohne Ticket', startEmpty: 'Ohne Nachricht starten',
    from: 'Fortsetzung von', fromShort: 'Fortsetzung', showAll: 'Ganzen Text zeigen', showLess: 'Weniger zeigen',
    notSent: 'Nicht gesendet', reasons: { login: 'Abgemeldet', limit: 'Limit bis 14:00', disk: 'Festplatte voll' },
    fix: { login: 'Anmelden …', limit: 'Zu Codex wechseln', disk: 'Erneut senden' },
    unclear: 'Ankunft unklar', stillRuns: 'Alter Prozess läuft noch', unknown: 'Alter Prozess nicht feststellbar', ended: 'Alter Prozess beendet',
    again: 'Erneut senden', anyway: 'Trotzdem erneut senden', leave: 'Nicht erneut senden', stop: 'Alten Prozess beenden', twice: 'Kommt vielleicht doppelt an',
    sending: 'wird gesendet …', sendingShort: 'wird gesendet', notSentShort: 'nicht gesendet', cancel: 'Abbrechen', file: '1 Datei', files: (n: number) => `${n} Dateien`, untitled: 'Ohne Nachricht',
    elsewhere: 'anderes Fenster', otherWindow: 'Anderes Fenster ist vorn'
  },
  en: {
    card: {
      decision: { open: 'open', answered: 'answered', declined: 'declined' }, prototype: { name: 'Click dummy', new: 'new', noted: 'feedback given', accepted: 'accepted' },
      version: (n: number) => `Version ${n}`, send: 'Send answer', view: 'View', accept: 'Accept', mark: 'Mark', add: 'Add', noteAt: 'Feedback',
      accepted: (title: string, n: number) => `“${title}”, version ${n}, is accepted.`, about: (title: string) => `Question about “${title}”`, revised: 'I have worked in the feedback.'
    },
    screen: { title: 'Sign in', mail: 'E-mail address', code: 'Password', submit: 'Continue', help: 'Forgot password?' },
    toChat: 'Back to the conversation', toStart: 'To the start of the answer', toEnd: 'To the end', reuse: 'Put into field', share: 'Share view',
    linked: {
      parts: { decisions: 'Decisions', prototypes: 'Click dummies', changes: 'Changes', tickets: 'Tickets', files: 'Files', pages: 'Documents', chats: 'Chats', pulls: 'Deliveries', contexts: 'Work contexts', branches: 'Branches', context: 'Context' },
      releasable: ['tickets', 'files', 'pages', 'chats', 'pulls', 'contexts'] as string[], release: (name: string) => `Unlink: ${name}`, again: 'Include again', pull: 'Create delivery', pulled: (name: string) => `Created delivery ${name}`, sample: 'The content goes here.'
    },
    ask: { allow: 'Allow', deny: 'Deny', allowed: (what: string) => `Allowed: ${what}`, denied: (what: string) => `Denied: ${what}` },
    verdict: { title: 'Rate the answer', yes: 'Works', no: 'Does not work', help: 'Bring me up to date' },
    to: 'To', newTerminal: 'New terminal', branch: 'Branch off here', waits: 'Waiting', now: 'Send now', withdraw: 'Withdraw', interrupt: 'Interrupt', paste: 'From the clipboard',
    copy: 'Copy', copied: 'Copied', copyFailed: 'Not copied', sendIt: 'Send', quote: 'Quote', fork: 'Continue in new chat',
    work: {
      done: (n: number) => (n === 1 ? '1 step done' : `${n} steps done`), failed: (n: number) => `${n} failed`, stoppedSteps: (n: number) => `${n} stopped`, running: (n: number) => `${n} still running`,
      state: { done: 'done', running: 'running', failed: 'failed', stopped: 'stopped' }, woken: 'Started by an event', now: 'Working', stopped: 'Interrupted', reply: 'I have started and will come back with a plan.'
    },
    find: {
      field: 'Search project', none: (query: string) => `Nothing matches “${query}”.`, recent: 'In this chat', compact: 'Make room', compacted: (from: number, to: number) => `Made room, from ${from} % to ${to} %`, filled: (n: number) => `${n} % full`, hits: (n: number) => (n === 1 ? '1 hit' : `${n} hits`), all: (n: number) => `Show all ${n}`,
      kinds: { tickets: 'Tickets', files: 'Files', pages: 'Documents', decisions: 'Decisions', prototypes: 'Click dummies', chats: 'Chats', pulls: 'Deliveries', contexts: 'Work contexts' },
      one: { tickets: 'Ticket', files: 'File', pages: 'Document', decisions: 'Decision', prototypes: 'Click dummy', chats: 'Chat', pulls: 'Delivery', contexts: 'Work context' }
    },
    quick: {
      title: 'Quick actions', filled: 'Inserted',
      status: { name: 'Show status', text: 'Where does the project stand? Name what is done, what is running and what waits for me.' },
      next: { name: 'Next step', text: 'What is the most useful next step, and why?' },
      simple: { name: 'Explain simply', text: 'Explain that again in plain words, without jargon.' },
      explain: { name: 'Explain simply', text: 'Explain this to me in plain words, without jargon.' },
      sum: { name: 'Summarise', text: 'Summarise the essentials in five sentences at most.' },
      ticket: { name: 'Save as ticket', text: 'Record the result as a ticket and say how to tell that it is done.' },
      split: { name: 'Split into steps', text: 'Split this into small steps that can be checked one by one.' },
      interactive: { name: 'Show interactively', text: 'Please show your last answer as an interactive element in the conversation.' },
      prototype: { name: 'Build click dummy', text: 'Build a click dummy for this that I can try out.' },
      risks: { name: 'Show risks', text: 'What can go wrong here? Sort by the effect on users.' }
    },
    remove: (what: string) => `Remove: ${what}`, details: (n: number) => (n === 1 ? '1 detail' : `${n} details`), things: (n: number) => `${n} included`, notes: (n: number) => `${n} feedback`, outgoing: 'What gets sent', readOnly: 'The agent may only read', allow: 'Change with approval', starters: 'What is it about?',
    brief: {
      note: (n: number, title: string, version: number, target: string, text: string) => `Feedback ${n} on “${title}”, version ${version}, ${target}: ${text}`, open: 'Context and task', back: 'Back', chosen: 'Chosen', give: 'Include', task: 'Task', way: 'Approach',
      files: 'File or image from computer …', filesTouch: 'File or image …', seen: 'What I am looking at', given: 'From Minimap',
      kind: 'What is it about', free: 'Open', kinds: { build: 'Build something', fix: 'Fix a bug', understand: 'Understand something', review: 'Review something', write: 'Write text' },
      result: 'Result', results: { change: 'Finished change', proposal: 'Proposal', short: 'Short answer', list: 'List', table: 'Table' },
      more: 'Add a detail', fields: { happens: 'What happens', expected: 'What should happen', audience: 'For whom', done: 'Done when', keep: 'Keep as is', example: 'Example' },
      ask: 'Ask when unclear', noAsk: 'Without questions', plan: 'Plan first', skills: 'Skills …',
      askLine: 'If anything is unclear, ask before you start.', noAskLine: 'Keep working without asking back.', planLine: 'Show a plan first and wait for my approval.'
    },
    chats: 'Chats', drafts: 'Drafts', draft: 'Draft', newChat: 'New chat', chat: 'Chat', terminal: 'Terminal', name: 'Chat name',
    discard: 'Discard', undo: 'Undo', close: 'Close', back: 'Back to list', more: (n: number) => `${n} more`, fewer: 'Less', discardOne: (title: string) => `Discard: ${title}`, discardedOne: (title: string) => `Discarded: ${title}`, worktree: (name: string) => `Worktree “${name}”`,
    target: 'Provider and account', kind: 'Type', ticket: 'Ticket', noTicket: 'No ticket', startEmpty: 'Start without a message',
    from: 'Continued from', fromShort: 'Continued', showAll: 'Show full text', showLess: 'Show less',
    notSent: 'Not sent', reasons: { login: 'Signed out', limit: 'Limit until 14:00', disk: 'Disk full' },
    fix: { login: 'Sign in …', limit: 'Switch to Codex', disk: 'Send again' },
    unclear: 'Delivery unclear', stillRuns: 'Old process still running', unknown: 'Old process cannot be checked', ended: 'Old process ended',
    again: 'Send again', anyway: 'Send again anyway', leave: 'Do not send again', stop: 'End old process', twice: 'May arrive twice',
    sending: 'sending …', sendingShort: 'sending', notSentShort: 'not sent', cancel: 'Cancel', file: '1 file', files: (n: number) => `${n} files`, untitled: 'No message',
    elsewhere: 'other window', otherWindow: 'Other window is in front'
  }
}
