/**
 * Neue Wörter des Entwurfs, beim Bau für den Katalog unter `src/shared/i18n/`. Was die Handyseite schon sagt
 * (Ordner, Startschritte, verfallene Wahl, Teile der Übergabe), nimmt der Entwurf von dort.
 */
export const texts = {
  de: {
    chats: 'Chats', drafts: 'Entwürfe', draft: 'Entwurf', newChat: 'Neuer Chat', chat: 'Chat', terminal: 'Terminal', name: 'Name des Chats',
    discard: 'Verwerfen', discarded: 'Entwurf verworfen', undo: 'Rückgängig', close: 'Schließen', back: 'Zurück zur Liste',
    target: 'Anbieter und Konto', kind: 'Art', ticket: 'Ticket', noTicket: 'Ohne Ticket', startEmpty: 'Ohne Nachricht starten',
    from: 'Fortsetzung von', fromShort: 'Fortsetzung', showAll: 'Ganzen Text zeigen', showLess: 'Weniger zeigen', without: 'Entfernen',
    notSent: 'Nicht gesendet', reasons: { login: 'Abgemeldet', limit: 'Limit bis 14:00', disk: 'Speicher voll' },
    fix: { login: 'Anmelden …', limit: 'Codex nehmen', disk: 'Erneut senden' },
    unclear: 'Ankunft unklar', stillRuns: 'Alter Prozess läuft noch', unknown: 'Alter Prozess nicht feststellbar', ended: 'Alter Prozess beendet',
    again: 'Erneut senden', anyway: 'Trotzdem erneut senden', stop: 'Alten Prozess beenden', twice: 'Kommt vielleicht doppelt an',
    sending: 'wird gesendet …', cancel: 'Abbrechen', file: '1 Datei', files: (n: number) => `${n} Dateien`, untitled: 'Ohne Nachricht',
    elsewhere: 'anderes Fenster', otherWindow: 'Anderes Fenster ist vorn'
  },
  en: {
    chats: 'Chats', drafts: 'Drafts', draft: 'Draft', newChat: 'New chat', chat: 'Chat', terminal: 'Terminal', name: 'Chat name',
    discard: 'Discard', discarded: 'Draft discarded', undo: 'Undo', close: 'Close', back: 'Back to list',
    target: 'Provider and account', kind: 'Type', ticket: 'Ticket', noTicket: 'No ticket', startEmpty: 'Start without a message',
    from: 'Continued from', fromShort: 'Continued', showAll: 'Show full text', showLess: 'Show less', without: 'Remove',
    notSent: 'Not sent', reasons: { login: 'Signed out', limit: 'Limit until 14:00', disk: 'Disk full' },
    fix: { login: 'Sign in …', limit: 'Use Codex', disk: 'Send again' },
    unclear: 'Delivery unclear', stillRuns: 'Old process still running', unknown: 'Old process cannot be checked', ended: 'Old process ended',
    again: 'Send again', anyway: 'Send again anyway', stop: 'End old process', twice: 'May arrive twice',
    sending: 'sending …', cancel: 'Cancel', file: '1 file', files: (n: number) => `${n} files`, untitled: 'No message',
    elsewhere: 'other window', otherWindow: 'Other window is in front'
  }
}
