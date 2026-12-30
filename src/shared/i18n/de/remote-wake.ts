/** Einen Chat wecken, sobald sich eine Datei ändert (remote-control/124) oder eintritt, was sein Agent abonniert hat (138), oder nach Zeit (139; Teil von `remote.ts`). */
export const remoteWake = {
  title: 'Bei Änderung wecken',
  file: 'Datei im Projekt',
  text: 'Nachricht',
  on: 'Wecken',
  off: 'Nicht mehr wecken',
  active: 'Wird geweckt',
  halted: 'Wecken angehalten',
  reason: {
    limit: 'Fünfmal in Folge geweckt',
    run: 'Letzter Auftrag ohne Abschluss',
    day: '30-mal in 24 Stunden geweckt',
    right: 'Dem Gerät fehlt das Recht für Freigaben'
  },
  daily: 'Täglich wecken',
  time: 'Uhrzeit',
  again: (time: string) => `Wiedervorlage ${time}`,
  events: 'Wecken durch den Agenten',
  none: 'Keine',
  fileChanged: 'Datei geändert',
  allLinks: 'Alle Verknüpfungen',
  /** Im Verlauf, wo der Chat geweckt wurde (remote-control/233). */
  received: 'Ereignis empfangen',
  receivedMany: (count: number) => `${count} Ereignisse empfangen`,
  wokenDaily: 'Täglich geweckt',
  wokenAgain: 'Wiedervorlage',
  wokenAnswer: 'Frage beantwortet',
  /** Die Frage vor dem ersten Abo (235); `pull` ist die Nummer mit #. */
  ask: {
    chat: (when: string) => `Diesen Chat wecken, ${when}?`,
    on: (what: string) => `Diesen Chat wecken bei „${what}“?`,
    branch: (branch: string) => `wenn der Branch „${branch}“ neue Commits bekommt`,
    allLinks: 'Diesen Chat bei Neuem zu allen Verknüpfungen wecken, auch zu späteren?',
    oneLink: 'Diesen Chat bei Neuem zu dieser Verknüpfung wecken?',
    file: (file: string) => `Diesen Chat wecken, wenn sich „${file}“ ändert?`,
    again: (time: string, reason: string) => `Diesen Chat ${time} wecken?\n„${reason}“`,
    when: {
      'pull-requests.commit-pushed': (pull: string) => `wenn ${pull} einen neuen Commit bekommt`,
      'pull-requests.ready-for-review': (pull: string) => `wenn ${pull} bereit für ein Review ist`,
      'pull-requests.converted-to-draft': (pull: string) => `wenn ${pull} wieder ein Entwurf ist`,
      'pull-requests.check-failed': (pull: string) => `sobald bei ${pull} eine Prüfung scheitert`,
      'pull-requests.checks-finished': (pull: string) => `wenn die Prüfungen von ${pull} beendet sind`,
      'pull-requests.review-submitted': (pull: string) => `wenn ${pull} ein Review bekommt`,
      'pull-requests.review-requested': (pull: string) => `wenn für ${pull} ein Review angefragt wird`,
      'pull-requests.comment-added': (pull: string) => `wenn ${pull} einen neuen Kommentar bekommt`,
      'pull-requests.conflict-changed': (pull: string) => `wenn bei ${pull} ein Konflikt entsteht oder gelöst ist`,
      'pull-requests.merged': (pull: string) => `wenn ${pull} gemergt ist`,
      'pull-requests.closed': (pull: string) => `wenn ${pull} ohne Merge geschlossen wird`,
      'pull-requests.label-removed': (pull: string) => `wenn ${pull} ein Label verliert`
    }
  },
  once: 'Einmal',
  until: (time: string) => `Bis ${time}`,
  end: (what: string) => `Beenden: ${what}`,
  endAll: 'Alle beenden',
  forbid: 'Nicht mehr erlauben',
  allow: 'Erlauben'
}
