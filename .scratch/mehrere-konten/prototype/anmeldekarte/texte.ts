/** Neue Texte der Anmeldekarte; beim Bau ziehen sie in den Katalog `accounts` (de und en). */
import { computed, type ComputedRef } from 'vue'
import { currentLocale } from '@src/renderer/src/composables/use-i18n'
import type { AccessId, Step } from './zustaende'

interface CardTexts {
  names: Record<AccessId, string>
  signInWith: Record<AccessId, string>
  states: Record<Step, string>
  words: Record<Word, string>
}
type Word =
  | 'accounts' | 'missing' | 'console' | 'enterCode' | 'cancel' | 'again' | 'terminal' | 'signOut' | 'openPage' | 'code'
  | 'copyCode' | 'copied' | 'confirm' | 'newSession' | 'start' | 'expired' | 'notSent' | 'resend' | 'sent' | 'message'
  | 'prompt'

const de: CardTexts = {
  names: { claude: 'Claude', 'codex-chat': 'ChatGPT · Chat', 'codex-cli': 'ChatGPT · Codex-Terminal' },
  signInWith: {
    claude: 'Mit Claude anmelden',
    'codex-chat': 'Mit ChatGPT anmelden',
    'codex-cli': 'Mit ChatGPT anmelden'
  },
  states: {
    'signed-out': 'abgemeldet',
    browser: 'wartet auf Browser',
    code: 'wartet auf Code',
    failed: 'nicht abgeschlossen',
    'signed-in': 'angemeldet'
  },
  words: {
    accounts: 'Konten',
    missing: 'Claude Code nicht gefunden',
    console: 'Console (API)',
    enterCode: 'Code eingeben',
    cancel: 'Abbrechen',
    again: 'Erneut anmelden',
    terminal: 'Terminal zeigen',
    signOut: 'Abmelden …',
    openPage: 'Anmeldeseite öffnen',
    code: 'Code',
    copyCode: 'Code kopieren',
    copied: 'Kopiert',
    confirm: 'Anmelden',
    newSession: 'Neue Session',
    start: 'Starten',
    expired: 'Anmeldung abgelaufen',
    notSent: 'nicht gesendet',
    resend: 'Erneut senden',
    sent: 'gesendet',
    message: 'Bau die Suche fertig und lass die Tests laufen.',
    prompt: 'Prüfe die offenen Tickets.'
  }
}

const en: CardTexts = {
  names: { claude: 'Claude', 'codex-chat': 'ChatGPT · chat', 'codex-cli': 'ChatGPT · Codex terminal' },
  signInWith: {
    claude: 'Sign in with Claude',
    'codex-chat': 'Sign in with ChatGPT',
    'codex-cli': 'Sign in with ChatGPT'
  },
  states: {
    'signed-out': 'signed out',
    browser: 'waiting for browser',
    code: 'waiting for code',
    failed: 'not completed',
    'signed-in': 'signed in'
  },
  words: {
    accounts: 'Accounts',
    missing: 'Claude Code not found',
    console: 'Console (API)',
    enterCode: 'Enter code',
    cancel: 'Cancel',
    again: 'Sign in again',
    terminal: 'Show terminal',
    signOut: 'Sign out …',
    openPage: 'Open sign-in page',
    code: 'Code',
    copyCode: 'Copy code',
    copied: 'Copied',
    confirm: 'Sign in',
    newSession: 'New session',
    start: 'Start',
    expired: 'Sign-in expired',
    notSent: 'not sent',
    resend: 'Send again',
    sent: 'sent',
    message: 'Finish the search and run the tests.',
    prompt: 'Check the open tickets.'
  }
}

export const cardTexts = (): ComputedRef<CardTexts> => computed(() => (currentLocale().startsWith('en') ? en : de))
