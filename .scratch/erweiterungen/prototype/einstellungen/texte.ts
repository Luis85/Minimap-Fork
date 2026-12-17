/**
 * Die Texte der neuen Oberfläche (erweiterungen/06), Deutsch und Englisch. Ein lokaler Katalog des Clickdummys, wie der
 * Skill `ui-clickdummy` ihn erlaubt: Beim Bau (07, 11) zieht `de` nach `src/shared/i18n/de/extensions.ts`, `en` nach
 * `src/shared/i18n/en/extensions.ts`, und die Entwürfe lesen `t.extensions` statt `useExtensionTexts()`.
 */
import { computed, type ComputedRef } from 'vue'
import { currentLanguage } from '@src/renderer/src/composables/use-i18n'
import type { FailureReason } from './extension-view'

const de = {
  /** Die Gruppe der Seite Einstellungen und der Eintrag der Gliederung. */
  group: 'Erweiterungen',
  origins: { core: 'Eingebaut', user: 'Für alle Ordner', folder: 'Aus diesem Ordner' },
  /** Die festen Kernteile in einer Zeile (Q11): nicht schaltbar. */
  fixed: 'Immer an',
  fixedParts: ['Sessions', 'Terminal', 'Dateien', 'Feature Backlog', 'Fenster', 'Einrichtung'],
  none: 'Keine Erweiterungen',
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
    'incompatible-version': 'zu neu für diese Version'
  } satisfies Record<FailureReason, string>,
  /** Der Schalter, für Screenreader mit dem Namen. */
  enable: (name: string) => `${name} einschalten`,
  settings: 'Einstellungen',
  settingsOf: (name: string) => `Einstellungen von ${name}`,
  trust: 'Vertrauen…',
  revokeTrust: 'Vertrauen zurücknehmen',
  safeMode: {
    title: 'Abgesicherter Start',
    restart: 'Normal neu starten',
    /** Der Eintrag im Menü Hilfe (Q23); im Browser ohne natives Menü nur hier. */
    menu: 'Ohne Erweiterungen neu starten',
    notice: 'Gestartet ohne Erweiterungen von Nutzern'
  },
  /** Die leise Meldung im Fenster nach dem Abschalten (Q23). */
  crashNotice: (name: string) => `„${name}“ ist abgestürzt und wurde abgeschaltet`,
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
    reject: 'Nicht starten',
    accept: 'Vertrauen und starten'
  }
}

export type ExtensionTexts = typeof de

const en: ExtensionTexts = {
  group: 'Extensions',
  origins: { core: 'Built in', user: 'For all folders', folder: 'From this folder' },
  fixed: 'Always on',
  fixedParts: ['Sessions', 'Terminal', 'Files', 'Feature Backlog', 'Window', 'Setup'],
  none: 'No extensions',
  state: {
    on: 'on',
    off: 'off',
    needs: (name: string) => `needs “${name}”`,
    failed: 'failed',
    untrusted: 'not trusted',
    safeMode: 'off'
  },
  reasons: { crashed: 'crashed', 'load-failed': 'does not load', 'incompatible-version': 'too new for this version' },
  enable: (name: string) => `Turn on ${name}`,
  settings: 'Settings',
  settingsOf: (name: string) => `Settings of ${name}`,
  trust: 'Trust…',
  revokeTrust: 'Revoke trust',
  safeMode: {
    title: 'Safe mode',
    restart: 'Restart normally',
    menu: 'Restart without extensions',
    notice: 'Started without user extensions'
  },
  crashNotice: (name: string) => `“${name}” crashed and was turned off`,
  developer: {
    title: 'Development',
    mode: 'Developer mode',
    folder: 'Development folder',
    choose: 'Choose…',
    reload: 'Reload',
    reloadOf: (name: string) => `Reload ${name}`
  },
  trustDialog: {
    title: (folder: string) => `Trust extensions from “${folder}”?`,
    retitle: 'Trust changed extensions?',
    change: { new: 'new', changed: 'changed' },
    parts: { files: 'files only', renderer: 'Interface', main: 'Interface and Node' },
    reject: 'Do not start',
    accept: 'Trust and start'
  }
}

const texts = computed(() => (currentLanguage() === 'de' ? de : en))

/** Wie `useMessages()`: folgt der Sprache des Fensters. */
export function useExtensionTexts(): ComputedRef<ExtensionTexts> {
  return texts
}
