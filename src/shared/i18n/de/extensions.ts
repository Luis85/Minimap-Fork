/**
 * Die Liste der Erweiterungen auf der Seite Einstellungen (erweiterungen/06, 07): Orte, Status als Wort, Gründe eines
 * Fehlschlags, abgesicherter Start, Entwicklermodus und die Vertrauensfrage (Ticket 11). Der Name der Gruppe ist
 * `settingsPage.groups.extensions`.
 */
import type { FailureReason } from '../../plugins/failure'

export const extensions = {
  origins: { core: 'Eingebaut', user: 'Für alle Ordner', folder: 'Aus diesem Ordner' },
  /** Die festen Kernteile in einer Zeile (Q11): nicht schaltbar. */
  fixed: 'Immer an',
  fixedParts: ['Sessions', 'Terminal', 'Dateien', 'Feature Backlog', 'Fenster', 'Einrichtung'],
  none: 'Keine Erweiterungen',
  /** Die ruhige Summenzeile über der Liste, wenn welche fehlgeschlagen sind (Abnahme 06). */
  failedCount: (count: number) => `${count} fehlgeschlagen`,
  /** Status als Wort (Q11, Q22, Q23, Q7). */
  state: {
    on: 'an',
    off: 'aus',
    needs: (name: string) => `braucht „${name}“`,
    failed: 'fehlgeschlagen',
    untrusted: 'nicht vertraut',
    safeMode: 'aus'
  },
  reasons: {
    crashed: 'abgestürzt',
    'load-failed': 'lädt nicht',
    'incompatible-version': 'zu neu für diese Version',
    'invalid-manifest': 'Manifest ungültig',
    'reserved-id': 'Kennung vergeben'
  } satisfies Record<FailureReason, string>,
  /** Der Schalter, für Screenreader mit dem Namen. */
  enable: (name: string) => `${name} einschalten`,
  settings: 'Einstellungen',
  settingsOf: (name: string) => `Einstellungen von ${name}`,
  trust: 'Vertrauen…',
  revokeTrust: 'Vertrauen zurücknehmen',
  /** Leiser Hinweis, wenn sich das Vertrauen nicht speichern ließ (erweiterungen/11). */
  trustFailed: 'Vertrauen ließ sich nicht speichern',
  safeMode: {
    title: 'Abgesicherter Start',
    restart: 'Normal neu starten',
    /** Der Eintrag im Menü Hilfe (Q23); im Browser ohne natives Menü nur hier. */
    menu: 'Ohne Erweiterungen neu starten',
    notice: 'Gestartet ohne Erweiterungen von Nutzern',
    /** Das leise Wort in der Statusleiste, solange der abgesicherte Start gilt (Abnahme 06, erweiterungen/12). */
    word: 'ohne Erweiterungen'
  },
  /** Die leise Meldung im Fenster nach dem Abschalten (Q23). */
  crashNotice: (name: string) => `„${name}“ ist abgestürzt und wurde abgeschaltet`,
  /** Felder mit Dateien einer Inhaltsart der Erweiterung schlossen beim Abschalten (erweiterungen/08). */
  panesClosed: (name: string) => `${name} ist aus: Felder geschlossen`,
  developer: {
    title: 'Entwicklung',
    mode: 'Entwicklermodus',
    folder: 'Entwicklungsordner',
    choose: 'Wählen…',
    reload: 'Neu laden',
    reloadOf: (name: string) => `${name} neu laden`
  },
  trustDialog: {
    title: (folder: string) => `Erweiterungen aus „${folder}“ vertrauen?`,
    retitle: 'Geänderte Erweiterungen vertrauen?',
    change: { new: 'neu', changed: 'geändert' },
    parts: { files: 'nur Dateien', renderer: 'Oberfläche', main: 'Oberfläche und Node' },
    /** Nur, wenn eine Erweiterung einen Node-Teil hat (Abnahme 06, erweiterungen/11). */
    risk: 'Erweiterungen mit Node laufen mit deinen Rechten.',
    reject: 'Nicht starten',
    accept: 'Vertrauen und starten'
  }
}

export type ExtensionMessages = typeof extensions
