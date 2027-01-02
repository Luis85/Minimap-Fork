/** Neue Wörter des Entwurfs, beim Bau für den Katalog unter `src/shared/i18n/`. */
export const texts = {
  de: {
    chats: 'Chats', drafts: 'Entwürfe', draft: 'Entwurf', newChat: 'Neuer Chat', chat: 'Chat', terminal: 'Terminal',
    discard: 'Verwerfen', discarded: 'Entwurf verworfen', undo: 'Rückgängig', close: 'Schließen',
    folder: 'Ordner', provider: 'Anbieter', kind: 'Art', startEmpty: 'Ohne Nachricht starten',
    from: 'Fortsetzung von', fromShort: 'Fortsetzung', showAll: 'Ganzen Text zeigen', showLess: 'Weniger zeigen', without: 'Entfernen',
    notSent: 'Nicht gesendet', reasons: { login: 'Abgemeldet', limit: 'Limit bis 14:00', disk: 'Speicher voll' },
    fix: { login: 'Anmelden …', limit: 'Anbieter wechseln', disk: 'Erneut senden' },
    unclear: 'Ankunft unklar', stillRuns: 'Alter Prozess läuft noch', unknown: 'Alter Prozess nicht feststellbar', ended: 'Alter Prozess beendet',
    again: 'Erneut senden', anyway: 'Trotzdem erneut senden', stop: 'Alten Prozess beenden', twice: 'Kommt vielleicht doppelt an',
    sending: 'wird gesendet …', file: '1 Datei', files: (n: number) => `${n} Dateien`, untitled: 'Ohne Text'
  },
  en: {
    chats: 'Chats', drafts: 'Drafts', draft: 'Draft', newChat: 'New chat', chat: 'Chat', terminal: 'Terminal',
    discard: 'Discard', discarded: 'Draft discarded', undo: 'Undo', close: 'Close',
    folder: 'Folder', provider: 'Provider', kind: 'Type', startEmpty: 'Start without a message',
    from: 'Continued from', fromShort: 'Continued', showAll: 'Show full text', showLess: 'Show less', without: 'Remove',
    notSent: 'Not sent', reasons: { login: 'Signed out', limit: 'Limit until 14:00', disk: 'Disk full' },
    fix: { login: 'Sign in …', limit: 'Change provider', disk: 'Send again' },
    unclear: 'Delivery unclear', stillRuns: 'Old process still running', unknown: 'Old process cannot be checked', ended: 'Old process ended',
    again: 'Send again', anyway: 'Send again anyway', stop: 'End old process', twice: 'May arrive twice',
    sending: 'sending …', file: '1 file', files: (n: number) => `${n} files`, untitled: 'No text'
  }
}
